# Genesis Iteration Two: IDE + Docker Integration Plan

## Vision

Transform Genesis from a code generation interface into a full-featured IDE with live containerization, iterative development, and real-time preview - similar to Google AI Studio's build mode but specialized for the SPARC methodology.

## Research Findings

### Google AI Studio Build Mode
- Native code editor with AI integration (Gemini 2.5 Pro)
- Streamlined interface with persistent action bar
- Can generate/modify web apps from text prompts
- Instant preview of generated applications
- "Get code" feature to export to projects

### @codeium/react-code-editor
- Based on Monaco Editor (VS Code's editor)
- Built-in AI autocomplete
- Full TypeScript support
- ESM imports: `import { CodeiumEditor } from '@codeium/react-code-editor'`
- Same API as Monaco React

### Dockerode
- Promise-based API for Docker management
- Stream support for container logs
- Port mapping: `{ '3000/tcp': [{ HostPort: '8000' }] }`
- Can list and manage containers programmatically
- Containers run independently from Node.js process

---

## Feature Set

### 1. File Tree + Code Editor
- Hierarchical file explorer with expand/collapse
- In-browser code editor with syntax highlighting
- File create/edit/delete operations
- Real-time file synchronization
- Multiple language support (TS, JS, TSX, CSS, JSON, MD)

### 2. Docker Containerization
- Automatic Dockerfile generation for each project
- Build Docker images after project generation
- Run containers with dynamic port allocation
- Container lifecycle management (start/stop/restart)
- Container log streaming
- Resource limits (memory, CPU)

### 3. Live Preview
- iframe showing running Docker container
- Auto-refresh on code changes
- Full-screen mode option
- Open in new tab option
- Loading states and error handling

### 4. Iterative Development (Google AI Studio style)
- Prompt input for requesting changes
- Send requests to Claude Code CLI with full project context
- Live streaming of Claude's reasoning and file changes
- Real-time code editor updates as files are modified
- Auto-rebuild Docker container after changes
- Activity feed showing what's being modified

### 5. Live Feedback System
- Stream Claude Code CLI output to UI
- Show file creation/modification events
- Display reasoning and explanations
- Progress indicators for long operations
- Error messages with actionable suggestions

---

## Architecture Design

### Frontend Layout

```
┌───────────────────────────────────────────────────────────────────────┐
│ Header: Project Name | SPARC Phase | Docker Status | Actions           │
├────────────────────┬───────────────────────────┬──────────────────────┤
│ LEFT SIDEBAR       │ CENTER: CODE EDITOR       │ RIGHT: LIVE PREVIEW  │
│ (25% width)        │ (50% width)               │ (25% width)          │
│                    │                           │                      │
│ ┌────────────────┐ │ ┌───────────────────────┐ │ ┌──────────────────┐ │
│ │ File Tree      │ │ │ @codeium/react-       │ │ │ Docker Preview   │ │
│ │ (collapsible)  │ │ │ code-editor           │ │ │                  │ │
│ │                │ │ │                       │ │ │ [Running App]    │ │
│ │ src/           │ │ │ Shows selected file   │ │ │                  │ │
│ │ ├─ App.tsx *   │ │ │ with syntax highlight │ │ │ Port: 4001       │ │
│ │ ├─ index.tsx   │ │ │                       │ │ │                  │ │
│ │ └─ styles/     │ │ │ Live save support     │ │ │ ┌──────────────┐ │ │
│ │    └─ app.css  │ │ │ AI autocomplete       │ │ │ │ Refresh      │ │ │
│ │ package.json   │ │ │                       │ │ │ │ Open Tab     │ │ │
│ │ README.md      │ │ │                       │ │ │ │ View Logs    │ │ │
│ └────────────────┘ │ └───────────────────────┘ │ └──────────────────┘ │
│                    │                           │                      │
│ ┌────────────────┐ │ Tab bar:                  │ Status:              │
│ │ Prompt Input   │ │ • Filename                │ ● Running            │
│ │                │ │ • Language                │ Build: 2m ago        │
│ │ "Add a dark    │ │ • Modified indicator      │                      │
│ │  mode toggle"  │ │                           │                      │
│ │                │ │                           │                      │
│ │ [Send] [Clear] │ │                           │                      │
│ └────────────────┘ │                           │                      │
│                    │                           │                      │
│ ┌────────────────┐ │                           │                      │
│ │ Activity Feed  │ │                           │                      │
│ │                │ │                           │                      │
│ │ 🤖 Analyzing   │ │                           │                      │
│ │    your request│ │                           │                      │
│ │                │ │                           │                      │
│ │ ✏️  Modifying  │ │                           │                      │
│ │    App.tsx     │ │                           │                      │
│ │                │ │                           │                      │
│ │ ✅ Changes     │ │                           │                      │
│ │    applied     │ │                           │                      │
│ └────────────────┘ │                           │                      │
│                    │                           │                      │
│ (Resizable panes)  │ (Resizable panes)         │ (Resizable panes)    │
└────────────────────┴───────────────────────────┴──────────────────────┘
```

### Mobile/Tablet Layout

```
┌─────────────────────────────────┐
│ Project Name | Status            │
├─────────────────────────────────┤
│ Tabs: Files | Editor | Preview  │
├─────────────────────────────────┤
│                                 │
│ [Active Tab Content]            │
│                                 │
│                                 │
└─────────────────────────────────┘
```

---

## Component Architecture

### New Frontend Components

```typescript
// components/FileTree.tsx
interface FileTreeProps {
  projectId: string;
  files: FileNode[];
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  onCreateFile: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
}

// components/CodeEditor.tsx
interface CodeEditorProps {
  file: ProjectFile | null;
  onChange: (content: string) => void;
  onSave: () => void;
  language: string;
  theme?: 'light' | 'dark';
}

// components/DockerPreview.tsx
interface DockerPreviewProps {
  projectId: string;
  containerUrl: string | null;
  status: DockerStatus;
  onRefresh: () => void;
  onOpenTab: () => void;
  onViewLogs: () => void;
}

// components/IterativePrompt.tsx
interface IterativePromptProps {
  projectId: string;
  onSubmit: (prompt: string) => void;
  isProcessing: boolean;
  activityFeed: ActivityMessage[];
}

// components/DockerControls.tsx
interface DockerControlsProps {
  projectId: string;
  status: DockerStatus;
  onStart: () => void;
  onStop: () => void;
  onRestart: () => void;
  onRebuild: () => void;
}

// components/ResizablePane.tsx
interface ResizablePaneProps {
  children: React.ReactNode;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
}
```

### Updated Types (shared/src/types.ts)

```typescript
export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  size?: number;
  modified?: number;
}

export interface DockerStatus {
  imageId?: string;
  containerId?: string;
  status: 'not_built' | 'building' | 'built' | 'starting' | 'running' | 'stopped' | 'failed';
  port?: number;
  url?: string;
  error?: string;
  lastBuilt?: number;
}

export interface Project {
  // ... existing fields
  dockerStatus?: DockerStatus;
}

export interface ActivityMessage {
  id: string;
  timestamp: number;
  type: 'info' | 'success' | 'warning' | 'error' | 'file_change';
  content: string;
  fileAffected?: string;
}

export interface IterateRequest {
  projectId: string;
  prompt: string;
  context: {
    currentFiles: string[];
    recentChanges?: string[];
  };
}
```

---

## Backend Architecture

### New API Endpoints

```typescript
// File Operations
GET    /api/project/:id/files/:path*      // Read file content
PUT    /api/project/:id/files/:path*      // Save file content
DELETE /api/project/:id/files/:path*      // Delete file
POST   /api/project/:id/files             // Create new file
GET    /api/project/:id/tree               // Get file tree structure

// Docker Operations
POST   /api/project/:id/docker/build       // Build Docker image
POST   /api/project/:id/docker/start       // Start container
POST   /api/project/:id/docker/stop        // Stop container
POST   /api/project/:id/docker/restart     // Restart container
GET    /api/project/:id/docker/status      // Get container status
GET    /api/project/:id/docker/logs        // Stream container logs (SSE)
DELETE /api/project/:id/docker             // Remove container and image

// Iterative Development
POST   /api/project/:id/iterate            // Apply iterative changes
GET    /api/project/:id/iterate/status     // Check iteration status
```

### New Services

#### 1. FileService (`server/src/services/fileService.ts`)

```typescript
export class FileService {
  constructor(private basePath: string) {}

  // Read file content
  async readFile(projectId: string, filePath: string): Promise<string>

  // Write file content
  async writeFile(projectId: string, filePath: string, content: string): Promise<void>

  // Delete file
  async deleteFile(projectId: string, filePath: string): Promise<void>

  // Create directory
  async createDirectory(projectId: string, dirPath: string): Promise<void>

  // Get file tree
  async getFileTree(projectId: string): Promise<FileNode>

  // Watch for file changes (optional)
  watchDirectory(projectId: string, callback: (event: string, path: string) => void): void
}
```

#### 2. DockerService (`server/src/services/dockerService.ts`)

```typescript
import Docker from 'dockerode';

export class DockerService {
  private docker: Docker;
  private portRange: { min: number; max: number } = { min: 4000, max: 4999 };

  constructor() {
    this.docker = new Docker();
  }

  // Generate appropriate Dockerfile based on project type
  async generateDockerfile(projectPath: string): Promise<void>

  // Build Docker image
  async buildImage(projectId: string, projectPath: string): Promise<{
    imageId: string;
    buildOutput: string;
  }>

  // Start container
  async startContainer(projectId: string, imageId: string): Promise<{
    containerId: string;
    port: number;
    url: string;
  }>

  // Stop container
  async stopContainer(containerId: string): Promise<void>

  // Restart container
  async restartContainer(containerId: string): Promise<void>

  // Get container status
  async getContainerStatus(containerId: string): Promise<{
    state: string;
    status: string;
    running: boolean;
  }>

  // Stream container logs
  async streamLogs(containerId: string): AsyncGenerator<string>

  // Remove container
  async removeContainer(containerId: string, force?: boolean): Promise<void>

  // Remove image
  async removeImage(imageId: string, force?: boolean): Promise<void>

  // Find available port
  private async findAvailablePort(): Promise<number>

  // Detect project type (React, Next.js, Express, etc.)
  private async detectProjectType(projectPath: string): Promise<string>

  // Get Dockerfile template for project type
  private getDockerfileTemplate(projectType: string): string
}
```

#### 3. IterativeBuilder (`server/src/services/iterativeBuilder.ts`)

```typescript
export class IterativeBuilder {
  private claudeClient: ClaudeCodeClient;
  private dockerService: DockerService;

  constructor(
    claudeClient: ClaudeCodeClient,
    dockerService: DockerService
  ) {
    this.claudeClient = claudeClient;
    this.dockerService = dockerService;
  }

  // Apply iterative changes
  async applyChanges(
    project: Project,
    request: IterateRequest,
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<{ success: boolean; filesModified: string[] }>

  // Create iterative prompt for Claude
  private createIterativePrompt(
    project: Project,
    request: IterateRequest
  ): string

  // Parse Claude output to extract modified files
  private parseModifiedFiles(output: string): string[]

  // Rebuild Docker container after changes
  private async rebuildAndRestart(project: Project): Promise<void>
}
```

### WebSocket Events

```typescript
// Existing events
'project:update'      // Project metadata updated
'phase:change'        // SPARC phase changed
'agent:update'        // Agent status changed
'file:update'         // File content updated
'message:new'         // New message in activity feed

// New events for iteration two
'file:create'         // New file created
'file:delete'         // File deleted
'file:rename'         // File renamed
'docker:status'       // Docker status changed
'docker:build:start'  // Docker build started
'docker:build:log'    // Docker build log line
'docker:build:complete' // Docker build completed
'docker:start'        // Container started
'docker:stop'         // Container stopped
'iterate:start'       // Iteration started
'iterate:feedback'    // Live feedback during iteration
'iterate:file:change' // File being modified during iteration
'iterate:complete'    // Iteration completed
```

---

## Dockerfile Generation Strategy

### Project Type Detection

```typescript
async detectProjectType(projectPath: string): Promise<string> {
  const packageJson = await this.readPackageJson(projectPath);

  // Check dependencies
  if (packageJson.dependencies?.['next']) return 'nextjs';
  if (packageJson.dependencies?.['react'] && packageJson.devDependencies?.['vite']) return 'vite-react';
  if (packageJson.dependencies?.['express']) return 'express';
  if (packageJson.dependencies?.['@nestjs/core']) return 'nestjs';

  // Check for build scripts
  if (packageJson.scripts?.['dev']?.includes('vite')) return 'vite-react';
  if (packageJson.scripts?.['dev']?.includes('next')) return 'nextjs';

  return 'unknown';
}
```

### Dockerfile Templates

#### Vite React App
```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

# Copy source
COPY . .

# Build
RUN pnpm build

# Production stage
FROM node:18-alpine
WORKDIR /app

# Install serve
RUN npm install -g serve

# Copy built files
COPY --from=builder /app/dist ./dist

# Expose port
EXPOSE 3000

# Start app
CMD ["serve", "-s", "dist", "-l", "3000"]
```

#### Next.js App
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM node:18-alpine
WORKDIR /app

RUN npm install -g pnpm

COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-lock.yaml* ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["pnpm", "start"]
```

#### Express API
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM node:18-alpine
WORKDIR /app

RUN npm install -g pnpm

COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

---

## Iterative Development Flow

### User Journey

1. **User reviews generated code** in file tree and editor
2. **User types prompt**: "Add a dark mode toggle to the header"
3. **Click "Apply Changes"**
4. **System shows live feedback**:
   - 🤖 "Analyzing your request..."
   - 📋 "Identifying files to modify..."
   - ✏️  "Modifying src/components/Header.tsx"
   - ✏️  "Creating src/hooks/useDarkMode.ts"
   - ✏️  "Updating src/styles/globals.css"
   - ✅ "Changes applied successfully"
5. **Code editor updates in real-time** as files are modified
6. **Docker container rebuilds automatically**
7. **Preview refreshes** showing new dark mode toggle

### Claude Code CLI Integration

```typescript
private createIterativePrompt(project: Project, request: IterateRequest): string {
  const fileTree = this.generateFileTreeText(request.context.currentFiles);

  return `# Genesis AI - Iterative Project Modification

Project: ${project.name}
Project ID: ${project.id}

## Current State

The project is a ${project.analysis?.technicalPreferences.join(', ')} application.

File structure:
${fileTree}

## User Request

${request.prompt}

## Your Task

You are **Genesis**, maintaining and evolving this application. Apply the user's requested changes following these guidelines:

### Core Principles

1. **Minimal Changes**: Only modify files that need to change
2. **Maintain Patterns**: Follow the existing code style and patterns
3. **No Breaking Changes**: Ensure existing functionality continues to work
4. **Production Quality**: All code must be production-ready

### Implementation Rules

1. **Preserve Existing Code**: Don't rewrite files unnecessarily
2. **Type Safety**: Maintain TypeScript strict mode compliance
3. **No Placeholders**: Implement complete, working features
4. **Document Changes**: Add brief comments explaining new functionality
5. **Test Compatibility**: Ensure changes don't break existing tests

### Expected Behavior

- Modify only the necessary files in ${project.analysis?.technicalPreferences[0]} project at: ${this.getProjectPath(project.id)}
- Use the Edit tool to make surgical changes
- Explain your reasoning as you work
- List all files you modify

Begin applying the changes now.`;
}
```

### Streaming Output Processing

```typescript
private async processClaudeOutput(
  output: string,
  emitFeedback: (message: ActivityMessage) => void
): Promise<string[]> {
  const modifiedFiles: string[] = [];
  const lines = output.split('\n');

  for (const line of lines) {
    // Detect file modifications
    if (line.match(/Modifying|Updating|Editing/i)) {
      const fileMatch = line.match(/[\w/.-]+\.(?:tsx?|jsx?|css|json|md)/);
      if (fileMatch) {
        const file = fileMatch[0];
        modifiedFiles.push(file);

        emitFeedback({
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'file_change',
          content: `Modifying ${file}`,
          fileAffected: file,
        });
      }
    }

    // Detect reasoning/explanations
    if (line.match(/Because|Since|This will|We need to/i)) {
      emitFeedback({
        id: uuidv4(),
        timestamp: Date.now(),
        type: 'info',
        content: line.trim(),
      });
    }
  }

  return [...new Set(modifiedFiles)];
}
```

---

## Security Considerations

### 1. File System Access
- **Sandboxing**: Restrict all file operations to `generated-projects/` directory
- **Path Validation**: Prevent directory traversal attacks (`../../../etc/passwd`)
- **File Size Limits**: Reject files larger than 10MB
- **Extension Whitelist**: Only allow known safe file extensions

```typescript
private validatePath(projectId: string, filePath: string): void {
  const basePath = path.join(config.generatedProjectsPath, projectId);
  const fullPath = path.join(basePath, filePath);
  const resolvedPath = path.resolve(fullPath);

  if (!resolvedPath.startsWith(path.resolve(basePath))) {
    throw new Error('Invalid path: directory traversal detected');
  }
}
```

### 2. Docker Security
- **Network Isolation**: Run containers in bridge network
- **Resource Limits**: Set memory and CPU constraints
- **Read-only Root**: Mount root filesystem as read-only where possible
- **No Privileged Containers**: Never use `--privileged` flag
- **User Namespace**: Run containers as non-root user

```typescript
const containerConfig = {
  Image: imageId,
  ExposedPorts: { '3000/tcp': {} },
  HostConfig: {
    PortBindings: { '3000/tcp': [{ HostPort: port.toString() }] },
    Memory: 512 * 1024 * 1024, // 512MB
    NanoCPUs: 1000000000, // 1 CPU
    NetworkMode: 'bridge',
    ReadonlyRootfs: false, // May need write access for temp files
    SecurityOpt: ['no-new-privileges'],
  },
  User: '1000:1000', // Non-root user
};
```

### 3. Claude API Integration
- **Input Sanitization**: Clean user prompts before sending
- **Token Limits**: Enforce max token limits to prevent abuse
- **Rate Limiting**: Limit iterations per project per hour
- **Audit Logging**: Log all Claude API calls

```typescript
private sanitizePrompt(prompt: string): string {
  // Remove potentially malicious content
  return prompt
    .replace(/<script>/gi, '')
    .replace(/javascript:/gi, '')
    .substring(0, 5000); // Max 5000 chars
}
```

### 4. Port Management
- **Port Range**: Only allocate ports in 4000-4999 range
- **Port Tracking**: Store port allocations in database
- **Port Cleanup**: Release ports when containers stop

---

## Implementation Phases

### Phase 1: File Tree + Code Editor (Week 1)

**Goal**: Replace simple file list with full IDE-like editor

**Tasks**:
1. Install @codeium/react-code-editor
2. Create FileTree component with expand/collapse
3. Create CodeEditor component wrapper
4. Add file tree API endpoint
5. Add file read/write API endpoints
6. Create FileService for file operations
7. Update ProjectDetailPage layout
8. Add file save functionality
9. Add syntax highlighting for multiple languages
10. Add file create/delete/rename operations

**Testing**:
- Can navigate file tree
- Can open files in editor
- Can edit and save files
- Changes persist after refresh
- Multiple file types render correctly

**Deliverables**:
- Working file tree UI
- Working code editor with save
- File CRUD operations via API

---

### Phase 2: Docker Integration (Week 2)

**Goal**: Containerize and run generated projects

**Tasks**:
1. Install dockerode package
2. Create DockerService class
3. Implement project type detection
4. Create Dockerfile templates (React, Next.js, Express)
5. Add Docker build endpoint
6. Add container start/stop endpoints
7. Add port allocation logic
8. Create DockerPreview component
9. Add iframe for container preview
10. Update database schema for Docker status
11. Add Docker status to WebSocket events
12. Test with different project types

**Testing**:
- Can detect project type correctly
- Generates appropriate Dockerfile
- Builds Docker image successfully
- Starts container on available port
- Preview shows running app in iframe
- Can stop and restart containers
- Proper cleanup on project delete

**Deliverables**:
- Working Docker service
- Automatic containerization
- Live preview in iframe

---

### Phase 3: Iterative Development (Week 3)

**Goal**: Allow users to request changes via prompts

**Tasks**:
1. Create IterativePrompt component
2. Create activity feed component
3. Add iterate endpoint
4. Create IterativeBuilder service
5. Integrate with ClaudeCodeClient
6. Add streaming output processing
7. Emit file change events via WebSocket
8. Update code editor in real-time
9. Add auto-rebuild after iteration
10. Add error handling and retries
11. Add iteration history to database
12. Add undo functionality (optional)

**Testing**:
- Can submit change requests
- Claude processes requests correctly
- File changes stream to UI
- Code editor updates in real-time
- Container rebuilds automatically
- Preview reflects changes
- Handles errors gracefully

**Deliverables**:
- Working iterative prompt
- Real-time file updates
- Auto-rebuild and preview refresh

---

### Phase 4: Polish & Optimization (Week 4)

**Goal**: Production-ready UX and performance

**Tasks**:
1. Add resizable panes (react-resizable-panels)
2. Add loading states everywhere
3. Add error boundaries
4. Add keyboard shortcuts (Cmd+S to save, etc.)
5. Add file search in tree
6. Add multi-tab editor (optional)
7. Add container log viewer
8. Add Docker build progress indicator
9. Optimize WebSocket message batching
10. Add user preferences (theme, font size)
11. Add mobile-responsive layout
12. Add comprehensive error handling
13. Add rate limiting
14. Add audit logging
15. Performance testing and optimization

**Testing**:
- All features work smoothly
- No memory leaks
- Handles errors gracefully
- Good performance with large projects
- Mobile layout works
- Security measures in place

**Deliverables**:
- Polished, production-ready UI
- Optimized performance
- Comprehensive error handling
- Security hardening

---

## Technical Dependencies

### Frontend Packages to Add

```json
{
  "@codeium/react-code-editor": "^0.2.0",
  "react-resizable-panels": "^1.0.0",
  "react-split-pane": "^2.0.0" // Alternative for resizing
}
```

### Backend Packages to Add

```json
{
  "dockerode": "^4.0.8",
  "chokidar": "^3.5.3",  // File watching (optional)
  "tar-stream": "^3.1.6" // For Docker build context
}
```

### System Requirements

- Docker Desktop installed and running
- Docker daemon accessible from Node.js
- Sufficient ports available (4000-4999 range)
- At least 4GB RAM for running multiple containers

---

## Risk Assessment

### High Risk

1. **Docker Performance**: Multiple containers may consume significant resources
   - **Mitigation**: Set resource limits, implement container pooling

2. **Security**: Executing user-provided prompts via Claude
   - **Mitigation**: Input sanitization, sandboxing, rate limiting

3. **Claude API Costs**: Iterative changes could be expensive
   - **Mitigation**: Token limits, caching, prompt optimization

### Medium Risk

1. **Port Conflicts**: Running out of available ports
   - **Mitigation**: Port cleanup on container stop, expand port range

2. **File Conflicts**: Multiple users editing same file
   - **Mitigation**: File locking, conflict detection (future: operational transform)

3. **Browser Performance**: Large files in code editor
   - **Mitigation**: Virtual scrolling, file size limits, lazy loading

### Low Risk

1. **WebSocket Connection Loss**: Network interruptions
   - **Mitigation**: Auto-reconnect, state recovery

2. **Docker Daemon Down**: Docker not running
   - **Mitigation**: Health checks, clear error messages

---

## Success Metrics

### Functionality
- ✅ Can view and edit files in browser
- ✅ Can run generated projects in Docker
- ✅ Can request iterative changes via prompts
- ✅ Changes appear in real-time in editor
- ✅ Preview updates automatically

### Performance
- File operations < 100ms
- Docker build < 2 minutes
- Container start < 10 seconds
- Editor loads < 500ms
- Iterative changes complete < 30 seconds

### User Experience
- Intuitive file tree navigation
- Smooth code editing experience
- Clear feedback during all operations
- Professional, polished UI
- Mobile-responsive design

---

## Future Enhancements (Beyond Scope)

- **Collaborative Editing**: Multiple users editing same project (OT/CRDT)
- **Version Control**: Git integration directly in UI
- **Terminal Access**: Integrated terminal for each container
- **Database Management**: Visual tools for viewing/editing databases
- **API Testing**: Built-in Postman-like API tester
- **Deployment**: One-click deploy to Vercel, Netlify, Railway
- **Templates**: Pre-built templates for common app types
- **AI Pair Programming**: Real-time AI suggestions as you type
- **Test Runner**: Visual test runner showing results
- **Performance Monitoring**: Built-in metrics and profiling

---

## Questions for User

Before implementation, please confirm:

1. **Docker Requirement**: Is it acceptable to require Docker Desktop? (Alternative: use remote cloud containers)
2. **Resource Limits**: What memory/CPU limits should we set per container? (Recommendation: 512MB RAM, 1 CPU)
3. **Port Range**: Is 4000-4999 acceptable, or should we use a different range?
4. **Claude API**: Should we implement token/usage limits to control costs?
5. **Mobile Priority**: How important is mobile support vs. desktop-first?
6. **Persistence**: Should container state persist across server restarts?
7. **Multi-User**: Do we need to consider multi-user scenarios now, or can that be future work?

---

## Conclusion

This plan transforms Genesis from a code generation tool into a comprehensive IDE experience with live containerization and AI-powered iterative development. The architecture is modular, secure, and scalable, following the same SPARC methodology and production-ready standards that Genesis itself advocates.

**Estimated Timeline**: 4 weeks for full implementation
**Complexity**: High (Docker + Real-time + AI integration)
**Impact**: Transforms user experience from "generate and download" to "build and iterate in real-time"

This brings Genesis closer to the vision of Google AI Studio's build mode while maintaining the unique SPARC methodology and agent-based architecture.
