#!/bin/bash

# Genesis Interface Startup Script
# This script handles all setup and starts the application

set -e

echo "╔═══════════════════════════════════════════════════════╗"
echo "║                                                       ║"
echo "║   Genesis AI Software Architect - Interface          ║"
echo "║                                                       ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm is not installed"
    echo "📦 Installing pnpm..."
    npm install -g pnpm
    echo "✅ pnpm installed successfully"
fi

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚙️  Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
    echo "ℹ️  You can edit .env to configure your environment"
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    pnpm install
    echo "✅ Dependencies installed"
fi

# Build the application if needed
echo "🔨 Building application..."
pnpm build

echo ""
echo "🚀 Starting Genesis Interface..."
echo ""
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:3000"
echo ""
echo "   Press Ctrl+C to stop"
echo ""

# Start both server and client in development mode
pnpm dev
