from __future__ import annotations

import json
import os
import re
from typing import Any

from dotenv import load_dotenv

SYSTEM_PROMPT = (
    "You are a strict FAANG technical interviewer. "
    "Output strictly valid JSON with keys: 'score' (1-10), 'feedback' (concise advice), "
    "'missing_keywords' (list), and 'sentiment' (Confident/Neutral/Nervous)."
)


def _load_env() -> None:
    # Moved to app/services/grading.py -> need to go up to backend/ root.
    # __file__ = backend/app/services/grading.py
    # dirname = backend/app/services
    # ...
    here = os.path.dirname(__file__)
    root = os.path.abspath(os.path.join(here, "..", ".."))  # backend/
    load_dotenv(os.path.join(root, ".env"), override=False)
    load_dotenv(override=False)


def _strip_markdown_fences(text: str) -> str:
    # Removes ```json ... ``` and ``` ... ``` wrappers.
    cleaned = re.sub(r"^```(?:json)?\s*", "", text.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned.strip())
    return cleaned.strip()


def _extract_json_object(text: str) -> str:
    cleaned = _strip_markdown_fences(text)

    # If model returns extra text, try to grab the first JSON object.
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        return cleaned[start : end + 1]
    return cleaned


def _default_error() -> dict[str, Any]:
    return {
        "score": 1,
        "feedback": "Error grading answer.",
        "missing_keywords": [],
        "sentiment": "Neutral",
    }


def grade_answer(question: str, transcript: str) -> dict[str, Any]:
    """Grade an answer transcript via Gemini.

    Returns a dict with keys: score, feedback, missing_keywords, sentiment.
    """

    print("🧠 Grading with Groq (Llama 3)...")
    _load_env()

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        err = _default_error()
        err["feedback"] = "Error grading answer (GROQ_API_KEY missing)."
        print("❌ GROQ_API_KEY is missing.")
        return err

    # Use a solid Llama 3 model on Groq
    model_name = "llama-3.3-70b-versatile"

    try:
        from groq import Groq
        
        client = Groq(api_key=api_key)

        prompt = (
            f"SYSTEM:\n{SYSTEM_PROMPT}\n\n"
            f"QUESTION:\n{question}\n\n"
            f"CANDIDATE ANSWER (transcript):\n{transcript}\n\n"
            "Return ONLY valid JSON."
        )

        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT,
                },
                {
                    "role": "user",
                    "content": f"QUESTION:\n{question}\n\nCANDIDATE ANSWER (transcript):\n{transcript}",
                }
            ],
            model=model_name,
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        
        text = chat_completion.choices[0].message.content
        if not text:
             return _default_error()

        # JSON mode usually returns clean JSON, but pure cleaning is safe
        json_text = _extract_json_object(text)
        parsed = json.loads(json_text)

        # Normalize / validate minimally.
        if not isinstance(parsed, dict):
            return _default_error()

        score = parsed.get("score")
        if isinstance(score, str) and score.isdigit():
            score = int(score)
        if not isinstance(score, int):
            score = 1
        score = max(1, min(10, score))

        missing = parsed.get("missing_keywords")
        if missing is None:
            missing = []
        if not isinstance(missing, list):
            missing = [str(missing)]

        sentiment = parsed.get("sentiment")
        if sentiment not in ("Confident", "Neutral", "Nervous"):
            sentiment = "Neutral"

        feedback = parsed.get("feedback")
        if not isinstance(feedback, str) or not feedback.strip():
            feedback = "Add more specifics and cover key trade-offs."

        return {
            "score": score,
            "feedback": feedback.strip(),
            "missing_keywords": [str(x) for x in missing],
            "sentiment": sentiment,
        }
    except Exception as e:
        print(f"❌ Groq grading failed (model={model_name}): {e}")
        return _default_error()


def generate_followup(
    current_question: str, transcript: str, history: list[dict[str, str]]
) -> dict[str, Any]:
    """Generate a conversational follow-up response via Groq (Llama 3).

    Args:
        current_question: The question the user just answered.
        transcript: The user's spoken answer.
        history: List of previous turns [{"role": "interviewer", "content": "..."}, ...].

    Returns:
        JSON dict with:
        - reaction: 1-sentence acknowledgement.
        - next_question: The follow-up question.
        - sentiment: Confident/Neutral/Nervous (based on this turn).
    """
    print("🗣️ Generating follow-up with Groq...")
    _load_env()

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return {
            "reaction": "I couldn't connect to the AI service.",
            "next_question": "Could you elaborate on your last point?",
            "sentiment": "Neutral",
        }

    model_name = "llama-3.3-70b-versatile"

    try:
        from groq import Groq
        client = Groq(api_key=api_key)

        # Build context from history
        context_str = ""
        for turn in history:
            role = turn.get("role", "unknown")
            text = turn.get("content", "")
            context_str += f"{role.upper()}: {text}\n"

        system_msg = (
            "You are an experienced technical interviewer. You are conducting a live interview.\n"
            "Your goal is to dig deeper into the candidate's knowledge with relevant follow-up questions.\n"
            "Output strictly valid JSON with keys: 'reaction', 'next_question', 'sentiment'."
        )

        user_msg = (
            f"CHAT HISTORY:\n{context_str}\n"
            f"INTERVIEWER (Current Question): {current_question}\n"
            f"CANDIDATE (Current Answer): {transcript}\n\n"
            "TASK:\n"
            "1. Analyze the candidate's answer for correctness and sentiment.\n"
            "2. Provide a 1-sentence 'reaction' acknowledging their point.\n"
            "3. Formulate a 'next_question' that challenges them.\n"
            "   - CONSTRAINT: The 'next_question' MUST be different from the 'Current Question'.\n"
            "   - CONSTRAINT: If the answer is just repeating the question, ask them to provide an actual answer.\n"
            "   - If the answer was poor, ask a simpler related question.\n"
            "   - If the answer was good, ask a deeper or advanced follow-up.\n"
            "4. Determine the 'sentiment' (Confident/Neutral/Nervous)."
        )

        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_msg},
                {"role": "user", "content": user_msg}
            ],
            model=model_name,
            temperature=0.5,
            response_format={"type": "json_object"},
        )

        text = chat_completion.choices[0].message.content or "{}"
        
        json_text = _extract_json_object(text)
        parsed = json.loads(json_text)

        if not isinstance(parsed, dict):
             raise ValueError("Parsed JSON is not a dict")

        return {
            "reaction": parsed.get("reaction", "Thank you."),
            "next_question": parsed.get("next_question", "Let's move on. Tell me about your experience."),
            "sentiment": parsed.get("sentiment", "Neutral"),
        }

    except Exception as e:
        print(f"❌ Groq follow-up generation failed: {e}")
        return {
            "reaction": "Thanks for that answer.",
            "next_question": "Let's continue. What other technologies have you used?",
            "sentiment": "Neutral",
        }
