@echo off
echo Start the ML API and application API in separate terminals.
echo ML API: cd backend_ml ^&^& python -m uvicorn backend.main:app --port 8001
echo App API: cd backend ^&^& uvicorn app.main:app --port 8000 --reload
