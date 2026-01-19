from __future__ import annotations

import os
import shutil
import tempfile
import uuid
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.models import Feedback, Interview

from app.services.transcription import transcribe_audio
import json
from app.services.grading import grade_answer
from app.services.conversation import generate_conversation_turn
from app.services.auth import get_current_user_email

router = APIRouter()


@router.get("/interviews/me")
def get_my_interviews(authed_email: str = Depends(get_current_user_email)) -> dict:
    """Return interview history for the authenticated user (Supabase)."""

    try:
        from app.services.supabase_service import get_interview_history

        data = get_interview_history(user_email=authed_email)
        print(f"📥 /interviews/me authed_email={authed_email} interviews={len(data)}")

        supa_url = (os.getenv("SUPABASE_URL", "") or "").strip()
        hostname = urlparse(supa_url).hostname or ""
        project_ref = hostname.split(".")[0] if hostname else ""

        return {
            "user_email": authed_email,
            "interviews": data,
            "debug": {
                "module": __file__,
                "supabase_project_ref": project_ref,
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/interviews/{user_email}")
def get_interviews(user_email: str, authed_email: str = Depends(get_current_user_email)) -> dict:
    """Return interview history for a user (Supabase)."""

    if (user_email or "").strip().lower() != (authed_email or "").strip().lower():
        raise HTTPException(status_code=403, detail="Forbidden")

    try:
        from app.services.supabase_service import get_interview_history

        data = get_interview_history(user_email=user_email)
        return {"user_email": authed_email, "interviews": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze_answer")
def analyze_answer(
    user_email: str = Form(""),
    topic: str = Form("unknown"),
    question_text: str = Form(""),
    eye_contact_percent: str | int = Form(0), # Relaxed type
    audio: UploadFile = File(...),
    interview_id: str | None = Form(None),
    conversation_history: str | None = Form(None),
    experience_level: str = Form("Mid-Level"),
    duration: str = Form("Short"),
    # db dependency removed to prevent crash on missing DATABASE_URL
    authed_email: str = Depends(get_current_user_email),
) -> dict:
    """Analyze answer: audio -> transcript -> Gemini grade -> Persist -> Generate Follow-up."""

    if (user_email or "").strip().lower() != (authed_email or "").strip().lower():
        raise HTTPException(status_code=403, detail="Forbidden")

    print(f"🧑 /analyze_answer authed_email={authed_email} user_email={user_email}")

    temp_path = ""
    try:
        # Parse history
        history_list = []
        if conversation_history:
            try:
                history_list = json.loads(conversation_history)
            except Exception:
                pass

        suffix = os.path.splitext(audio.filename or "")[1] or ".webm"
        with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{uuid.uuid4().hex}{suffix}") as tmp:
            temp_path = tmp.name
            print(f"💾 Saving audio to {temp_path}")
            shutil.copyfileobj(audio.file, tmp)

        transcript = transcribe_audio(temp_path)

        # 1. Grade the answer (for persistence)
        ai_grade = grade_answer(question_text, transcript)

        # 2. Generate Conversation Turn (Llama 3)
        ai_turn = generate_conversation_turn(
            current_question=question_text, 
            user_transcript=transcript, 
            chat_history=history_list,
            role=topic,
            experience_level=experience_level,
            duration=duration
        )

        # Safe cast eye_contact_percent
        try:
             safe_eye_contact = int(float(eye_contact_percent))
        except:
             safe_eye_contact = 0

        result = {
            "transcript": transcript,
            "eye_contact_percent": safe_eye_contact,
            **ai_grade,
            **ai_turn,
            "interview_id": interview_id or str(uuid.uuid4()), # Fallback ID
            "persisted": False
        }

        # Supabase persistence (Try/Except isolate)
        try:
            from app.services.supabase_service import save_interview_result
            supa_interview_id = save_interview_result(
                user_email=user_email,
                topic=topic,
                question_text=question_text,
                transcript=transcript,
                ai_feedback=ai_grade,
                eye_contact_percent=safe_eye_contact,
                interview_id=interview_id,
            )
            result["interview_id"] = supa_interview_id
            result["persisted"] = True
        except Exception as e:
            print(f"⚠️ Supabase save failed: {e}")

        return result

    except Exception as e:
        print(f"🔥 Critical Error in analyze_answer: {e}")
        # Return a safe fallback rather than 500
        return {
            "transcript": "(error processing)",
            "reaction": "I encountered a technical glitch.",
            "next_question": "Let's try that again. Could you repeat your answer?",
            "status": "error",
            "interview_id": interview_id,
        }
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except:
                pass

