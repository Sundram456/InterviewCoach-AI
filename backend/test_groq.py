
import os
import sys
from dotenv import load_dotenv

def test_groq():
    # Load .env
    load_dotenv(override=True)
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        print("❌ GROQ_API_KEY not found in environment.")
        return

    print(f"🔑 Found API Key: {api_key[:5]}...{api_key[-4:]}")

    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        
        print("CONNECTING to Groq...", flush=True)
        completion = client.chat.completions.create(
            messages=[
                {
                    "role": "user",
                    "content": "Say 'Groq works!'",
                }
            ],
            model="llama-3.1-8b-instant",
        )
        print(f"✅ SUCCESS: {completion.choices[0].message.content}", flush=True)
        
    except Exception as e:
        print(f"❌ FAILED: {e}", flush=True)

if __name__ == "__main__":
    test_groq()
