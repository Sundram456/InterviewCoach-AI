from __future__ import annotations

import json
import os
from typing import Any, Optional

from dotenv import load_dotenv


def _load_env() -> None:
    # Load backend/.env if present, otherwise fall back to default search.
    here = os.path.dirname(__file__)
    root = os.path.abspath(os.path.join(here, "..", ".."))  # backend/
    # In dev, prefer repo-local backend/.env over any existing process env.
    load_dotenv(os.path.join(root, ".env"), override=True)
    load_dotenv(override=False)


def _get_supabase_client():
    _load_env()

    url = os.getenv("SUPABASE_URL", "").strip()
    key = (os.getenv("SUPABASE_SERVICE_ROLE_KEY", "") or os.getenv("SUPABASE_KEY", "")).strip()

    if not url or not key:
        raise RuntimeError(
            "Supabase not configured. Set SUPABASE_URL and SUPABASE_KEY (or SUPABASE_SERVICE_ROLE_KEY) in backend/.env"
        )

    from supabase import create_client

    return create_client(url, key)


def save_interview_result(
    *,
    user_email: str,
    topic: str,
    question_text: str,
    transcript: str,
    ai_feedback: dict[str, Any],
    eye_contact_percent: int,
    interview_id: str | None = None,
) -> str:
    """Persist an interview result in Supabase.

    MVP behavior:
    - Ensure user exists (by email). If not, create.
    - If interview_id provided, append feedback. Else create new interview.
    - Create a feedback row.

    Returns:
        interview_id as string.
    """

    sb = _get_supabase_client()

    email = (user_email or "").strip().lower()
    if not email:
        raise ValueError("user_email is required")

    topic_clean = (topic or "unknown").strip() or "unknown"

    # 1) Find or create user
    user_row: Optional[dict[str, Any]] = None
    user_res = sb.table("users").select("id,email").eq("email", email).limit(1).execute()
    if getattr(user_res, "data", None):
        user_row = user_res.data[0]
    else:
        created = sb.table("users").insert({"email": email}).execute()
        if not getattr(created, "data", None):
            raise RuntimeError("Failed to create user")
        user_row = created.data[0]

    user_id = user_row["id"]

    # 2) Find or Create interview
    verified_interview_id: str | None = None
    if interview_id:
        # Verify it exists to prevent FK errors
        check_res = sb.table("interviews").select("id").eq("id", interview_id).limit(1).execute()
        if getattr(check_res, "data", None):
            verified_interview_id = check_res.data[0]["id"]
        else:
            print(f"⚠️ Interview ID {interview_id} not found in DB. Creating new one.")

    if not verified_interview_id:
        score_val = ai_feedback.get("score")
        try:
            avg_score = int(score_val) if score_val is not None else 1
        except Exception:
            avg_score = 1

        interview_insert = {
            "user_id": user_id,
            "topic": topic_clean,
            "average_score": avg_score,
        }
        interview_res = sb.table("interviews").insert(interview_insert).execute()
        if not getattr(interview_res, "data", None):
            raise RuntimeError("Failed to insert interview")
        
        verified_interview_id = interview_res.data[0]["id"]
    
    interview_id = verified_interview_id


    # 3) Create feedback
    feedback_insert = {
        "interview_id": interview_id,
        "question_text": question_text,
        "answer_text": transcript,
        # Prefer json/jsonb column types; Supabase will serialize dicts properly.
        "ai_feedback_json": ai_feedback,
        "eye_contact_percent": int(eye_contact_percent),
    }
    fb_res = sb.table("feedback").insert(feedback_insert).execute()
    if not getattr(fb_res, "data", None):
        raise RuntimeError("Failed to insert feedback")

    # 4) Recalculate average score for this interview
    # Fetch all feedback scores for this interview
    all_fb = sb.table("feedback").select("ai_feedback_json").eq("interview_id", interview_id).execute()
    fb_data = getattr(all_fb, "data", [])
    
    total_score = 0
    count = 0
    
    if fb_data:
        for row in fb_data:
            meta = row.get("ai_feedback_json") or {}
            try:
                s = int(meta.get("score", 1))
            except:
                s = 1
            total_score += s
            count += 1

    if count > 0:
        new_avg = round(total_score / count, 1)
        # Update interview row
        sb.table("interviews").update({"average_score": new_avg}).eq("id", interview_id).execute()

    return str(interview_id)


def get_interview_history(*, user_email: str) -> list[dict[str, Any]]:
    """Return interviews with feedback rows for a user email, newest first."""

    sb = _get_supabase_client()

    email = (user_email or "").strip().lower()
    if not email:
        return []

    user_res = sb.table("users").select("id,email").eq("email", email).limit(1).execute()
    if not getattr(user_res, "data", None):
        return []

    user_id = user_res.data[0]["id"]

    interviews_res = (
        sb.table("interviews")
        .select("id,topic,average_score,created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )

    interviews = getattr(interviews_res, "data", None)
    if not isinstance(interviews, list) or not interviews:
        return []

    interview_ids = [i.get("id") for i in interviews if isinstance(i, dict) and i.get("id")]
    if not interview_ids:
        return interviews

    feedback_res = (
        sb.table("feedback")
        .select("id,interview_id,question_text,answer_text,ai_feedback_json,eye_contact_percent,created_at")
        .in_("interview_id", interview_ids)
        .order("created_at", desc=True)
        .execute()
    )

    feedback_rows = getattr(feedback_res, "data", None)
    feedback_by_interview: dict[str, list[dict[str, Any]]] = {}
    if isinstance(feedback_rows, list):
        for row in feedback_rows:
            if not isinstance(row, dict):
                continue
            iid = row.get("interview_id")
            if not iid:
                continue
            feedback_by_interview.setdefault(str(iid), []).append(row)

    for interview in interviews:
        if isinstance(interview, dict) and interview.get("id"):
            interview["feedback"] = feedback_by_interview.get(str(interview["id"]), [])

    return interviews
