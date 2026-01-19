import os
import requests
from dotenv import load_dotenv

load_dotenv("backend/.env")

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

print(f"URL: '{url}'")
print(f"Key length: {len(key) if key else 0}")

if not url:
    print("URL is empty!")
    exit(1)

try:
    # Supabase REST API usually has /rest/v1
    # But let's just try to hit the root or a known endpoint
    target = f"{url}/rest/v1/"
    print(f"Connecting to {target}...")
    resp = requests.get(target, headers={"apikey": key, "Authorization": f"Bearer {key}"})
    print(f"Status: {resp.status_code}")
    print("Connection successful!")
except Exception as e:
    print(f"Connection failed: {e}")
