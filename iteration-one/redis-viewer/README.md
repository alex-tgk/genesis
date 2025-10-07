# Redis Viewer

A simple, beautiful GUI application for viewing and managing your Redis database.

![Redis Viewer](https://img.shields.io/badge/Redis-Viewer-red)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

✨ **Modern UI** - Clean, responsive interface built with React and DaisyUI
🔍 **Search & Filter** - Find keys quickly with pattern matching (e.g., `user:*`)
📊 **Real-time Stats** - View key count and memory usage at a glance
🗂️ **Data Type Support** - View and edit String, Hash, List, Set, and ZSet values
⏰ **TTL Management** - See expiration times in human-readable format
➕ **Add Keys** - Create new keys with optional TTL
🗑️ **Delete Keys** - Remove single keys or multiple keys at once
💾 **Value Viewer** - Syntax-highlighted JSON and formatted values
🔄 **Auto-refresh** - Keep data up-to-date with manual refresh

## Screenshots

### Main Interface
- **Left Panel**: Browse and search Redis keys
- **Right Panel**: View detailed key information and values
- **Top Bar**: Connection status and database statistics

### Supported Data Types
- ✅ String
- ✅ Hash (JSON objects)
- ✅ List
- ✅ Set
- ✅ Sorted Set (ZSet)

## Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **pnpm**
- **Redis** server running (locally or remote)

## Quick Start

### Option 1: Using the startup script (Recommended)

**macOS/Linux:**
```bash
./start.sh
```

**Windows:**
```batch
start.bat
```

The startup script will:
1. Check for Node.js installation
2. Install all dependencies automatically
3. Create `.env` file from template
4. Start both backend and frontend servers

### Option 2: Manual setup

1. **Install dependencies:**
```bash
npm run install:all
```

2. **Configure Redis connection:**
```bash
cd server
cp .env.example .env
# Edit .env with your Redis connection details
```

3. **Start the application:**
```bash
cd ..
npm run dev
```

## Configuration

Edit `server/.env` to configure your Redis connection:

```env
# Server Configuration
PORT=3001

# Redis Configuration
REDIS_URL=redis://localhost:6379

# For password-protected Redis:
# REDIS_URL=redis://:password@localhost:6379

# For remote Redis:
# REDIS_URL=redis://username:password@host:port
```

## Usage

### Accessing the Application

Once started, open your browser to:
- **Web UI**: http://localhost:3000
- **API Server**: http://localhost:3001

### Browsing Keys

1. Use the search box to filter keys by pattern
   - `*` - All keys
   - `user:*` - All keys starting with "user:"
   - `*:session` - All keys ending with ":session"
   - `user:123:*` - All keys matching the pattern

2. Click on a key to view its details
3. Use the refresh button to reload data

### Adding a New Key

1. Click the **+** button in the keys panel
2. Enter key name, select type, and provide value
3. Optionally set TTL (in seconds)
4. Click **Add Key**

### Deleting Keys

- **Single key**: Click the trash icon next to a key
- **Selected key**: Click the Delete button in the detail panel

### Understanding TTL

- **No expiration**: Key will persist forever
- **Expired**: Key has expired and will be removed
- **Time remaining**: Displayed as `Xd Xh` or `Xh Xm` or `Xm Xs`

## API Endpoints

The backend provides a REST API for Redis operations:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check Redis connection |
| GET | `/api/stats` | Get database statistics |
| GET | `/api/keys` | List keys with pattern |
| GET | `/api/key/:key` | Get key details and value |
| POST | `/api/key` | Create a new key |
| PUT | `/api/key/:key` | Update key value |
| DELETE | `/api/key/:key` | Delete a key |
| POST | `/api/keys/delete` | Delete multiple keys |
| POST | `/api/flush` | Flush entire database ⚠️ |

## Development

### Project Structure

```
redis-viewer/
├── client/              # React frontend
│   ├── src/
│   │   ├── App.tsx     # Main application component
│   │   ├── main.tsx    # Entry point
│   │   └── index.css   # Global styles
│   ├── package.json
│   └── vite.config.ts
├── server/              # Express backend
│   ├── src/
│   │   └── index.ts    # API server
│   ├── package.json
│   └── tsconfig.json
├── package.json         # Root package
├── start.sh            # Unix startup script
├── start.bat           # Windows startup script
└── README.md
```

### Available Scripts

**Root:**
- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both frontend and backend for production
- `npm run start` - Start production server
- `npm run install:all` - Install all dependencies

**Server:**
- `npm run dev` - Start API server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server

**Client:**
- `npm run dev` - Start Vite development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Technology Stack

**Frontend:**
- React 18
- TypeScript
- Vite
- TailwindCSS
- DaisyUI
- Axios
- Lucide Icons

**Backend:**
- Node.js
- Express
- TypeScript
- Redis client
- CORS

## Security Considerations

⚠️ **Important**: This application is designed for **local development and testing only**.

For production use:
- Add authentication and authorization
- Use HTTPS/TLS for connections
- Implement rate limiting
- Add input validation and sanitization
- Restrict CORS to specific origins
- Use read-only Redis user for viewing
- Never expose to public internet without proper security

## Troubleshooting

### Cannot Connect to Redis

**Error**: "Cannot connect to Redis server"

**Solutions:**
1. Make sure Redis is running: `redis-server`
2. Check Redis URL in `server/.env`
3. For local Redis, use: `redis://localhost:6379`
4. Check firewall settings
5. Verify Redis is accepting connections: `redis-cli ping`

### Port Already in Use

**Error**: "Port 3000 (or 3001) is already in use"

**Solutions:**
1. Stop other applications using these ports
2. Change ports in:
   - `server/.env` for API port
   - `client/vite.config.ts` for frontend port

### Dependencies Installation Failed

**Solutions:**
1. Clear npm cache: `npm cache clean --force`
2. Delete `node_modules` folders
3. Run `npm run install:all` again
4. Check Node.js version: `node --version` (should be v18+)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this project for any purpose.

## Support

For issues and questions:
- Open an issue on GitHub
- Check existing issues for solutions

## Roadmap

Future enhancements:
- [ ] Edit key values inline
- [ ] Export/Import keys
- [ ] Multiple Redis connections
- [ ] Command execution interface
- [ ] PubSub monitoring
- [ ] Slow log viewer
- [ ] Key expiration management
- [ ] Batch operations
- [ ] Dark/Light theme toggle
- [ ] Keyboard shortcuts

## Acknowledgments

- Built with ❤️ using React and Express
- Icons by Lucide
- UI components by DaisyUI

---

**Note**: This tool provides direct access to your Redis database. Use with caution in production environments.
