@echo off
title SNPSU CampusAI Fullstack System
echo ====================================================
echo Starting SNPSU CampusAI (Backend + Frontend)...
echo ====================================================

:: Launch Backend in its own window
start "SNPSU Backend (FastAPI)" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

:: Launch Frontend in its own window
start "SNPSU Frontend (Vite React)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

:: Wait briefly then open the app in the browser
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo ====================================================
echo Both servers are running!
echo - Backend API:  http://127.0.0.1:8000
echo - Frontend Web: http://localhost:5173
echo ====================================================
echo.
pause
