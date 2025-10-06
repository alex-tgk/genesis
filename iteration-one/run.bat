@echo off
REM Genesis Interface Startup Script for Windows

echo ╔═══════════════════════════════════════════════════════╗
echo ║                                                       ║
echo ║   Genesis AI Software Architect - Interface          ║
echo ║                                                       ║
echo ╚═══════════════════════════════════════════════════════╝
echo.

REM Check if pnpm is installed
where pnpm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ pnpm is not installed
    echo 📦 Installing pnpm...
    npm install -g pnpm
    echo ✅ pnpm installed successfully
)

REM Check if .env exists
if not exist .env (
    echo ⚙️  Creating .env file from template...
    copy .env.example .env
    echo ✅ .env file created
    echo ℹ️  You can edit .env to configure your environment
)

REM Check if node_modules exists
if not exist node_modules (
    echo 📦 Installing dependencies...
    pnpm install
    echo ✅ Dependencies installed
)

REM Build the application
echo 🔨 Building application...
pnpm build

echo.
echo 🚀 Starting Genesis Interface...
echo.
echo    Frontend: http://localhost:5173
echo    Backend:  http://localhost:3000
echo.
echo    Press Ctrl+C to stop
echo.

REM Start both server and client in development mode
pnpm dev
