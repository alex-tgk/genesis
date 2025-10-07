#!/bin/bash

# Redis Docker Management Script

case "$1" in
  start)
    echo "🚀 Starting Redis in Docker..."
    docker run -d -p 6379:6379 --name redis-dev redis:alpine
    echo "✅ Redis started at localhost:6379"
    echo "   Container name: redis-dev"
    ;;

  stop)
    echo "🛑 Stopping Redis..."
    docker stop redis-dev
    docker rm redis-dev
    echo "✅ Redis stopped and removed"
    ;;

  restart)
    echo "🔄 Restarting Redis..."
    docker restart redis-dev
    echo "✅ Redis restarted"
    ;;

  logs)
    echo "📋 Redis logs (Ctrl+C to exit):"
    docker logs -f redis-dev
    ;;

  cli)
    echo "💻 Opening Redis CLI (type 'exit' to quit):"
    docker exec -it redis-dev redis-cli
    ;;

  status)
    echo "📊 Redis Status:"
    if docker ps | grep -q redis-dev; then
      echo "✅ Redis is running"
      docker exec redis-dev redis-cli INFO server | grep redis_version
      docker exec redis-dev redis-cli DBSIZE
    else
      echo "❌ Redis is not running"
      echo "   Run: ./redis-docker.sh start"
    fi
    ;;

  test)
    echo "🧪 Testing Redis connection..."
    if docker exec redis-dev redis-cli ping | grep -q PONG; then
      echo "✅ Redis is working!"
      echo ""
      echo "Sample data:"
      docker exec redis-dev redis-cli KEYS "*" | head -5
    else
      echo "❌ Redis is not responding"
    fi
    ;;

  sample-data)
    echo "📝 Adding sample data..."
    docker exec redis-dev redis-cli SET user:1 "John Doe"
    docker exec redis-dev redis-cli SET user:2 "Jane Smith"
    docker exec redis-dev redis-cli HSET user:3:profile name "Alice" email "alice@example.com" age "30"
    docker exec redis-dev redis-cli HSET config:app name "Genesis" version "1.0.0"
    docker exec redis-dev redis-cli SETEX session:abc123 3600 "active-session-data"
    docker exec redis-dev redis-cli LPUSH queue:tasks "task1" "task2" "task3"
    docker exec redis-dev redis-cli SADD tags:popular "react" "typescript" "nodejs"
    echo "✅ Sample data added!"
    echo ""
    echo "View it in Redis Viewer: http://localhost:3000"
    ;;

  flush)
    echo "⚠️  WARNING: This will delete ALL data in Redis!"
    read -p "Are you sure? (yes/no): " confirm
    if [ "$confirm" = "yes" ]; then
      docker exec redis-dev redis-cli FLUSHALL
      echo "✅ All Redis data cleared"
    else
      echo "❌ Aborted"
    fi
    ;;

  *)
    echo "Redis Docker Management"
    echo ""
    echo "Usage: ./redis-docker.sh [command]"
    echo ""
    echo "Commands:"
    echo "  start        Start Redis in Docker"
    echo "  stop         Stop and remove Redis container"
    echo "  restart      Restart Redis"
    echo "  status       Check if Redis is running"
    echo "  test         Test Redis connection"
    echo "  logs         View Redis logs"
    echo "  cli          Open Redis CLI"
    echo "  sample-data  Add sample data for testing"
    echo "  flush        Delete all Redis data (WARNING)"
    echo ""
    echo "Examples:"
    echo "  ./redis-docker.sh start"
    echo "  ./redis-docker.sh status"
    echo "  ./redis-docker.sh cli"
    ;;
esac
