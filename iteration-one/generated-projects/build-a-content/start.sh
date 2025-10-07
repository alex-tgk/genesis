#!/bin/bash

# Content Management System - Startup Script
# This script ensures all dependencies are installed and starts the development servers

set -e

echo "🚀 Starting Content Management System..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed"
    echo "Please install Node.js >= 18.0.0 from https://nodejs.org/"
    exit 1
fi

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ Error: pnpm is not installed"
    echo "Please install pnpm by running: npm install -g pnpm"
    exit 1
fi

echo "✅ Node.js and pnpm are installed"
echo ""

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    pnpm install
    echo ""
fi

echo "🌟 Starting development servers..."
echo "   - Backend API: http://localhost:3001"
echo "   - Frontend:    http://localhost:5176 (or next available port)"
echo ""
echo "Press Ctrl+C to stop the servers"
echo ""

# Start the application
PORT=3001 pnpm dev
