#!/bin/bash
echo "Starting Route Optimization AI Backend (FastAPI)..."
python3 -m uvicorn model.api:app --reload --port 8000 &

echo "Starting React UI..."
npm run dev &

wait
