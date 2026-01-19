from pydantic import BaseModel, Field


class AnalyzeAnswerResponse(BaseModel):
    feedback_id: str
    score: int = Field(ge=1, le=10)
    ai_feedback: str
    transcript: str
