import requests
import os

ENDPOINT = "http://localhost:8000/analyze_answer"

# Need a dummy token? No, if we disable auth or mock it.
# But auth is enabled. The error might be in Auth!
# But user said 500. Auth usually 401/403.
# Let's try to hit it.

# We need a valid token.
# Actually, I can temporarily disable Auth in the backend code to debug the 500 logic 
# OR use a mock token if I had one.
# Generating a Clerk token is hard. 

# Alternative: Check if the 500 is happening BEFORE auth?
# "500 Internal Server Error" often happens in Dependencies unless handled.

# Let's try to upload a dummy file.
def test_upload():
    # create dummy wav
    with open("test.webm", "wb") as f:
        f.write(b"0" * 1024)

    files = {'audio': ('test.webm', open('test.webm', 'rb'), 'audio/webm')}
    data = {
        'user_email': 'test@example.com', 
        'question_text': 'test question',
        'eye_contact_percent': '50',
        'interview_id': ''
    }
    # No auth header -> Should be 401. 
    # If 500 -> Auth middleware crashed.
    try:
        res = requests.post(ENDPOINT, files=files, data=data) 
        print(f"Status: {res.status_code}")
        print(f"Body: {res.text}")
    except Exception as e:
        print(f"Request failed: {e}")

if __name__ == "__main__":
    test_upload()
