@echo off
echo Starting Route Optimization AI Backend (FastAPI)...
start cmd /k "python -m uvicorn model.api:app --reload --port 8000"

echo Starting React UI...
start cmd /k "npm run dev"

echo Both services started!
