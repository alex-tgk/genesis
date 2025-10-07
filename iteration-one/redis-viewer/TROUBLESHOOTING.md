# Redis Viewer - Troubleshooting Guide

## ❌ Error: "Cannot Connect to Redis"

This error occurs when the Redis Viewer cannot connect to a Redis server.

### Quick Diagnosis

Run this command to check if Redis is running:
```bash
# Try to connect to Redis
nc -zv localhost 6379
```

**If it says "Connection refused"** → Redis is not running (see solutions below)

---

## Solutions

### Option 1: Install and Start Redis (Recommended)

#### macOS (using Homebrew)

```bash
# Install Redis
brew install redis

# Start Redis now
brew services start redis

# Or start Redis in foreground (see logs)
redis-server

# Verify it's running
redis-cli ping
# Should return: PONG
```

#### Linux (Ubuntu/Debian)

```bash
# Install Redis
sudo apt-get update
sudo apt-get install redis-server

# Start Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Verify
redis-cli ping
```

#### Windows

**Option A: WSL (Recommended)**
```bash
# In WSL terminal
sudo apt-get update
sudo apt-get install redis-server
sudo service redis-server start
```

**Option B: Windows Native**
1. Download from: https://github.com/microsoftarchive/redis/releases
2. Extract and run `redis-server.exe`

#### Using Docker

```bash
# Start Redis in a container
docker run -d -p 6379:6379 --name redis redis:alpine

# Check logs
docker logs redis

# Stop when done
docker stop redis
docker rm redis
```

---

### Option 2: Use OrbStack (macOS Alternative)

OrbStack provides an easier way to run Redis:

```bash
# Install OrbStack
brew install orbstack

# Run Redis
orb run redis

# Redis is now available at localhost:6379
```

---

### Option 3: Connect to Remote Redis

If you have a remote Redis instance:

1. Edit `redis-viewer/server/.env`:
```env
REDIS_URL=redis://your-remote-host:6379

# With password
REDIS_URL=redis://:your-password@your-host:6379

# With username and password
REDIS_URL=redis://username:password@host:port
```

2. Restart the Redis Viewer

---

### Option 4: Use Genesis Project's Redis

If your Genesis project is supposed to have Redis:

1. **Check if Genesis server is running:**
```bash
cd /Users/acarroll/dev/projects/genesis/iteration-one
pnpm dev
```

2. **The Genesis server should start Redis automatically** (check the logs)

3. **Once Genesis is running, restart Redis Viewer:**
```bash
cd redis-viewer
./start.sh
```

---

## Verification Steps

After starting Redis, verify the connection:

### 1. Test with redis-cli (if installed)
```bash
redis-cli ping
# Should return: PONG

redis-cli info server
# Should show Redis version and info
```

### 2. Test with nc (netcat)
```bash
nc -zv localhost 6379
# Should show: Connection to localhost port 6379 [tcp/*] succeeded!
```

### 3. Test with the Redis Viewer
```bash
cd redis-viewer
./start.sh
# Open http://localhost:3000
# Should show connected status
```

---

## Common Issues

### Issue: Port 6379 Already in Use

**Symptom**: Redis won't start, says "Address already in use"

**Solution**:
```bash
# Find what's using port 6379
lsof -i :6379

# Kill the process
kill -9 <PID>

# Or use a different port in redis-viewer/server/.env
REDIS_URL=redis://localhost:6380
```

### Issue: Redis Authentication Required

**Symptom**: Error mentions "NOAUTH" or authentication

**Solution**: Add password to `redis-viewer/server/.env`:
```env
REDIS_URL=redis://:your-redis-password@localhost:6379
```

### Issue: Redis Viewer Shows Wrong Data

**Symptom**: Shows keys from another project

**Solution**: You're connected to the correct Redis! Just flush if needed:
```bash
# WARNING: This deletes ALL keys
redis-cli FLUSHALL

# Or connect to a different Redis database (0-15)
REDIS_URL=redis://localhost:6379/1
```

### Issue: Can't Install Redis

**Solution**: Use Docker instead:
```bash
# One-liner to start Redis
docker run -d -p 6379:6379 redis:alpine
```

---

## Quick Redis Installation Commands

### macOS
```bash
brew install redis && brew services start redis
```

### Ubuntu/Debian
```bash
sudo apt-get install redis-server && sudo systemctl start redis-server
```

### Docker (Any OS)
```bash
docker run -d -p 6379:6379 --name redis redis:alpine
```

---

## Testing Your Setup

### 1. Start Redis
Choose one method above

### 2. Verify Connection
```bash
# Method 1: redis-cli
redis-cli ping

# Method 2: netcat
echo "PING" | nc localhost 6379

# Method 3: curl (if Redis HTTP module enabled)
curl http://localhost:6379
```

### 3. Add Test Data
```bash
redis-cli SET test:key "Hello Redis"
redis-cli GET test:key
```

### 4. Open Redis Viewer
```bash
cd redis-viewer
./start.sh
```

Go to http://localhost:3000 and you should see `test:key`!

---

## Still Having Issues?

### Check the Logs

**Redis Viewer Server Logs:**
The terminal where you ran `./start.sh` should show:
```
✓ Connected to Redis
🚀 Redis Viewer API running on http://localhost:3001
```

If you see an error, it will tell you exactly what's wrong.

**Redis Logs:**
```bash
# If started with brew services
tail -f /usr/local/var/log/redis.log

# If started with redis-server
# Logs appear in the terminal

# If in Docker
docker logs redis
```

### Enable Debug Mode

Edit `redis-viewer/server/src/index.ts` and uncomment debugging:

```typescript
redisClient.on('error', (err) => {
  console.error('Redis Client Error', err);
  console.error('Full error:', JSON.stringify(err, null, 2)); // Add this
});
```

### Check Node Modules

Sometimes the Redis client package has issues:
```bash
cd redis-viewer/server
rm -rf node_modules package-lock.json
npm install
```

---

## Alternative: Use the Genesis Project Data

If your Genesis project is what you want to view:

1. **Start Genesis server first:**
```bash
cd /Users/acarroll/dev/projects/genesis/iteration-one
pnpm dev
```

2. **Check Genesis .env for Redis config:**
```bash
cat server/.env | grep REDIS
```

3. **Use that config in Redis Viewer:**
```bash
cd redis-viewer/server
# Copy the REDIS_* values from Genesis
nano .env
```

---

## Success Checklist

- [ ] Redis is installed
- [ ] Redis is running (verify with `redis-cli ping` or `nc -zv localhost 6379`)
- [ ] Redis Viewer `.env` has correct `REDIS_URL`
- [ ] Redis Viewer is running (`./start.sh`)
- [ ] Browser shows http://localhost:3000 with connection status
- [ ] Can see keys (or shows "No keys found" if database is empty)

---

## Need More Help?

1. **Check what's running:**
```bash
ps aux | grep redis
lsof -i :6379
```

2. **Check Redis Viewer logs:**
```bash
cd redis-viewer
npm run dev:server
# Watch for connection errors
```

3. **Try a fresh start:**
```bash
# Kill all Redis processes
pkill redis

# Start Redis fresh
redis-server

# In another terminal, start viewer
cd redis-viewer
./start.sh
```

---

**Pro Tip**: The easiest way is Docker:
```bash
docker run -d -p 6379:6379 --name redis redis:alpine && cd redis-viewer && ./start.sh
```

This starts Redis and the viewer in one go! 🚀
