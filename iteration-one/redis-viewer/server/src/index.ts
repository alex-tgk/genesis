import express from 'express';
import cors from 'cors';
import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Middleware
app.use(cors());
app.use(express.json());

// Redis client
const redisClient = createClient({
  url: REDIS_URL,
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));
redisClient.on('connect', () => console.log('✓ Connected to Redis'));

// Connect to Redis
await redisClient.connect();

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await redisClient.ping();
    res.json({ status: 'ok', redis: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', redis: 'disconnected', error: String(error) });
  }
});

// Get all keys with pattern matching
app.get('/api/keys', async (req, res) => {
  try {
    const pattern = (req.query.pattern as string) || '*';
    const cursor = parseInt(req.query.cursor as string) || 0;
    const count = parseInt(req.query.count as string) || 100;

    const result = await redisClient.scan(cursor, {
      MATCH: pattern,
      COUNT: count,
    });

    // Get types for all keys
    const keysWithTypes = await Promise.all(
      result.keys.map(async (key) => ({
        key,
        type: await redisClient.type(key),
        ttl: await redisClient.ttl(key),
      }))
    );

    res.json({
      cursor: result.cursor,
      keys: keysWithTypes,
      hasMore: result.cursor !== 0,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Get key count
app.get('/api/stats', async (req, res) => {
  try {
    const info = await redisClient.info('keyspace');
    const dbInfo = info.match(/db0:keys=(\d+),expires=(\d+)/);

    const keyCount = dbInfo ? parseInt(dbInfo[1]) : 0;
    const expiresCount = dbInfo ? parseInt(dbInfo[2]) : 0;

    const memory = await redisClient.info('memory');
    const memoryMatch = memory.match(/used_memory_human:(.+)/);
    const usedMemory = memoryMatch ? memoryMatch[1] : 'N/A';

    res.json({
      keyCount,
      expiresCount,
      usedMemory,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Get value for a specific key
app.get('/api/key/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const type = await redisClient.type(key);
    const ttl = await redisClient.ttl(key);

    let value: any;

    switch (type) {
      case 'string':
        value = await redisClient.get(key);
        break;
      case 'list':
        value = await redisClient.lRange(key, 0, -1);
        break;
      case 'set':
        value = await redisClient.sMembers(key);
        break;
      case 'zset':
        value = await redisClient.zRangeWithScores(key, 0, -1);
        break;
      case 'hash':
        value = await redisClient.hGetAll(key);
        break;
      default:
        value = null;
    }

    res.json({
      key,
      type,
      ttl,
      value,
      size: JSON.stringify(value).length,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Update a key's value
app.put('/api/key/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value, ttl } = req.body;
    const type = await redisClient.type(key);

    switch (type) {
      case 'string':
        await redisClient.set(key, value);
        break;
      case 'hash':
        await redisClient.del(key);
        await redisClient.hSet(key, value);
        break;
      default:
        return res.status(400).json({ error: `Cannot update type: ${type}` });
    }

    if (ttl && ttl > 0) {
      await redisClient.expire(key, ttl);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Delete a key
app.delete('/api/key/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const result = await redisClient.del(key);
    res.json({ success: result > 0, deleted: result });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Delete multiple keys
app.post('/api/keys/delete', async (req, res) => {
  try {
    const { keys } = req.body;
    if (!Array.isArray(keys) || keys.length === 0) {
      return res.status(400).json({ error: 'Keys array is required' });
    }

    const result = await redisClient.del(keys);
    res.json({ success: true, deleted: result });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Set a new key
app.post('/api/key', async (req, res) => {
  try {
    const { key, value, type, ttl } = req.body;

    switch (type) {
      case 'string':
        if (ttl && ttl > 0) {
          await redisClient.setEx(key, ttl, value);
        } else {
          await redisClient.set(key, value);
        }
        break;
      case 'hash':
        await redisClient.hSet(key, value);
        if (ttl && ttl > 0) {
          await redisClient.expire(key, ttl);
        }
        break;
      default:
        return res.status(400).json({ error: `Type not supported: ${type}` });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Flush database (use with caution!)
app.post('/api/flush', async (req, res) => {
  try {
    await redisClient.flushDb();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Redis Viewer API running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down...');
  await redisClient.quit();
  process.exit(0);
});
