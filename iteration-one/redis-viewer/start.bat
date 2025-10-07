@echo off
REM Redis Viewer Startup Script for Windows

echo Starting Redis Viewer...
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed
    echo Please install Node.js from https://nodejs.org/
    exit /b 1
)

REM Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: npm is not installed
    exit /b 1
)

REM Install dependencies if needed
if not exist "node_modules\" (
    echo Installing root dependencies...
    call npm install
)

if not exist "server\node_modules\" (
    echo Installing server dependencies...
    cd server
    call npm install
    cd ..
)

if not exist "client\node_modules\" (
    echo Installing client dependencies...
    cd client
    call npm install
    cd ..
)

REM Check for .env file
if not exist "server\.env" (
    echo No .env file found in server directory
    echo Creating .env from .env.example...
    copy server\.env.example server\.env
    echo Created server\.env - Please update with your Redis connection details if needed
    echo.
)

echo All dependencies installed
echo.
echo Starting development servers...
echo    - API Server: http://localhost:3001
echo    - Web UI: http://localhost:3000
echo.

REM Start the application
call npm run dev
