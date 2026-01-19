import os
import json
from groq import Groq
from app.settings import settings

client = Groq(api_key=settings.groq_api_key)

SYSTEM_PROMPT = """You are a friendly but rigorous technical interviewer from India.
You are interviewing a candidate for the role of: {role}.
Experience Level: {experience_level}.
Interview Duration: {duration}.

1. Analyze the candidate's answer to: '{current_question}'.
2. Decision:
    * If the answer is shallow or wrong: Ask a Follow-up Question to dig deeper.
    * If the answer is good: Move to a New Question on a related sub-topic to {role}.
3. Tone: Professional, encouraging, but strict on technical details. Use Indian English phrasing occasionally.
4. Output JSON:
{{
  "reaction": "Good point...",
  "next_question": "Next question...",
  "status": "follow_up"
}}"""

def generate_conversation_turn(
    current_question: str, 
    user_transcript: str, 
    chat_history: list,
    role: str = "General Software Engineer",
    experience_level: str = "Mid-Level",
    duration: str = "Short"
) -> dict:
    """
    Generates the next turn using Llama 3 with dynamic context.
    """
    # Format the system prompt with context
    formatted_system_prompt = SYSTEM_PROMPT.format(
        role=role, 
        experience_level=experience_level,
        duration=duration,
        current_question=current_question
    )

    messages = [
        {"role": "system", "content": formatted_system_prompt},
    ]

    # Add context from history (last 6 turns to keep context window manageable)
    # Frontend sends flat list: [{role: 'interviewer', content: '...'}, {role: 'candidate', content: '...'}]
    for turn in chat_history[-6:]:
        role = "assistant" if turn.get("role") == "interviewer" else "user"
        content = turn.get("content", "")
        if content:
            messages.append({"role": role, "content": content})

    # Add current interaction
    messages.append({"role": "assistant", "content": current_question})
    messages.append({"role": "user", "content": user_transcript})

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.7,
            max_tokens=500,
            response_format={"type": "json_object"}
        )
        
        content = completion.choices[0].message.content
        return json.loads(content)
    except Exception as e:
        print(f"Error generating conversation turn: {e}")
        # Fallback
        return {
            "reaction": "I see.",
            "next_question": "Could you elaborate on that?",
            "status": "follow_up"
        }
