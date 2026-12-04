@echo off
cd /d "%~dp0backend"
if not exist .env (
  copy .env.example .env >nul
  echo Edit backend\.env and configure your MySQL password first.
  pause
  exit /b 1
)
call npm run dev
pause
