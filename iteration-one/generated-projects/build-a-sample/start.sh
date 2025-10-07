#!/bin/bash

echo "🚀 Starting Precision Auto Repair Landing Page..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed."
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ Error: pnpm is not installed."
    echo "Installing pnpm globally..."
    npm install -g pnpm
fi

echo "✅ Node.js and pnpm are installed"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo ""
echo "✅ Dependencies installed successfully"
echo ""
echo "🌐 Starting development server..."
echo ""

# Start the development server
pnpm dev
