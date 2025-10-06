import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { config } from './config';
import { database } from './services/database';
import { setupSocketHandlers } from './websocket/socketHandlers';
import routes from './routes';
import { SPARCMCPServer } from './mcp';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api', routes);

// Serve static files in production
if (config.nodeEnv === 'production') {
  const clientBuildPath = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientBuildPath));

  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Setup WebSocket handlers
setupSocketHandlers(io);

// Initialize MCP Server (global instance)
let mcpServer: SPARCMCPServer | null = null;

export function getMCPServer(): SPARCMCPServer {
  if (!mcpServer) {
    throw new Error('MCP Server not initialized');
  }
  return mcpServer;
}

// Initialize database and start server
async function start() {
  try {
    await database.initialize();

    // Initialize MCP Server
    if (config.anthropicApiKey) {
      console.log('🔧 Initializing SPARC MCP Server...');
      mcpServer = new SPARCMCPServer();
      // Note: MCP server runs on stdio, separate from HTTP server
      // It will be used programmatically by the orchestrator
      console.log('✅ SPARC MCP Server initialized');
    } else {
      console.warn('⚠️  No Anthropic API key found - MCP server disabled');
    }

    httpServer.listen(config.port, () => {
      console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   Genesis AI Software Architect - Interface          ║
║                                                       ║
║   Server running on http://localhost:${config.port}          ║
║   Environment: ${config.nodeEnv}                           ║
║   MCP Server: ${mcpServer ? 'Enabled' : 'Disabled'}                           ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await database.close();
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await database.close();
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

start();
