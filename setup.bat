@echo off
setlocal
cd /d "%~dp0"
echo ==========================================
echo       GigMatch Project Setup
echo ==========================================
echo.
echo [1/4] Installing backend dependencies...
call npm install --prefix backend
if errorlevel 1 goto error

echo.
echo [2/4] Installing frontend dependencies...
call npm install --prefix frontend
if errorlevel 1 goto error

if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo.
  echo Created backend\.env. Edit it and enter your MySQL password.
)
if not exist "frontend\.env" copy "frontend\.env.example" "frontend\.env" >nul

echo.
echo [3/4] Generating Prisma Client...
call npm run db:generate
if errorlevel 1 goto error

echo.
echo [4/4] Next, create the database using database\schema.sql in MySQL Workbench,
echo then run: npm run db:push and npm run db:seed

echo.
echo Setup dependencies completed.
pause
exit /b 0
:error
echo.
echo Setup failed. Read the error above and fix it before continuing.
pause
exit /b 1
