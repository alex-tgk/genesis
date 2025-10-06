# Genesis AI Software Architect - Interface

A web-based interface for the Genesis AI Software Architect system. This application allows users to describe their software ideas in natural language and watch as Genesis orchestrates a team of specialized AI agents to build complete, production-ready applications following the SPARC methodology.

## 🌟 Features

- **Natural Language Project Creation**: Describe your application idea, and Genesis analyzes and builds it
- **SPARC Methodology Visualization**: Track progress through the 5 phases:
  - **S**pecification: Requirements and planning
  - **P**seudocode: High-level design
  - **A**rchitecture: System design and data models
  - **R**efinement: Parallel development with TDD
  - **C**ompletion: Final testing and documentation
- **AI Agent Team**: Watch specialized agents work in parallel:
  - 👔 Project Manager - Planning and coordination
  - 🏗️ Architect - System design
  - ⚙️ Backend - API and services
  - 🎨 Frontend - UI/UX
  - ✅ QA - Testing
  - 🚀 DevOps - Deployment
- **Real-time Updates**: WebSocket-based live updates of all development activities
- **File Explorer**: Browse and view generated code with syntax highlighting
- **Interactive Chat**: Ask questions and provide feedback to Genesis
- **Project Management**: Create, view, and manage multiple projects

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- React 18 with TypeScript
- Vite for fast builds
- Tailwind CSS + DaisyUI for styling
- Zustand for state management
- Socket.io for WebSocket communication
- React Router for navigation

**Backend:**
- Node.js with Express
- TypeScript
- Socket.io for real-time events
- LevelDB for data persistence
- RESTful API architecture

**Development:**
- pnpm for package management
- Jest for unit testing
- Cypress for E2E testing
- ESLint for code quality

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (will be auto-installed if missing)
- **Anthropic API Key** (required for generating real code) - Get one at https://console.anthropic.com/

### Option 1: Quick Start (Recommended)

**On macOS/Linux:**
```bash
# Development mode (recommended)
./dev.sh

# Or using pnpm (builds first)
./run.sh
```

**On Windows:**
```cmd
run.bat
```

### Option 2: Manual Setup

```bash
# Install pnpm globally (if not installed)
npm install -g pnpm

# Install dependencies
pnpm install

# Create environment file
cp .env.example .env

# Start backend (in one terminal)
cd server && pnpm dev

# Start frontend (in another terminal)
cd client && pnpm dev
```

### Access the Application

- **Backend API**: http://localhost:3000
- **Frontend**: http://localhost:5173 (or the port shown by Vite)

**Note**: Vite may use a different port (5174, 5175, etc.) if 5173 is in use. Check the terminal output for the actual URL.

## 🤖 AI Configuration (IMPORTANT)

To generate **real, runnable code**, you need to configure the Anthropic API:

1. **Get an API key** from https://console.anthropic.com/
2. **Add it to `.env`**:
   ```bash
   ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
   ```
3. **Restart the server**

Without an API key, Genesis will run in demo mode (shows workflow but doesn't generate real code).

See [AI_INTEGRATION.md](./AI_INTEGRATION.md) for detailed setup and usage instructions.

## 📖 Usage

### Creating a Real Application

1. **Navigate to the home page** (http://localhost:5175)
2. **Describe your app**, for example:
   - "A todo list app with user authentication"
   - "A markdown blog with categories and search"
   - "A dashboard with data visualization"
3. **Click "Create Project"**
4. **Watch the magic happen**:
   - Genesis analyzes your requirements
   - Claude AI generates production-ready code
   - Files stream to the interface in real-time
   - Live status updates show progress

### Monitoring Progress

The project detail page shows **live feedback**:
- **SPARC Progress Bar**: Visual progress through 5 phases
- **Agent Status Panel**: Real-time status of AI agents
- **Activity Feed**: Live messages like "📋 Analyzing requirements...", "✅ Generated 15 files"
- **File Explorer**: Browse generated code with syntax highlighting
- **Chat Interface**: Ask questions or provide feedback

### Running Your Generated Project

When Genesis completes, navigate to the generated code:

```bash
cd generated-projects/[your-project-name]
pnpm install
pnpm dev
```

Your application will start and you can access it in the browser!

## 🗂️ Project Structure

```
iteration-one/
├── client/              # React frontend application
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page-level components
│   │   ├── services/    # API and WebSocket services
│   │   ├── store/       # State management
│   │   └── hooks/       # Custom React hooks
│   └── package.json
├── server/              # Node.js backend application
│   ├── src/
│   │   ├── agents/      # AI agent implementations
│   │   ├── routes/      # API endpoints
│   │   ├── services/    # Business logic
│   │   ├── websocket/   # WebSocket handlers
│   │   └── server.ts    # Main entry point
│   └── package.json
├── shared/              # Shared TypeScript types
│   └── src/
│       └── types.ts
├── cache-db/            # LevelDB database
├── SPECIFICATION.md     # Project requirements
├── PSEUDOCODE.md        # High-level design
├── ARCHITECTURE.md      # System architecture
├── CLAUDE.md            # Claude Code guidance
└── README.md            # This file
```

## 🛠️ Development Commands

```bash
# Install dependencies
pnpm install

# Start development servers (both frontend and backend)
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run tests
pnpm test

# Type checking
pnpm type-check

# Lint code
pnpm lint

# Work with specific workspace
pnpm --filter @genesis/client dev
pnpm --filter @genesis/server dev
```

## 🧪 Testing

### Unit Tests
```bash
# Run all unit tests
pnpm test

# Run tests in watch mode
pnpm --filter @genesis/server test --watch
pnpm --filter @genesis/client test --watch
```

### E2E Tests
```bash
# Run Cypress tests (coming soon)
pnpm --filter @genesis/client cypress:open
```

## 📝 Environment Variables

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database
DB_PATH=./cache-db

# Optional: AI Service API Keys (for future integration)
# OPENAI_API_KEY=your_key_here
# ANTHROPIC_API_KEY=your_key_here
```

## 🎨 UI/UX Design Philosophy

Following the Genesis principles:

- **Minimal Border Radius**: Sharp, professional appearance (2px)
- **High Contrast**: Clear borders and separation between elements
- **Light Pastel Colors**: Easy on the eyes
- **Responsive Design**: Works on mobile, tablet, and desktop
- **Accessible**: WCAG 2.1 AA compliance
- **Real-time Feedback**: Immediate visual feedback for all actions

## 🤝 Contributing

This is a demonstration project showcasing the Genesis AI Software Architect methodology. The codebase follows production-ready standards including:

- Test-Driven Development (TDD)
- Comprehensive documentation
- Type safety with TypeScript
- Clean code architecture
- Real-time functionality

## 📄 Methodology

Genesis follows the **SPARC Methodology**:

1. **Specification**: Define requirements and constraints
2. **Pseudocode**: High-level logical design
3. **Architecture**: System design and data models
4. **Refinement**: Parallel development with TDD
5. **Completion**: Final testing and documentation

Each phase is tracked visually in the interface, and specialized AI agents work in parallel during the Refinement phase.

## 🔧 Troubleshooting

### Port Already in Use
If ports 3000 or 5173 are already in use:
```bash
# Kill process on port 3000 (macOS/Linux)
lsof -ti:3000 | xargs kill -9

# Kill process on port 5173
lsof -ti:5173 | xargs kill -9
```

### Database Locked
If you get a database locked error:
```bash
# Remove lock file
rm cache-db/LOCK
```

### Dependencies Issues
```bash
# Clear all node_modules and reinstall
rm -rf node_modules client/node_modules server/node_modules shared/node_modules
pnpm install
```

## 📜 License

MIT

## 🙏 Acknowledgments

Built following the Genesis AI Software Architect principles:
- Production-ready code
- Test-driven development
- Agent-based parallel development
- SPARC methodology
- Clean, professional UI/UX

---

**Built with Genesis** 🤖✨

For more information about the Genesis AI Software Architect system, see `CLAUDE.md`.
