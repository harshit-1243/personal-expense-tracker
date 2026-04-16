@echo off
echo ========================================
echo   Expense Tracker - Startup Script
echo ========================================
echo.

REM Check if .env exists
if not exist .env (
    echo [ERROR] .env file not found!
    echo Please copy .env.example to .env and configure it.
    echo.
    pause
    exit /b 1
)

echo [1/3] Installing dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] npm install failed!
    pause
    exit /b 1
)

echo.
echo [2/3] Generating Prisma client...
call npx prisma generate
if errorlevel 1 (
    echo [ERROR] Prisma generate failed!
    pause
    exit /b 1
)

echo.
echo [3/3] Starting development server...
echo.
echo Server will start at http://localhost:3000
echo Press Ctrl+C to stop the server
echo.
call npm run dev

pause
