@echo off
REM Content Management System - Startup Script (Windows)
REM This script ensures all dependencies are installed and starts the development servers

echo Starting Content Management System...
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed
    echo Please install Node.js >= 18.0.0 from https://nodejs.org/
    exit /b 1
)

REM Check if pnpm is installed
where pnpm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: pnpm is not installed
    echo Please install pnpm by running: npm install -g pnpm
    exit /b 1
)

echo Node.js and pnpm are installed
echo.

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    call pnpm install
    echo.
)

echo Starting development servers...
echo    - Backend API: http://localhost:3001
echo    - Frontend:    http://localhost:5176 (or next available port)
echo.
echo Press Ctrl+C to stop the servers
echo.

REM Start the application
set PORT=3001
call pnpm dev
