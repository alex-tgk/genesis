# Quick Start Guide - Redis Viewer

## 🚀 Get Started in 3 Steps

### Step 1: Make sure Redis is running

```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# If Redis is not running, start it:
redis-server
```

### Step 2: Start the Redis Viewer

**On macOS/Linux:**
```bash
cd redis-viewer
./start.sh
```

**On Windows:**
```cmd
cd redis-viewer
start.bat
```

### Step 3: Open in Browser

The application will automatically open at:
- **Web UI**: http://localhost:3000
- **API**: http://localhost:3001

That's it! You're ready to view and manage your Redis database. 🎉

---

## Common Tasks

### View All Keys
1. Default view shows all keys (`*` pattern)
2. Click any key to see its value

### Search for Specific Keys
1. Enter a pattern in the search box (e.g., `user:*`)
2. Press Enter or click the search icon

### Add a New Key
1. Click the `+` button
2. Fill in key name, type, and value
3. Optionally set TTL (time to live)
4. Click "Add Key"

### Delete a Key
- Click the trash icon next to the key
- Or select the key and click "Delete" in the detail panel

### Refresh Data
- Click the refresh button in the top-right corner

---

## Connection Configuration

The application connects to `redis://localhost:6379` by default.

To connect to a different Redis instance:

1. Edit `redis-viewer/server/.env`
2. Update the `REDIS_URL` variable:

```env
# Local Redis
REDIS_URL=redis://localhost:6379

# Remote Redis with password
REDIS_URL=redis://:password@hostname:6379

# Redis with username and password
REDIS_URL=redis://username:password@hostname:6379
```

3. Restart the application

---

## Troubleshooting

### "Cannot Connect to Redis"

**Problem**: The application shows a connection error.

**Solution**:
1. Make sure Redis is running: `redis-cli ping`
2. Check the `REDIS_URL` in `server/.env`
3. For local Redis, use: `redis://localhost:6379`

### Port Already in Use

**Problem**: Ports 3000 or 3001 are already in use.

**Solution**:
1. Stop other applications using these ports
2. Or change the ports:
   - Frontend: Edit `client/vite.config.ts`
   - Backend: Edit `server/.env`

### Dependencies Not Installing

**Problem**: `npm install` fails.

**Solution**:
1. Make sure you have Node.js v18 or higher: `node --version`
2. Clear cache: `npm cache clean --force`
3. Try again: `./start.sh` (or `start.bat` on Windows)

---

## What You Can Do

✅ **View Keys**: Browse all keys in your Redis database
✅ **Search**: Filter keys using patterns (e.g., `user:*`, `session:*`)
✅ **Inspect Values**: See key types, values, TTL, and size
✅ **Add Keys**: Create new string or hash keys
✅ **Delete Keys**: Remove unwanted keys
✅ **Monitor**: View key count and memory usage
✅ **Multiple Types**: Support for String, Hash, List, Set, and ZSet

---

## Support

Need help? Check the full [README.md](README.md) for detailed documentation.

---

**Happy Redis browsing!** 🎯
