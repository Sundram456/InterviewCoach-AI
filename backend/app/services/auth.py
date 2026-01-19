from __future__ import annotations

import os
import time
from typing import Any, Optional

import jwt
import requests
from fastapi import Header, HTTPException, Request


from dotenv import load_dotenv


_JWKS_CACHE: dict[str, dict[str, Any]] = {}
_JWKS_CACHE_EXP: dict[str, float] = {}


def _load_env() -> None:
    # Load backend/.env if present, otherwise fall back to default search.
    here = os.path.dirname(__file__)
    root = os.path.abspath(os.path.join(here, "..", ".."))  # backend/
    load_dotenv(os.path.join(root, ".env"), override=False)
    load_dotenv(override=False)


def _get_env(name: str) -> str:
    _load_env()
    return (os.getenv(name, "") or "").strip()


def _issuer_and_jwks_url() -> tuple[Optional[str], str]:
    """Return (issuer, jwks_url).

    Priority:
    - CLERK_JWKS_URL (explicit)
    - derive from CLERK_ISSUER -> {issuer}/.well-known/jwks.json

    If issuer is not set, we still can verify signature via explicit jwks_url.
    """

    jwks_url = _get_env("CLERK_JWKS_URL")
    issuer = _get_env("CLERK_ISSUER")

    if jwks_url:
        return (issuer or None, jwks_url)

    if not issuer:
        raise RuntimeError(
            "Clerk JWT verification not configured. Set CLERK_ISSUER (recommended) or CLERK_JWKS_URL."
        )

    return (issuer, issuer.rstrip("/") + "/.well-known/jwks.json")


def _get_jwks(jwks_url: str) -> dict[str, Any]:
    now = time.time()
    exp = _JWKS_CACHE_EXP.get(jwks_url, 0)
    if jwks_url in _JWKS_CACHE and now < exp:
        return _JWKS_CACHE[jwks_url]

    resp = requests.get(jwks_url, timeout=10)
    resp.raise_for_status()
    jwks = resp.json()

    # Cache 10 minutes
    _JWKS_CACHE[jwks_url] = jwks
    _JWKS_CACHE_EXP[jwks_url] = now + 600
    return jwks


def verify_clerk_jwt(token: str) -> dict[str, Any]:
    issuer, jwks_url = _issuer_and_jwks_url()
    jwks = _get_jwks(jwks_url)

    try:
        jwk_client = jwt.PyJWKClient(jwks_url)
        signing_key = jwk_client.get_signing_key_from_jwt(token)

        options = {
            "verify_aud": bool(_get_env("CLERK_AUDIENCE")),
        }

        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=issuer if issuer else None,
            audience=_get_env("CLERK_AUDIENCE") or None,
            options=options,
        )
        return payload
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid Clerk token: {e}")


def _email_from_claims(claims: dict[str, Any]) -> Optional[str]:
    for key in ("email", "primary_email", "primary_email_address"):
        v = claims.get(key)
        if isinstance(v, str) and v.strip():
            return v.strip().lower()
    return None


def _fetch_user_email_from_clerk(user_id: str) -> str:
    secret = _get_env("CLERK_SECRET_KEY")
    if not secret:
        raise RuntimeError("CLERK_SECRET_KEY is required to fetch user email from Clerk")

    url = f"https://api.clerk.com/v1/users/{user_id}"
    resp = requests.get(url, headers={"Authorization": f"Bearer {secret}"}, timeout=10)
    resp.raise_for_status()
    data = resp.json()

    # Clerk user object contains primary_email_address_id and email_addresses list
    primary_id = data.get("primary_email_address_id")
    emails = data.get("email_addresses") or []
    if isinstance(emails, list):
        # Prefer primary
        for e in emails:
            if not isinstance(e, dict):
                continue
            if primary_id and e.get("id") == primary_id:
                addr = e.get("email_address")
                if isinstance(addr, str) and addr.strip():
                    return addr.strip().lower()
        # Fallback first
        for e in emails:
            if not isinstance(e, dict):
                continue
            addr = e.get("email_address")
            if isinstance(addr, str) and addr.strip():
                return addr.strip().lower()

    raise RuntimeError("Unable to determine user email from Clerk user record")


def get_current_user_email(request: Request, authorization: str = Header(default="")) -> str:
    """FastAPI dependency: returns authenticated user's email.
    
    Checks session cookie first. If missing, verifies Bearer token and sets session.
    """
    # 1. Check Session (Fast Path)
    session_email = request.session.get("user_email")
    if session_email:
        return session_email

    # 2. Check Bearer Token (Slow Path)
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing Authorization Bearer token")

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Missing Authorization Bearer token")

    claims = verify_clerk_jwt(token)

    email = _email_from_claims(claims)
    if not email:
        user_id = claims.get("sub")
        if not isinstance(user_id, str) or not user_id.strip():
            raise HTTPException(status_code=401, detail="Invalid Clerk token: missing sub")
        try:
            email = _fetch_user_email_from_clerk(user_id.strip())
        except Exception as e:
            raise HTTPException(status_code=401, detail=f"Failed to resolve user email: {e}")
            
    # 3. Cache in Session
    request.session["user_email"] = email
    return email
