from fastapi import APIRouter, Depends, HTTPException
from app.services.auth import get_current_user_email
from app.services.supabase_service import get_interview_history
from collections import defaultdict
from datetime import datetime

router = APIRouter()

@router.get("/dashboard/stats")
async def get_dashboard_stats(
    email: str = Depends(get_current_user_email)
):
    # Fetch raw data from Supabase
    try:
        raw_interviews = get_interview_history(user_email=email)
    except Exception as e:
        print(f"Stats fetch error: {e}")
        raw_interviews = []

    if not raw_interviews:
        return {
            "total_interviews": 0,
            "average_score": 0,
            "topic_mastery": [],
            "score_history": [],
            "activity_heatmap": {},
            "avg_eye_contact": 0
        }

    # -- 1. Totals --
    total_interviews = len(raw_interviews)
    
    # -- 2. Avg Score --
    valid_scores = [i.get("average_score", 0) for i in raw_interviews if i.get("average_score") is not None]
    average_score = round(sum(valid_scores) / len(valid_scores), 1) if valid_scores else 0.0

    # -- 3. Eye Contact --
    # Aggregate from all nested feedback rows
    eye_contacts = []
    for iv in raw_interviews:
        feedbacks = iv.get("feedback", [])
        for fb in feedbacks:
            ec = fb.get("eye_contact_percent")
            if ec is not None:
                eye_contacts.append(ec)
    
    avg_eye_contact = round(sum(eye_contacts) / len(eye_contacts)) if eye_contacts else 0

    # -- 4. Topic Mastery --
    topic_scores = defaultdict(list)
    for iv in raw_interviews:
        topic = iv.get("topic", "Unknown")
        score = iv.get("average_score")
        if score is not None:
            topic_scores[topic].append(score)

    topic_mastery = []
    for topic, scores in topic_scores.items():
        avg = sum(scores) / len(scores) * 10 # Scale to 0-100
        topic_mastery.append({"topic": topic, "score": int(avg)})
    
    # -- 5. Score History --
    # Sort by date asc
    # raw_interviews is desc, so reverse it
    sorted_interviews = sorted(raw_interviews, key=lambda x: x.get("created_at") or "")
    # Take last 20
    score_history = []
    for iv in sorted_interviews[-20:]:  
        created_at_str = iv.get("created_at")
        score = iv.get("average_score")
        if created_at_str and score is not None:
             # Parse timestamp "2023-10-27T10:00:00+00:00" -> "Oct 27"
             try:
                 dt = datetime.fromisoformat(created_at_str.replace('Z', '+00:00'))
                 date_fmt = dt.strftime("%b %d")
                 score_history.append({"date": date_fmt, "score": score})
             except:
                 pass

    # -- 6. Heatmap --
    activity_heatmap = defaultdict(int)
    for iv in raw_interviews:
        created_at_str = iv.get("created_at")
        if created_at_str:
            # "2023-10-27T..." -> "2023-10-27"
            date_key = created_at_str.split("T")[0]
            activity_heatmap[date_key] += 1

    return {
        "total_interviews": total_interviews,
        "average_score": average_score,
        "topic_mastery": topic_mastery,
        "score_history": score_history,
        "activity_heatmap": activity_heatmap,
        "avg_eye_contact": avg_eye_contact
    }
