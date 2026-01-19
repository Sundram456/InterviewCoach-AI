from __future__ import annotations

import os
from dotenv import load_dotenv


def _load_env() -> None:
    # Load backend/.env if present, otherwise fall back to default search.
    here = os.path.dirname(__file__)
    root = os.path.abspath(os.path.join(here, "..", ".."))  # backend/
    load_dotenv(os.path.join(root, ".env"), override=False)
    load_dotenv(override=False)


def transcribe_audio(file_path: str) -> str:
    """Transcribe an audio file via Groq Whisper.

    Args:
        file_path: Path to audio file on disk.

    Returns:
        Transcript text.
    """

    print("🎙️ Transcribing...")
    _load_env()

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return "(transcription error: GROQ_API_KEY missing)"

    try:
        from groq import Groq

        client = Groq(api_key=api_key)
        with open(file_path, "rb") as f:
            # Groq Python SDK: OpenAI-compatible audio transcription.
            result = client.audio.transcriptions.create(
                model="whisper-large-v3",
                file=f,
                language="en",
            )

        print(f"📝 Raw transcript result: {result}")

        text = getattr(result, "text", None)
        if isinstance(text, str) and text.strip():
            print(f"✅ Text found: {text[:50]}...")
            return text.strip()

        # Some SDK versions may return dict-like objects.
        if isinstance(result, dict) and isinstance(result.get("text"), str):
            return result["text"].strip()

        print("⚠️ No text found in result.")
        return "(transcription error: empty response)"
    except Exception as e:
        print(f"❌ Transcription failed: {e}")
        return "(transcription failed)"
