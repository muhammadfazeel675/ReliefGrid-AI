# ReliefGrid AI service

Python FastAPI module. In Sprint 1 it only exposes a health check and the placeholder
`/classify` contract; the AI features arrive in later sprints.

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\uvicorn main:app --reload --port 8000
```

Run the tests with `.venv\Scripts\pytest`.
