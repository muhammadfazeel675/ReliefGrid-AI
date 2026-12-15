from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_classify_contract():
    res = client.post("/classify", json={"text": "We need clean water for 6 people"})
    assert res.status_code == 200
    assert set(res.json()) == {"label", "confidence", "model"}


def test_classify_rejects_empty_text():
    assert client.post("/classify", json={"text": ""}).status_code == 422
