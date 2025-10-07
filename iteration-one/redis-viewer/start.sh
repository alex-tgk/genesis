#!/bin/bash

# Redis Viewer Startup Script

set -e

echo "🚀 Starting Redis Viewer..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ Error: npm is not installed"
    exit 1
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing root dependencies..."
    npm install
fi

if [ ! -d "server/node_modules" ]; then
    echo "📦 Installing server dependencies..."
    cd server && npm install && cd ..
fi

if [ ! -d "client/node_modules" ]; then
    echo "📦 Installing client dependencies..."
    cd client && npm install && cd ..
fi

# Check if .env file exists in server
if [ ! -f "server/.env" ]; then
    echo "⚠️  No .env file found in server directory"
    echo "📝 Creating .env from .env.example..."
    cp server/.env.example server/.env
    echo "✓ Created server/.env - Please update with your Redis connection details if needed"
    echo ""
fi

echo "✓ All dependencies installed"
echo ""
echo "🎯 Starting development servers..."
echo "   - API Server: http://localhost:3001"
echo "   - Web UI: http://localhost:3000"
echo ""

# Start the application
npm run dev
