# Redis Viewer - Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                       Redis Viewer                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────┐          ┌──────────────────┐       │
│  │                  │          │                  │       │
│  │   Frontend       │          │    Backend       │       │
│  │   (React)        │◄────────►│   (Express)      │       │
│  │                  │   HTTP   │                  │       │
│  │  Port: 3000      │          │  Port: 3001      │       │
│  │                  │          │                  │       │
│  └──────────────────┘          └─────────┬────────┘       │
│                                           │                │
│                                           │                │
│                                           ▼                │
│                                  ┌────────────────┐        │
│                                  │                │        │
│                                  │  Redis Server  │        │
│                                  │  Port: 6379    │        │
│                                  │                │        │
│                                  └────────────────┘        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### Frontend (React + Vite)

**Location**: `client/`

**Technology Stack**:
- React 18 (UI framework)
- TypeScript (type safety)
- Vite (build tool)
- TailwindCSS + DaisyUI (styling)
- Axios (HTTP client)
- Lucide React (icons)

**Key Components**:
```
App.tsx
├── Header (Stats + Refresh)
├── KeysList (Left Panel)
│   ├── Search Bar
│   ├── Add Key Button
│   └── Key Items
│       ├── Key Name
│       ├── Type Badge
│       ├── TTL Badge
│       └── Delete Button
└── KeyDetail (Right Panel)
    ├── Key Header
    ├── Stats (Type, TTL, Size)
    └── Value Viewer
```

**State Management**:
```typescript
- keys: RedisKey[]           // List of all keys
- selectedKey: KeyDetail     // Currently selected key
- searchPattern: string      // Search filter
- stats: Stats               // DB statistics
- loading: boolean           // Loading state
- error: string | null       // Error messages
- connected: boolean         // Redis connection status
```

### Backend (Express API)

**Location**: `server/`

**Technology Stack**:
- Node.js + Express (web framework)
- TypeScript (type safety)
- Redis client v4 (database connection)
- CORS (cross-origin requests)
- dotenv (environment configuration)

**API Routes**:
```
GET    /api/health              → Check Redis connection
GET    /api/stats               → Get database statistics
GET    /api/keys                → List keys with pattern
GET    /api/key/:key            → Get key details
POST   /api/key                 → Create new key
PUT    /api/key/:key            → Update key value
DELETE /api/key/:key            → Delete key
POST   /api/keys/delete         → Delete multiple keys
POST   /api/flush               → Flush database (⚠️ dangerous)
```

## Data Flow

### 1. Loading Keys

```
User Action: Opens application / Searches
     │
     ▼
Frontend: axios.get('/api/keys', { params: { pattern } })
     │
     ▼
Backend: app.get('/api/keys', async (req, res) => {...})
     │
     ├─► redisClient.scan(cursor, { MATCH, COUNT })
     │
     ├─► For each key: redisClient.type(key)
     │
     └─► For each key: redisClient.ttl(key)
     │
     ▼
Response: { cursor, keys: [{ key, type, ttl }], hasMore }
     │
     ▼
Frontend: setKeys(response.data.keys)
     │
     ▼
UI: Renders key list
```

### 2. Viewing Key Details

```
User Action: Clicks on a key
     │
     ▼
Frontend: axios.get(`/api/key/${key}`)
     │
     ▼
Backend: app.get('/api/key/:key', async (req, res) => {...})
     │
     ├─► redisClient.type(key)
     │
     ├─► redisClient.ttl(key)
     │
     └─► Switch on type:
          ├─ string: redisClient.get(key)
          ├─ list: redisClient.lRange(key, 0, -1)
          ├─ set: redisClient.sMembers(key)
          ├─ zset: redisClient.zRangeWithScores(key, 0, -1)
          └─ hash: redisClient.hGetAll(key)
     │
     ▼
Response: { key, type, ttl, value, size }
     │
     ▼
Frontend: setSelectedKey(response.data)
     │
     ▼
UI: Displays key details
```

### 3. Adding a New Key

```
User Action: Fills form and clicks "Add Key"
     │
     ▼
Frontend: axios.post('/api/key', { key, value, type, ttl })
     │
     ▼
Backend: app.post('/api/key', async (req, res) => {...})
     │
     └─► Switch on type:
          ├─ string + ttl: redisClient.setEx(key, ttl, value)
          ├─ string: redisClient.set(key, value)
          └─ hash: redisClient.hSet(key, value)
                    + redisClient.expire(key, ttl)
     │
     ▼
Response: { success: true }
     │
     ▼
Frontend: loadKeys() + loadStats()
     │
     ▼
UI: Refreshes key list and stats
```

## Redis Operations

### Supported Data Types

| Type | Get | Set | Update | Delete |
|------|-----|-----|--------|--------|
| String | `GET` | `SET` / `SETEX` | `SET` | `DEL` |
| Hash | `HGETALL` | `HSET` | `HSET` | `DEL` |
| List | `LRANGE` | - | - | `DEL` |
| Set | `SMEMBERS` | - | - | `DEL` |
| ZSet | `ZRANGE` | - | - | `DEL` |

### Key Commands Used

```redis
# Connection
PING              → Test connection

# Keys
SCAN cursor MATCH pattern COUNT count  → Iterate keys
TYPE key          → Get key type
TTL key           → Get time to live
DEL key [key ...] → Delete keys

# Strings
GET key           → Get string value
SET key value     → Set string value
SETEX key ttl value → Set with expiration

# Hashes
HGETALL key       → Get all hash fields
HSET key field value [field value ...] → Set hash fields

# Lists
LRANGE key start stop → Get list range

# Sets
SMEMBERS key      → Get all set members

# Sorted Sets
ZRANGE key start stop → Get sorted set range

# Info
INFO keyspace     → Get database statistics
INFO memory       → Get memory usage

# Management
FLUSHDB           → Delete all keys (dangerous!)
EXPIRE key seconds → Set key expiration
```

## Security Considerations

### Current Implementation

⚠️ **Development Only** - Not production ready

**What's Missing**:
- ❌ No authentication
- ❌ No authorization
- ❌ No rate limiting
- ❌ No input sanitization
- ❌ No HTTPS/TLS
- ❌ No audit logging
- ❌ CORS allows all origins

### Production Recommendations

```typescript
// 1. Add authentication middleware
app.use('/api', authenticateUser);

// 2. Restrict CORS
app.use(cors({
  origin: 'https://your-domain.com',
  credentials: true
}));

// 3. Add rate limiting
import rateLimit from 'express-rate-limit';
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api', limiter);

// 4. Use read-only Redis user
const redisClient = createClient({
  url: REDIS_URL,
  username: 'viewer',  // read-only user
  password: process.env.REDIS_PASSWORD,
});

// 5. Disable dangerous operations
// Remove /api/flush endpoint
// Remove DELETE operations in production

// 6. Add audit logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, {
    user: req.user?.id,
    timestamp: new Date()
  });
  next();
});
```

## Performance Considerations

### Current Implementation

**Key Scanning**:
- Uses `SCAN` instead of `KEYS` (non-blocking)
- Pagination with cursor
- Batch size: 100 keys per request

**Optimization Opportunities**:
```typescript
// 1. Add caching for stats
const statsCache = new NodeCache({ stdTTL: 10 });

// 2. Use Redis pipelining for bulk operations
const pipeline = redisClient.multi();
keys.forEach(key => pipeline.type(key));
const results = await pipeline.exec();

// 3. Add debouncing on frontend search
const debouncedSearch = debounce(loadKeys, 300);

// 4. Implement virtual scrolling for large key lists
// Use react-window or react-virtualized
```

## Error Handling

### Backend

```typescript
try {
  // Redis operation
} catch (error) {
  res.status(500).json({
    error: String(error)
  });
}
```

### Frontend

```typescript
try {
  // API call
} catch (err: any) {
  setError(
    err.response?.data?.error ||
    'Operation failed'
  );
}
```

## Deployment

### Development

```bash
npm run dev
```

Runs:
- Frontend: Vite dev server with HMR
- Backend: tsx watch (hot reload)

### Production

```bash
npm run build
npm start
```

Builds:
- Frontend: Optimized bundle to `client/dist/`
- Backend: Compiled TypeScript to `server/dist/`

Serves:
- Backend: Node.js server
- Frontend: Static files (use nginx or similar)

---

## Future Enhancements

### Phase 1 (Core Features)
- ✅ View keys
- ✅ Search/filter
- ✅ Add/delete keys
- ✅ View values
- ✅ Database stats

### Phase 2 (Enhanced Features)
- [ ] Edit values inline
- [ ] Batch operations
- [ ] Export/import keys
- [ ] TTL management

### Phase 3 (Advanced Features)
- [ ] Multiple connections
- [ ] Command execution
- [ ] PubSub monitoring
- [ ] Slow log viewer
- [ ] Memory analyzer

### Phase 4 (Production Ready)
- [ ] Authentication
- [ ] Authorization (roles)
- [ ] Audit logging
- [ ] Rate limiting
- [ ] HTTPS support

---

**Version**: 1.0.0
**Last Updated**: October 6, 2025
