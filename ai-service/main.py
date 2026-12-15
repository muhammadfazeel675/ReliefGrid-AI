"""ReliefGrid AI service (FastAPI).

Sprint 1 skeleton (S1-1, S1-2): a separate module with its own API contract and a health check.
The AI features (request classification, duplicate detection, priority scoring, RAG chatbot)
are added in later sprints behind the endpoints listed in docs/api-contracts.md.
"""
from datetime import datetime, timezone

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="ReliefGrid AI service", version="0.1.0")
STARTED_AT = datetime.now(timezone.utc)


class ClassifyRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class ClassifyResponse(BaseModel):
    label: str
    confidence: float
    model: str


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "reliefgrid-ai", "startedAt": STARTED_AT.isoformat()}


@app.post("/classify", response_model=ClassifyResponse)
def classify(body: ClassifyRequest) -> ClassifyResponse:
    """Placeholder contract for relief request classification (Sprint 3).

    Returns a fixed "unclassified" answer so the API can integrate against the contract now.
    """
    return ClassifyResponse(label="unclassified", confidence=0.0, model="placeholder")
