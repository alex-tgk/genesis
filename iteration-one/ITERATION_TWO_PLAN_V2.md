# Genesis Iteration Two: Multi-AI IDE with Git & OrbStack (Updated Plan)

## Vision

Transform Genesis into a professional AI-powered IDE that:
- Orchestrates **3 concurrent AI coding agents** (Claude Code, GitHub Copilot CLI, Amazon Q)
- Runs generated projects in **OrbStack containers** with live preview
- Maintains **full git history** with prompt-based commits for easy rollback
- Provides **real-time feedback** from all AI agents in a unified interface
- Enables **iterative development** with version control and rollback capabilities

---

## New Requirements Summary

### 1. Multi-AI Client Orchestration
- **Claude Code CLI**: Primary generator (existing)
- **Codex Client**: GitHub Copilot CLI integration (new)
- **Q Client**: Amazon Q Developer CLI integration (new)
- **Concurrent Execution**: Run 3 agents in parallel for speed
- **Usage Limiting**: Distribute tasks to control API costs
- **Load Balancing**: Smart task assignment based on agent strengths

### 2. OrbStack Integration
- Use OrbStack instead of Docker Desktop
- Compatible with standard Docker API (dockerode works)
- Faster, lighter container management on macOS
- Native macOS performance

### 3. Git Repository Management
- Each generated project is a git repository
- Initialize git repo on project creation
- Auto-commit after each prompt/iteration
- Commit message includes: prompt, timestamp, files changed
- Enable project rollback to any previous prompt
- Show git history in UI

### 4. Mobile Experience
- Mobile view shows progress and feedback
- No code editor on mobile (optional future enhancement)
- Responsive activity feed and preview
- Touch-optimized controls

---

## Research Findings

### OrbStack
- **Drop-in replacement** for Docker Desktop on macOS
- **Standard Docker API**: Works with dockerode (no custom API needed)
- **Performance**: Native Swift app, faster than Docker Desktop
- **Setup**: Creates `orbstack` Docker context automatically
- **Compatibility**: Full Docker Compose, buildx support

### GitHub Copilot CLI
- **Command**: `copilot` or `gh copilot`
- **Modes**: Interactive chat, programmatic (-p flag)
- **Models**: Claude Sonnet 4.5 (default), Claude Sonnet 4, GPT-5
- **Capabilities**: Generate/edit files, run commands, chat
- **Authentication**: GitHub account with Copilot subscription
- **Recent Features**: Model selection, usage tracking, image support

### Amazon Q Developer CLI
- **Command**: `q` or `q chat`
- **Models**: Claude 3.7 Sonnet (via Amazon Bedrock)
- **Capabilities**: Code generation, multi-turn chat, translate natural language to commands
- **Authentication**: AWS Builder ID (free) or IAM Identity Center (Pro)
- **Commands**: `q chat`, `q translate`, `q login`, `q doctor`
- **Features**: Agentic experience, iterative feedback

### Concurrent Orchestration Best Practices
- **Isolation**: Each agent runs independently, no shared state
- **Fault Tolerance**: Single agent failure doesn't stop others
- **Structured Handoffs**: JSON Schema for communication
- **Modular Architecture**: Agents are pluggable components
- **Quality Assurance**: Validate outputs, auto-repair, escalate to human
- **Monitoring**: OpenTelemetry traces, structured logging

---

## Multi-AI Client Architecture

### Client Abstraction Layer

```typescript
// Base interface all AI clients implement
interface AIClient {
  name: string;
  type: 'claude' | 'copilot' | 'amazonq';
  capabilities: ClientCapability[];

  // Check if client is available
  checkAvailability(): Promise<{ available: boolean; version?: string; error?: string }>;

  // Generate initial project
  generateProject(request: ProjectRequest): Promise<GenerationResult>;

  // Apply iterative changes
  applyChanges(request: IterateRequest): Promise<IterationResult>;

  // Estimate cost/tokens for a request
  estimateCost(request: ProjectRequest | IterateRequest): Promise<CostEstimate>;
}

interface ClientCapability {
  type: 'project_generation' | 'file_modification' | 'code_review' | 'testing' | 'refactoring';
  quality: 'excellent' | 'good' | 'fair';
  speed: 'fast' | 'medium' | 'slow';
}
```

### Client Implementations

#### 1. ClaudeCodeClient (existing, enhanced)
```typescript
export class ClaudeCodeClient implements AIClient {
  name = 'Claude Code';
  type = 'claude' as const;
  capabilities = [
    { type: 'project_generation', quality: 'excellent', speed: 'medium' },
    { type: 'file_modification', quality: 'excellent', speed: 'fast' },
    { type: 'code_review', quality: 'excellent', speed: 'fast' },
  ];

  // Existing methods + AIClient interface
}
```

#### 2. CopilotClient (new)
```typescript
export class CopilotClient implements AIClient {
  name = 'GitHub Copilot CLI';
  type = 'copilot' as const;
  capabilities = [
    { type: 'file_modification', quality: 'excellent', speed: 'fast' },
    { type: 'code_review', quality: 'good', speed: 'fast' },
    { type: 'refactoring', quality: 'excellent', speed: 'fast' },
  ];

  private cliPath: string;

  async checkAvailability(): Promise<{ available: boolean; version?: string; error?: string }> {
    try {
      // Try both 'gh copilot' and 'copilot'
      const version = execSync('gh copilot --version', { encoding: 'utf-8' });
      return { available: true, version: version.trim() };
    } catch {
      try {
        const version = execSync('copilot --version', { encoding: 'utf-8' });
        return { available: true, version: version.trim() };
      } catch (error) {
        return {
          available: false,
          error: 'GitHub Copilot CLI not found. Install with: gh extension install github/gh-copilot'
        };
      }
    }
  }

  async generateProject(request: ProjectRequest): Promise<GenerationResult> {
    const prompt = this.createProjectPrompt(request);
    return await this.executeCopilot(prompt, request.targetDirectory);
  }

  async applyChanges(request: IterateRequest): Promise<IterationResult> {
    const prompt = this.createIterativePrompt(request);
    return await this.executeCopilot(prompt, request.projectPath);
  }

  private async executeCopilot(prompt: string, cwd: string): Promise<any> {
    return new Promise((resolve) => {
      const copilotProcess = spawn('gh', ['copilot', '-p', prompt], {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      copilotProcess.stdout?.on('data', (data) => {
        output += data.toString();
        console.log(`[Copilot] ${data.toString().trim()}`);
      });

      copilotProcess.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      copilotProcess.on('close', (code) => {
        if (code === 0) {
          resolve({ success: true, output, files: this.parseFiles(output) });
        } else {
          resolve({ success: false, error: errorOutput });
        }
      });
    });
  }
}
```

#### 3. QClient (new)
```typescript
export class QClient implements AIClient {
  name = 'Amazon Q Developer';
  type = 'amazonq' as const;
  capabilities = [
    { type: 'project_generation', quality: 'good', speed: 'fast' },
    { type: 'file_modification', quality: 'good', speed: 'fast' },
    { type: 'testing', quality: 'good', speed: 'medium' },
  ];

  async checkAvailability(): Promise<{ available: boolean; version?: string; error?: string }> {
    try {
      const version = execSync('q --version', { encoding: 'utf-8' });

      // Check if authenticated
      try {
        execSync('q doctor', { encoding: 'utf-8', stdio: 'pipe' });
        return { available: true, version: version.trim() };
      } catch {
        return {
          available: false,
          error: 'Amazon Q not authenticated. Run: q login'
        };
      }
    } catch {
      return {
        available: false,
        error: 'Amazon Q CLI not found. Install with: brew install amazon-q'
      };
    }
  }

  async generateProject(request: ProjectRequest): Promise<GenerationResult> {
    const prompt = this.createProjectPrompt(request);
    return await this.executeQ(prompt, request.targetDirectory);
  }

  async applyChanges(request: IterateRequest): Promise<IterationResult> {
    const prompt = this.createIterativePrompt(request);
    return await this.executeQ(prompt, request.projectPath);
  }

  private async executeQ(prompt: string, cwd: string): Promise<any> {
    return new Promise((resolve) => {
      const qProcess = spawn('q', ['chat', prompt], {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      qProcess.stdout?.on('data', (data) => {
        output += data.toString();
        console.log(`[Amazon Q] ${data.toString().trim()}`);
      });

      qProcess.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      qProcess.on('close', (code) => {
        if (code === 0) {
          resolve({ success: true, output, files: this.parseFiles(output) });
        } else {
          resolve({ success: false, error: errorOutput });
        }
      });
    });
  }
}
```

### AI Orchestrator

```typescript
export class AIOrchestrator {
  private clients: AIClient[];
  private gitService: GitService;

  constructor(gitService: GitService) {
    this.clients = [
      new ClaudeCodeClient(),
      new CopilotClient(),
      new QClient(),
    ];
    this.gitService = gitService;
  }

  // Initialize and check all clients
  async initialize(): Promise<ClientStatus[]> {
    const statuses: ClientStatus[] = [];

    for (const client of this.clients) {
      const status = await client.checkAvailability();
      statuses.push({
        name: client.name,
        type: client.type,
        available: status.available,
        version: status.version,
        error: status.error,
      });
    }

    return statuses;
  }

  // Get available clients
  getAvailableClients(): AIClient[] {
    return this.clients.filter(client => client.checkAvailability());
  }

  // Select best client for a task
  selectClientForTask(task: TaskType, preferences?: ClientPreferences): AIClient {
    const available = this.getAvailableClients();

    // Filter by capabilities
    const capable = available.filter(client =>
      client.capabilities.some(cap => cap.type === task && cap.quality !== 'fair')
    );

    if (capable.length === 0) {
      throw new Error(`No available client can handle task: ${task}`);
    }

    // Apply preferences (e.g., prefer fastest, prefer cheapest)
    if (preferences?.preferSpeed) {
      return capable.sort((a, b) => {
        const aSpeed = a.capabilities.find(c => c.type === task)?.speed || 'slow';
        const bSpeed = b.capabilities.find(c => c.type === task)?.speed || 'slow';
        return speedOrder[aSpeed] - speedOrder[bSpeed];
      })[0];
    }

    // Default: round-robin to distribute load
    return capable[this.getNextClientIndex() % capable.length];
  }

  // Run multiple clients concurrently
  async runConcurrent(
    request: ProjectRequest | IterateRequest,
    mode: 'generate' | 'iterate',
    emitFeedback: (source: string, message: ActivityMessage) => void
  ): Promise<OrchestratedResult> {
    const available = this.getAvailableClients();

    if (available.length === 0) {
      throw new Error('No AI clients available');
    }

    // Start all clients in parallel
    const promises = available.map(async (client) => {
      emitFeedback(client.name, {
        id: uuidv4(),
        timestamp: Date.now(),
        type: 'info',
        content: `Starting ${client.name}...`,
      });

      try {
        const result = mode === 'generate'
          ? await client.generateProject(request as ProjectRequest)
          : await client.applyChanges(request as IterateRequest);

        emitFeedback(client.name, {
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'success',
          content: `${client.name} completed successfully`,
        });

        return { client: client.name, result, success: true };
      } catch (error) {
        emitFeedback(client.name, {
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'error',
          content: `${client.name} failed: ${error.message}`,
        });

        return { client: client.name, result: null, success: false, error };
      }
    });

    // Wait for all to complete
    const results = await Promise.allSettled(promises);

    // Select best result using voting/quality heuristics
    const bestResult = this.selectBestResult(results);

    return bestResult;
  }

  // Consensus-based result selection
  private selectBestResult(results: PromiseSettledResult<any>[]): OrchestratedResult {
    const successful = results
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && r.value.success)
      .map(r => r.value);

    if (successful.length === 0) {
      throw new Error('All AI clients failed');
    }

    // Simple strategy: use Claude's result if available (most reliable)
    const claudeResult = successful.find(r => r.client === 'Claude Code');
    if (claudeResult) {
      return claudeResult.result;
    }

    // Otherwise, use first successful result
    return successful[0].result;
  }

  // Commit changes to git after iteration
  async commitIteration(
    projectPath: string,
    prompt: string,
    filesModified: string[]
  ): Promise<void> {
    await this.gitService.stageFiles(projectPath, filesModified);
    await this.gitService.commit(projectPath, {
      message: `Apply iteration: ${prompt}`,
      prompt,
      filesModified,
      timestamp: Date.now(),
    });
  }
}
```

---

## Git Integration Architecture

### GitService

```typescript
export class GitService {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  // Initialize git repository for new project
  async initializeRepo(projectId: string, projectName: string): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);

    // Initialize git
    execSync('git init', { cwd: projectPath });

    // Create .gitignore
    await fs.writeFile(
      path.join(projectPath, '.gitignore'),
      `node_modules/\n.env\n.env.local\ndist/\nbuild/\n.DS_Store\n`
    );

    // Initial commit
    execSync('git add .', { cwd: projectPath });
    execSync(
      `git commit -m "Initial project generation: ${projectName}"`,
      { cwd: projectPath }
    );

    console.log(`✅ Git repository initialized for project: ${projectId}`);
  }

  // Stage specific files
  async stageFiles(projectPath: string, files: string[]): Promise<void> {
    if (files.length === 0) {
      execSync('git add .', { cwd: projectPath });
    } else {
      for (const file of files) {
        execSync(`git add "${file}"`, { cwd: projectPath });
      }
    }
  }

  // Commit changes with structured message
  async commit(projectPath: string, commitData: CommitData): Promise<string> {
    const message = this.formatCommitMessage(commitData);

    execSync(`git commit -m "${message.replace(/"/g, '\\"')}"`, {
      cwd: projectPath,
    });

    // Get commit hash
    const hash = execSync('git rev-parse HEAD', {
      cwd: projectPath,
      encoding: 'utf-8',
    }).trim();

    console.log(`✅ Committed: ${hash.substring(0, 7)} - ${commitData.message}`);

    return hash;
  }

  // Get commit history
  async getHistory(projectPath: string, limit: number = 50): Promise<GitCommit[]> {
    const output = execSync(
      `git log --pretty=format:"%H|%an|%ae|%at|%s" -n ${limit}`,
      { cwd: projectPath, encoding: 'utf-8' }
    );

    return output.split('\n').map(line => {
      const [hash, author, email, timestamp, message] = line.split('|');
      return {
        hash,
        shortHash: hash.substring(0, 7),
        author,
        email,
        timestamp: parseInt(timestamp) * 1000,
        message,
      };
    });
  }

  // Rollback to specific commit
  async rollback(projectPath: string, commitHash: string): Promise<void> {
    // Hard reset to commit
    execSync(`git reset --hard ${commitHash}`, { cwd: projectPath });

    console.log(`✅ Rolled back to commit: ${commitHash}`);
  }

  // Get diff for a commit
  async getDiff(projectPath: string, commitHash: string): Promise<string> {
    return execSync(`git show ${commitHash}`, {
      cwd: projectPath,
      encoding: 'utf-8',
    });
  }

  // Get list of files changed in a commit
  async getChangedFiles(projectPath: string, commitHash: string): Promise<string[]> {
    const output = execSync(`git diff-tree --no-commit-id --name-only -r ${commitHash}`, {
      cwd: projectPath,
      encoding: 'utf-8',
    });

    return output.split('\n').filter(line => line.trim());
  }

  // Format commit message with metadata
  private formatCommitMessage(data: CommitData): string {
    const lines = [
      data.message,
      '',
      `Prompt: ${data.prompt}`,
      `Files Modified: ${data.filesModified.join(', ')}`,
      `Timestamp: ${new Date(data.timestamp).toISOString()}`,
      '',
      '🤖 Generated with Genesis AI',
    ];

    return lines.join('\n');
  }

  // Check if directory is a git repo
  async isGitRepo(projectPath: string): Promise<boolean> {
    try {
      execSync('git rev-parse --git-dir', { cwd: projectPath, stdio: 'pipe' });
      return true;
    } catch {
      return false;
    }
  }

  // Get current branch
  async getCurrentBranch(projectPath: string): Promise<string> {
    return execSync('git branch --show-current', {
      cwd: projectPath,
      encoding: 'utf-8',
    }).trim();
  }

  // Create and checkout new branch
  async createBranch(projectPath: string, branchName: string): Promise<void> {
    execSync(`git checkout -b ${branchName}`, { cwd: projectPath });
  }
}

interface CommitData {
  message: string;
  prompt: string;
  filesModified: string[];
  timestamp: number;
}

interface GitCommit {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  timestamp: number;
  message: string;
}
```

### Updated Workflow Integration

```typescript
// In sparcWorkflow.ts - After project generation
async refinementPhase(project: Project): Promise<void> {
  // Generate project
  const { files, projectPath } = await this.projectBuilder.buildProject(project);

  // Initialize git repository
  await this.gitService.initializeRepo(project.id, project.name);

  // Emit git initialized event
  this.emit('git:initialized', { projectId: project.id });
}

// In iterativeBuilder.ts - After applying changes
async applyChanges(project: Project, request: IterateRequest): Promise<IterationResult> {
  // Apply changes using AI orchestrator
  const result = await this.orchestrator.runConcurrent(request, 'iterate', emitFeedback);

  // Commit changes to git
  await this.orchestrator.commitIteration(
    this.getProjectPath(project.id),
    request.prompt,
    result.filesModified
  );

  // Emit git commit event
  emitFeedback('Genesis', {
    id: uuidv4(),
    timestamp: Date.now(),
    type: 'success',
    content: `✅ Changes committed to git`,
  });

  return result;
}
```

---

## OrbStack Integration

### Container Service (Updated)

```typescript
export class OrbStackService {
  private docker: Docker;
  private portRange = { min: 4000, max: 4999 };
  private allocatedPorts = new Map<string, number>(); // projectId -> port

  constructor() {
    // OrbStack creates 'orbstack' context automatically
    // Dockerode will use it if available
    this.docker = new Docker({
      socketPath: process.platform === 'darwin'
        ? '/Users/USER/.orbstack/run/docker.sock' // OrbStack socket
        : '/var/run/docker.sock' // Fallback
    });
  }

  // Rest of implementation same as DockerService in previous plan
  // OrbStack is Docker-compatible, so no changes needed to API

  async checkOrbStackAvailable(): Promise<boolean> {
    try {
      // Check if OrbStack socket exists
      if (process.platform === 'darwin') {
        const orbstackSocket = `/Users/${process.env.USER}/.orbstack/run/docker.sock`;
        await fs.access(orbstackSocket);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
}
```

**Note**: OrbStack uses the standard Docker API, so the existing DockerService code from the previous plan works as-is. We just need to point dockerode to the OrbStack socket path.

---

## Updated Frontend Components

### AI Client Status Panel

```typescript
interface AIClientStatusProps {
  clients: ClientStatus[];
  onRefresh: () => void;
}

export const AIClientStatus: React.FC<AIClientStatusProps> = ({ clients, onRefresh }) => {
  return (
    <div className="bg-base-100 border border-base-300 rounded p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-bold">AI Clients</h3>
        <button onClick={onRefresh} className="btn btn-xs btn-ghost">
          Refresh
        </button>
      </div>

      <div className="space-y-2">
        {clients.map(client => (
          <div key={client.type} className="flex items-center gap-2">
            <div className={`badge ${client.available ? 'badge-success' : 'badge-error'}`}>
              {client.available ? '✓' : '✗'}
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium">{client.name}</div>
              {client.version && (
                <div className="text-xs opacity-60">{client.version}</div>
              )}
              {client.error && (
                <div className="text-xs text-error">{client.error}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
```

### Git History Panel

```typescript
interface GitHistoryProps {
  projectId: string;
  commits: GitCommit[];
  onRollback: (commitHash: string) => void;
  onViewDiff: (commitHash: string) => void;
}

export const GitHistory: React.FC<GitHistoryProps> = ({
  projectId,
  commits,
  onRollback,
  onViewDiff,
}) => {
  return (
    <div className="bg-base-100 border border-base-300 rounded p-4">
      <h3 className="font-bold mb-3">Git History</h3>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {commits.map(commit => (
          <div key={commit.hash} className="border-l-2 border-primary pl-3 py-2">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="text-sm font-mono text-primary">
                  {commit.shortHash}
                </div>
                <div className="text-sm mt-1">{commit.message}</div>
                <div className="text-xs opacity-60 mt-1">
                  {new Date(commit.timestamp).toLocaleString()}
                </div>
              </div>

              <div className="flex gap-1">
                <button
                  onClick={() => onViewDiff(commit.hash)}
                  className="btn btn-xs btn-ghost"
                  title="View changes"
                >
                  👁️
                </button>
                <button
                  onClick={() => onRollback(commit.hash)}
                  className="btn btn-xs btn-ghost"
                  title="Rollback to this version"
                >
                  ↩️
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
```

### Concurrent Execution Visualizer

```typescript
interface ConcurrentExecutionProps {
  executions: {
    client: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    progress: number;
    messages: ActivityMessage[];
  }[];
}

export const ConcurrentExecution: React.FC<ConcurrentExecutionProps> = ({ executions }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {executions.map(exec => (
        <div key={exec.client} className="bg-base-100 border border-base-300 rounded p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-sm">{exec.client}</h4>
            <div className={`badge badge-sm ${
              exec.status === 'running' ? 'badge-info' :
              exec.status === 'completed' ? 'badge-success' :
              exec.status === 'failed' ? 'badge-error' :
              'badge-ghost'
            }`}>
              {exec.status}
            </div>
          </div>

          <div className="w-full bg-base-200 rounded-full h-2 mb-3">
            <div
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${exec.progress}%` }}
            />
          </div>

          <div className="space-y-1 max-h-32 overflow-y-auto">
            {exec.messages.slice(-5).map(msg => (
              <div key={msg.id} className="text-xs opacity-80">
                {msg.content}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
```

---

## Updated API Endpoints

### Git Endpoints (new)

```typescript
// Get git history
GET /api/project/:id/git/history?limit=50

// Rollback to commit
POST /api/project/:id/git/rollback
Body: { commitHash: string }

// Get commit diff
GET /api/project/:id/git/diff/:commitHash

// Get files changed in commit
GET /api/project/:id/git/files/:commitHash

// Get current branch
GET /api/project/:id/git/branch
```

### AI Client Endpoints (new)

```typescript
// Get available AI clients
GET /api/ai-clients/status

// Force refresh AI client status
POST /api/ai-clients/refresh

// Get client capabilities
GET /api/ai-clients/capabilities
```

### Updated Iteration Endpoint

```typescript
// Apply iterative changes (now with multi-client support)
POST /api/project/:id/iterate
Body: {
  prompt: string;
  strategy: 'concurrent' | 'sequential' | 'best-available';
  preferredClient?: 'claude' | 'copilot' | 'amazonq';
}
```

---

## Updated WebSocket Events

```typescript
// Git events
'git:initialized'     // Git repo initialized
'git:commit'          // New commit created
'git:rollback'        // Rolled back to commit
'git:history:update'  // History changed

// Multi-client events
'ai:client:status'    // Client availability changed
'ai:execution:start'  // Client started execution
'ai:execution:progress' // Client progress update
'ai:execution:complete' // Client completed
'ai:execution:failed' // Client failed
'concurrent:start'    // Concurrent execution started
'concurrent:complete' // All clients completed
```

---

## Implementation Phases (Updated)

### Phase 1: Multi-AI Client Foundation (Week 1)

**Goal**: Implement AIClient abstraction and CopilotClient/QClient

**Tasks**:
1. Create AIClient interface
2. Refactor ClaudeCodeClient to implement AIClient
3. Implement CopilotClient with GitHub Copilot CLI
4. Implement QClient with Amazon Q CLI
5. Create AIOrchestrator service
6. Add client availability checks
7. Add client status API endpoints
8. Create AIClientStatus frontend component
9. Add concurrent execution logic
10. Add result selection/voting logic

**Testing**:
- All 3 clients can be detected
- Each client can generate a simple project
- Orchestrator can run clients concurrently
- Best result is selected correctly
- Failures are handled gracefully

**Deliverables**:
- Working multi-client architecture
- Concurrent execution capability
- Client status monitoring

---

### Phase 2: Git Integration (Week 2)

**Goal**: Add full git repository management to projects

**Tasks**:
1. Create GitService class
2. Initialize git repo on project creation
3. Create .gitignore automatically
4. Add commit after initial generation
5. Add structured commit messages
6. Implement commit after each iteration
7. Add git history API endpoints
8. Create GitHistory frontend component
9. Implement rollback functionality
10. Add diff viewing
11. Test rollback with Docker rebuild

**Testing**:
- Git repo initialized correctly
- Commits created after iterations
- History displays correctly
- Rollback works and rebuilds container
- Commit messages include prompt metadata

**Deliverables**:
- Full git integration
- Rollback capability
- Git history UI

---

### Phase 3: File Tree + Code Editor (Week 3)

**Goal**: Add IDE-like file browsing and editing

**Tasks**:
1. Install @codeium/react-code-editor
2. Create FileTree component
3. Create CodeEditor component
4. Add FileService
5. Add file CRUD API endpoints
6. Integrate with ProjectDetailPage
7. Add file save functionality
8. Add syntax highlighting
9. Add mobile-responsive layout (no editor on mobile)
10. Add activity feed on mobile

**Testing**:
- File tree works on desktop
- Code editor functions correctly
- Mobile shows feedback but no editor
- Files save correctly
- Multi-language syntax highlighting

**Deliverables**:
- Working file tree
- Working code editor
- Mobile-optimized experience

---

### Phase 4: OrbStack + Docker Integration (Week 4)

**Goal**: Containerize projects with OrbStack

**Tasks**:
1. Install dockerode
2. Create OrbStackService
3. Detect OrbStack vs Docker Desktop
4. Implement project type detection
5. Create Dockerfile templates
6. Add Docker build logic
7. Add container start/stop
8. Create DockerPreview component
9. Add iframe preview
10. Add container log streaming
11. Test with multiple project types

**Testing**:
- Works with OrbStack
- Falls back to Docker Desktop if needed
- Builds images correctly
- Starts containers on available ports
- Preview shows running app
- Logs stream correctly

**Deliverables**:
- Working OrbStack integration
- Automatic containerization
- Live preview

---

### Phase 5: Iterative Development (Week 5)

**Goal**: Enable prompt-based project modifications

**Tasks**:
1. Create IterativePrompt component
2. Create IterativeBuilder service
3. Integrate with AIOrchestrator
4. Add concurrent execution UI
5. Stream feedback from all clients
6. Update code editor in real-time
7. Auto-rebuild container after changes
8. Commit changes to git
9. Add ConcurrentExecution visualizer
10. Add error handling

**Testing**:
- Can submit change prompts
- Multiple AI clients work concurrently
- Feedback streams correctly
- Files update in real-time
- Container rebuilds automatically
- Git commit created
- Preview updates

**Deliverables**:
- Working iterative development
- Multi-client concurrent execution
- Real-time updates

---

### Phase 6: Polish & Production (Week 6)

**Goal**: Production-ready quality and security

**Tasks**:
1. Add resizable panes
2. Add loading states
3. Add error boundaries
4. Add keyboard shortcuts
5. Add usage tracking/limits
6. Add rate limiting
7. Add audit logging
8. Security hardening
9. Performance optimization
10. Comprehensive testing
11. Documentation
12. User onboarding flow

**Testing**:
- All features work smoothly
- No memory leaks
- Security measures in place
- Good performance
- Error handling comprehensive

**Deliverables**:
- Production-ready application
- Security hardened
- Fully documented

---

## Questions for User Feedback

### Multi-AI Client Strategy

1. **Concurrent vs Sequential**: Should we always run all 3 AI clients concurrently, or allow users to choose?
   - **Concurrent**: Faster, more expensive, requires all clients
   - **Sequential**: Slower, cheaper, falls back if one unavailable
   - **Smart**: Start with one, fall back to others on failure

2. **Result Selection**: How should we choose the "best" result when multiple clients complete?
   - Use Claude's result (most reliable)
   - Use fastest result
   - Let user review all 3 and choose
   - Use voting/consensus

3. **Usage Distribution**: How should we distribute work to control costs?
   - Round-robin (fair distribution)
   - Prefer cheapest (Amazon Q free tier)
   - Prefer fastest (Copilot CLI)
   - User configurable

### Git Strategy

4. **Commit Granularity**: Should we commit:
   - After every file change
   - After complete iteration
   - Only when user explicitly saves
   - Configurable per project

5. **Branch Strategy**: Should we:
   - Work on main branch only
   - Create feature branches per iteration
   - Let user manage branches
   - Auto-branch on rollback

### OrbStack

6. **Fallback**: If OrbStack not available, should we:
   - Fall back to Docker Desktop automatically
   - Show error and require OrbStack
   - Allow user to choose in settings

### Mobile Experience

7. **Mobile Capabilities**: On mobile, should we:
   - Show read-only code view
   - Show activity feed only (no code)
   - Show preview only
   - Allow basic text editing

### Performance

8. **Concurrent Limits**: Should we limit concurrent AI executions?
   - Max 3 (one per client)
   - Max 1 (sequential only)
   - User configurable
   - Based on system resources

---

## Security Considerations (Updated)

### Multi-Client Authentication

**Challenge**: Each AI client requires different authentication
- Claude Code: API key or logged-in account
- GitHub Copilot: GitHub account with Copilot subscription
- Amazon Q: AWS Builder ID or IAM Identity Center

**Solution**:
- Check authentication on startup
- Provide clear setup instructions
- Fall back to available clients
- Never expose credentials in UI or logs

### Concurrent Execution Isolation

**Challenge**: Multiple AI clients running simultaneously
**Solution**:
- Each client writes to separate temp directories initially
- Merge results after validation
- Use file locks to prevent conflicts
- Rollback on failure

### Git Security

**Challenge**: User-provided prompts in commit messages
**Solution**:
- Sanitize commit messages (remove special chars)
- Validate git commands before execution
- Prevent git hook injection
- Audit all git operations

---

## Cost Analysis

### Per-Project Generation (3 concurrent clients)

**Claude Code CLI**:
- ~3000-5000 tokens/project
- Cost: ~$0.15-$0.30

**GitHub Copilot CLI**:
- Included in $10/month subscription
- Unlimited usage

**Amazon Q Developer**:
- Free tier (AWS Builder ID)
- Or included in Pro subscription

**Total**: ~$0.15-$0.30/project + subscriptions

### Per-Iteration (3 concurrent clients)

**Concurrent Execution**:
- All 3 clients run on same prompt
- ~1000-2000 tokens each
- Cost: ~$0.05-$0.15/iteration

**Sequential Execution**:
- Only run one client
- Fallback to others on failure
- Cost: ~$0.02-$0.05/iteration

**Recommendation**: Offer both modes with user toggle

---

## Success Metrics (Updated)

### Multi-Client Performance
- ✅ Can run 3 clients concurrently
- ✅ <30 seconds for concurrent execution
- ✅ Graceful fallback on client failure
- ✅ Accurate result selection

### Git Integration
- ✅ Commits created automatically
- ✅ History displays correctly
- ✅ Rollback works <5 seconds
- ✅ Diff viewing functional

### Overall Experience
- ✅ <10 seconds from prompt to feedback
- ✅ Real-time updates smooth
- ✅ Mobile experience usable
- ✅ No data loss on errors

---

## Risks & Mitigations (Updated)

### High Risk

**1. Multiple AI Client Dependencies**
- **Risk**: If any client is broken, whole system affected
- **Mitigation**: Graceful degradation, fallback to available clients

**2. Concurrent Execution Conflicts**
- **Risk**: Multiple clients modifying same files
- **Mitigation**: Isolated workspaces, merge validation, conflict detection

**3. Git Merge Conflicts**
- **Risk**: Concurrent iterations create conflicts
- **Mitigation**: Lock iterations, queue requests, auto-resolve simple conflicts

### Medium Risk

**4. Authentication Complexity**
- **Risk**: Users must set up 3 different auth systems
- **Mitigation**: Clear documentation, optional clients, skip unavailable

**5. Cost Explosion**
- **Risk**: Concurrent execution 3x more expensive
- **Mitigation**: Usage limits, quotas, sequential mode option

---

## Future Enhancements

- **AI Model Selection**: Let users choose specific models (Claude Opus, GPT-4, etc.)
- **Custom AI Clients**: Plugin system for adding more AI providers
- **Collaborative Sessions**: Multiple users working on same project
- **Cloud Git Hosting**: Auto-push to GitHub/GitLab
- **CI/CD Integration**: Auto-deploy on commit
- **A/B Testing**: Compare outputs from different AI clients
- **Learning Mode**: AI learns from user corrections

---

## Conclusion

This updated plan adds significant power to Genesis:

1. **Multi-AI Orchestration**: Leverage 3 AI coding assistants concurrently for speed and reliability
2. **Full Git Integration**: Every change tracked, rollback to any prompt
3. **OrbStack Efficiency**: Fast, lightweight containerization on macOS
4. **Mobile Optimized**: Usable feedback system even on phones

**Complexity**: Very High (Multi-AI + Git + Docker + Real-time)
**Timeline**: 6 weeks for full implementation
**Dependencies**: OrbStack, Claude Code CLI, GitHub Copilot CLI, Amazon Q CLI

**Ready for feedback and implementation!**
