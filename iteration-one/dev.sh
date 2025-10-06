#!/bin/bash

# Start both development servers

echo "╔═══════════════════════════════════════════════════════╗"
echo "║                                                       ║"
echo "║   Genesis AI Software Architect - Development        ║"
echo "║                                                       ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
echo "Starting servers..."
echo ""

# Start backend
cd server
pnpm dev &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 3

# Start frontend
cd ../client
pnpm dev &
FRONTEND_PID=$!

echo ""
echo "✅ Servers started!"
echo ""
echo "   Backend:  http://localhost:3000"
echo "   Frontend: Check the Vite output above for the port"
echo ""
echo "   Press Ctrl+C to stop both servers"
echo ""

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
