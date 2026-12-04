@echo off
cd /d "%~dp0"
start "GigMatch Backend" cmd /k "cd /d ""%~dp0backend"" && npm run dev"
timeout /t 3 /nobreak >nul
start "GigMatch Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
echo Backend and frontend terminals have been opened.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
