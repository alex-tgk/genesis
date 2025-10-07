@echo off
echo.
echo Starting Precision Auto Repair Landing Page...
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed.
    echo Please install Node.js 18+ from https://nodejs.org/
    exit /b 1
)

REM Check if pnpm is installed
where pnpm >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: pnpm is not installed.
    echo Installing pnpm globally...
    call npm install -g pnpm
)

echo Node.js and pnpm are installed
echo.

REM Install dependencies
echo Installing dependencies...
call pnpm install

if %errorlevel% neq 0 (
    echo Failed to install dependencies
    exit /b 1
)

echo.
echo Dependencies installed successfully
echo.
echo Starting development server...
echo.

REM Start the development server
call pnpm dev
