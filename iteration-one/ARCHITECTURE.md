# ARCHITECTURE.md

## System Architecture

### 1. High-Level Architecture

The Genesis Interface follows a client-server architecture with real-time communication:

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           React SPA (TypeScript)                     │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐            │   │
│  │  │  Pages   │ │Components│ │  Store   │            │   │
│  │  │          │ │          │ │  (Zustand│            │   │
│  │  │ Home     │ │ Agent    │ │  or      │            │   │
│  │  │ Projects │ │ Status   │ │  Context)│            │   │
│  │  │ Detail   │ │ Chat     │ │          │            │   │
│  │  └──────────┘ └──────────┘ └──────────┘            │   │
│  │                                                       │   │
│  │  Styled with Tailwind CSS + DaisyUI                 │   │
│  └──────────────────────────────────────────────────────┘   │
│           │                          ▲                       │
│           │ HTTP/REST                │ WebSocket             │
│           ▼                          │                       │
└───────────────────────────────────────────────────────────┘
            │                          │
            │                          │
┌───────────┼──────────────────────────┼─────────────────────┐
│           │     Server Layer         │                      │
│           ▼                          │                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │           Express.js (TypeScript)                   │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐           │   │
│  │  │   REST   │ │ WebSocket│ │  Genesis │           │   │
│  │  │   API    │ │  Server  │ │  Engine  │           │   │
│  │  │          │ │(Socket.io)│ │          │           │   │
│  │  │ Projects │ │          │ │ Agent    │           │   │
│  │  │ Messages │ │ Events:  │ │ Manager  │           │   │
│  │  │ Files    │ │- Phase   │ │ SPARC    │           │   │
│  │  │          │ │- Agent   │ │ Workflow │           │   │
│  │  │          │ │- File    │ │          │           │   │
│  │  └──────────┘ └──────────┘ └──────────┘           │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │                                 │
│                           ▼                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          Data Layer (LevelDB)                        │  │
│  │  ┌────────────┐  ┌──────────────┐  ┌─────────────┐ │  │
│  │  │  Projects  │  │ Chat History │  │Project Files│ │  │
│  │  │            │  │              │  │             │ │  │
│  │  │ Metadata   │  │  Messages    │  │ Generated   │ │  │
│  │  │ State      │  │  Timestamps  │  │ Code        │ │  │
│  │  └────────────┘  └──────────────┘  └─────────────┘ │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  cache-db/ (existing LevelDB instance)                     │
└─────────────────────────────────────────────────────────────┘
```

### 2. Technology Stack

#### Frontend
- **Framework:** React 18 with TypeScript
- **Styling:** Tailwind CSS
- **Component Library:** DaisyUI
  - **Reasoning:** DaisyUI provides clean, professional components that align with Genesis UI/UX principles (minimal border radius, high contrast, clean borders). It's built on Tailwind CSS, ensuring consistency and easy customization.
- **State Management:** Zustand (lightweight, modern, TypeScript-friendly)
- **Routing:** React Router v6
- **HTTP Client:** Axios
- **WebSocket Client:** Socket.io-client
- **Code Highlighting:** Prism.js or react-syntax-highlighter
- **Testing:** Jest + React Testing Library

#### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js with TypeScript
- **WebSocket:** Socket.io
- **Database:** LevelDB (via level package)
- **File Operations:** fs-extra
- **Archive Creation:** archiver
- **Testing:** Jest + Supertest

#### Development Tools
- **Package Manager:** pnpm
- **TypeScript:** Strict mode enabled
- **Linter:** ESLint with Airbnb config + TypeScript rules
- **Formatter:** Prettier
- **E2E Testing:** Cypress
- **Build Tool:** Vite (for frontend)

### 3. Project Structure

```
iteration-one/
├── cache-db/                    # Existing LevelDB database
├── client/                      # Frontend React application
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── AgentStatusPanel.tsx
│   │   │   ├── ChatInterface.tsx
│   │   │   ├── FileExplorer.tsx
│   │   │   ├── ProjectHeader.tsx
│   │   │   ├── SPARCProgressBar.tsx
│   │   │   └── ActivityFeed.tsx
│   │   ├── pages/              # Page-level components
│   │   │   ├── HomePage.tsx
│   │   │   ├── ProjectListPage.tsx
│   │   │   └── ProjectDetailPage.tsx
│   │   ├── store/              # State management
│   │   │   └── projectStore.ts
│   │   ├── services/           # API and WebSocket services
│   │   │   ├── api.ts
│   │   │   └── websocket.ts
│   │   ├── types/              # TypeScript type definitions
│   │   │   └── index.ts
│   │   ├── hooks/              # Custom React hooks
│   │   │   └── useWebSocket.ts
│   │   ├── utils/              # Utility functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── package.json
├── server/                     # Backend Node.js application
│   ├── src/
│   │   ├── routes/            # API route handlers
│   │   │   ├── projects.ts
│   │   │   └── index.ts
│   │   ├── services/          # Business logic
│   │   │   ├── database.ts
│   │   │   ├── genesisEngine.ts
│   │   │   ├── agentManager.ts
│   │   │   └── sparcWorkflow.ts
│   │   ├── agents/            # AI agent implementations
│   │   │   ├── Agent.ts
│   │   │   ├── ProjectManagerAgent.ts
│   │   │   ├── ArchitectAgent.ts
│   │   │   ├── BackendAgent.ts
│   │   │   ├── FrontendAgent.ts
│   │   │   ├── QAAgent.ts
│   │   │   └── DevOpsAgent.ts
│   │   ├── websocket/         # WebSocket handlers
│   │   │   └── socketHandlers.ts
│   │   ├── types/             # TypeScript types
│   │   │   └── index.ts
│   │   ├── utils/             # Utility functions
│   │   │   ├── fileUtils.ts
│   │   │   └── zipUtils.ts
│   │   ├── config/            # Configuration
│   │   │   └── index.ts
│   │   └── server.ts          # Main server entry point
│   ├── tsconfig.json
│   └── package.json
├── shared/                     # Shared types between client/server
│   └── types.ts
├── tests/                      # Integration and E2E tests
│   ├── integration/
│   └── e2e/
│       └── cypress/
├── .env.example               # Environment variables template
├── pnpm-workspace.yaml        # pnpm workspace config
├── package.json               # Root package.json
├── tsconfig.base.json         # Base TypeScript config
├── run.sh                     # Startup script (Unix)
├── run.bat                    # Startup script (Windows)
├── SPECIFICATION.md
├── PSEUDOCODE.md
├── ARCHITECTURE.md
├── CLAUDE.md
└── README.md
```

### 4. Data Models

#### TypeScript Interfaces

```typescript
// shared/types.ts

export type ProjectStatus = 'initializing' | 'in_progress' | 'completed' | 'failed';
export type SPARCPhase = 'specification' | 'pseudocode' | 'architecture' | 'refinement' | 'completion';
export type AgentRole = 'ProjectManager' | 'Architect' | 'Backend' | 'Frontend' | 'QA' | 'DevOps';
export type AgentStatus = 'idle' | 'working' | 'blocked' | 'completed';
export type MessageRole = 'user' | 'genesis' | 'agent';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: number;
  updatedAt: number;
  currentPhase: SPARCPhase;
  agents: Agent[];
  files: ProjectFile[];
  chatHistory: Message[];
  analysis?: ProjectAnalysis;
}

export interface ProjectAnalysis {
  spirit: string;
  goal: string;
  valueProposition: string;
  technicalPreferences: string[];
  deploymentTarget: string;
}

export interface Agent {
  id: string;
  role: AgentRole;
  status: AgentStatus;
  currentTask: string | null;
  completedTasks: string[];
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  agentRole?: AgentRole;
}

export interface ProjectFile {
  path: string;
  content: string;
  type: string;
  updatedAt: number;
}

// WebSocket event types
export interface WSEvent {
  type: 'project:created' | 'phase:start' | 'phase:complete' |
        'agent:update' | 'file:update' | 'test:results' |
        'message:new' | 'project:complete' | 'project:error';
  projectId: string;
  data: any;
}
```

### 5. API Specification

#### REST Endpoints

```typescript
// POST /api/projects
Request: {
  prompt: string;
}
Response: {
  success: boolean;
  project: Project;
}

// GET /api/projects
Response: {
  projects: Project[];
}

// GET /api/projects/:id
Response: {
  project: Project;
}

// DELETE /api/projects/:id
Response: {
  success: boolean;
}

// POST /api/projects/:id/messages
Request: {
  message: string;
}
Response: {
  success: boolean;
  response: Message;
}

// GET /api/projects/:id/files
Response: {
  files: ProjectFile[];
}

// GET /api/projects/:id/files/:path
Response: {
  file: ProjectFile;
}

// GET /api/projects/:id/download
Response: (Binary zip file)
```

#### WebSocket Events

```typescript
// Client -> Server
'subscribe:project' { projectId: string }
'unsubscribe:project' { projectId: string }

// Server -> Client
'connected' { clientId: string }
'project:created' { project: Project }
'phase:start' { projectId: string, phase: SPARCPhase }
'phase:complete' { projectId: string, phase: SPARCPhase }
'agent:update' { projectId: string, agent: Agent }
'file:update' { projectId: string, file: ProjectFile }
'test:results' { projectId: string, passed: number, failed: number, details: any }
'message:new' { projectId: string, message: Message }
'project:complete' { projectId: string }
'project:error' { projectId: string, error: string }
```

### 6. Core Services

#### Database Service (server/src/services/database.ts)
- Manages LevelDB operations
- CRUD operations for projects
- Indexing and querying
- Data serialization/deserialization

#### Genesis Engine (server/src/services/genesisEngine.ts)
- Analyzes user prompts
- Coordinates SPARC workflow
- Manages agent lifecycle
- Handles user messages and clarifications

#### Agent Manager (server/src/services/agentManager.ts)
- Creates and initializes agents
- Distributes tasks to agents
- Monitors agent status
- Handles agent communication

#### SPARC Workflow (server/src/services/sparcWorkflow.ts)
- Orchestrates the 5 SPARC phases
- Emits progress events
- Manages phase transitions
- Handles errors and recovery

### 7. Component Architecture

#### React Components

**Layout Components:**
- `App.tsx` - Root component with routing
- `Layout.tsx` - Common layout with navigation

**Page Components:**
- `HomePage` - Landing page with prompt input
- `ProjectListPage` - List of all user projects
- `ProjectDetailPage` - Main project workspace

**Feature Components:**
- `SPARCProgressBar` - Visual progress through SPARC phases
- `AgentStatusPanel` - Real-time agent status display
- `ActivityFeed` - Stream of development activities
- `FileExplorer` - Tree view of generated files with syntax highlighting
- `ChatInterface` - Conversation with Genesis
- `ProjectHeader` - Project title and actions

**UI Components:**
- `Button`, `Card`, `Badge`, `Modal`, `Input`, etc. (from DaisyUI)

### 8. State Management

Using Zustand for global state:

```typescript
interface ProjectStore {
  // State
  currentProject: Project | null;
  projects: Project[];
  isConnected: boolean;

  // Actions
  setCurrentProject: (project: Project) => void;
  updateProject: (updates: Partial<Project>) => void;
  updateAgent: (agentId: string, updates: Partial<Agent>) => void;
  addMessage: (message: Message) => void;
  addFile: (file: ProjectFile) => void;
  setProjects: (projects: Project[]) => void;
}
```

### 9. Security Considerations

- API keys stored in `.env` file (not committed to git)
- WebSocket authentication using session tokens
- Input validation on all API endpoints
- Rate limiting on project creation
- File path validation to prevent directory traversal
- Content Security Policy headers

### 10. Performance Optimizations

- Code splitting for React routes
- Lazy loading of large components
- Virtual scrolling for file lists and activity feeds
- WebSocket message batching
- LevelDB batch operations
- Caching of frequently accessed data
- Debouncing of user input
- Memoization of expensive computations

### 11. Error Handling Strategy

- Global error boundaries in React
- Try-catch blocks around all async operations
- WebSocket reconnection logic with exponential backoff
- User-friendly error messages
- Detailed error logging on server
- Graceful degradation when WebSocket fails
- Project state recovery after crashes

### 12. Testing Strategy

**Unit Tests:**
- All utility functions
- Agent logic
- Database operations
- API route handlers
- React component logic

**Integration Tests:**
- API endpoint workflows
- WebSocket event flows
- Database integration
- Agent coordination

**E2E Tests (Cypress):**
- Create new project flow
- View project progress
- Chat with Genesis
- Download project files
- Navigate between projects

### 13. Deployment Architecture

**Development:**
- Client: Vite dev server (port 5173)
- Server: ts-node with nodemon (port 3001)
- WebSocket: Same port as server

**Production:**
- Client: Static files served by Express
- Server: Compiled TypeScript running on Node.js
- Single port (3000) for both HTTP and WebSocket
- Process manager (PM2) for reliability

### 14. Scaling Considerations

For future iterations:
- Replace LevelDB with PostgreSQL for multi-user support
- Add Redis for session management and caching
- Implement job queue (Bull/BullMQ) for long-running tasks
- Container orchestration (Kubernetes) for horizontal scaling
- CDN for static assets
- Load balancer for multiple server instances

### 15. UI/UX Design System

**Color Palette (Light Pastel):**
- Primary: `#6366F1` (Indigo)
- Secondary: `#8B5CF6` (Purple)
- Success: `#10B981` (Emerald)
- Warning: `#F59E0B` (Amber)
- Error: `#EF4444` (Red)
- Background: `#F9FAFB` (Gray 50)
- Surface: `#FFFFFF` (White)
- Text Primary: `#111827` (Gray 900)
- Text Secondary: `#6B7280` (Gray 500)

**Design Tokens:**
- Border radius: `2px` (minimal)
- Border width: `1px`
- Shadow: `0 1px 3px rgba(0,0,0,0.12)`
- Font family: `Inter, system-ui, sans-serif`
- Spacing scale: 4px base unit

**Component Styling:**
- Sharp corners on cards and modals
- High contrast borders
- Subtle shadows for depth
- Clear visual hierarchy
- Ample whitespace
