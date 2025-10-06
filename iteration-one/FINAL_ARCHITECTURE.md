# Genesis Iteration Two: Orchestrated Multi-AI Architecture (FINAL)

## Executive Summary

Genesis evolves into an **intelligent orchestration system** where:
- **Claude acts as the master orchestrator**, decomposing work and assigning tasks
- **3 AI coding agents** (Claude Code, Copilot, Amazon Q) work on **different pieces** concurrently
- **Redis coordination database** manages real-time task state between agents
- **MCP server** exposes SPARC methodology as a standardized protocol
- **OrbStack containers** run generated projects with live preview
- **Git repository** tracks every iteration for rollback capability

---

## Core Principles

### 1. Claude as Master Orchestrator
Claude analyzes each request and:
- Decomposes work into independent subtasks
- Assigns tasks based on complexity:
  - **High complexity** → Claude Code CLI
  - **Medium complexity** → GitHub Copilot CLI
  - **Low complexity** → Amazon Q CLI
- Reviews and validates all outputs for quality
- Merges results into cohesive project
- Decides dynamically how many instances to spawn

### 2. Work Decomposition Strategy
Instead of 3 agents building complete duplicate projects:
- **Modular decomposition**: Break project into files/features
- **Parallel execution**: Each agent works on different modules
- **Dependency management**: Orchestrator handles file interdependencies
- **Quality gate**: Claude validates before merging

### 3. Coordination via Redis
- Shared state between all agents and orchestrator
- Task queue with priority levels
- Real-time progress tracking
- Lock management to prevent conflicts

### 4. Git-Based Version Control
- Commit after each iteration
- Use feature branches for complex changes
- Auto-merge on validation success
- Easy rollback to any previous state

---

## Research Findings

### Model Context Protocol (MCP)
- **Open standard** by Anthropic (Nov 2024)
- **Three primitives**:
  - Resources: Structured data/context
  - Tools: Executable functions
  - Prompts: Pre-defined templates
- **TypeScript SDK**: `@modelcontextprotocol/sdk` v1.19.1
- **Transports**: stdio, HTTP streaming
- **Adoption**: OpenAI, Google DeepMind, major AI providers

### Redis vs LevelDB for Coordination
- **Redis**: Built for multi-process coordination, network-enabled, pub/sub
- **LevelDB**: Single-process embedded, no network capabilities
- **Decision**: Use **Redis** for agent coordination (existing LevelDB for project storage)

### Task Decomposition Best Practices
- **Hierarchical planning**: Order subtasks in layers
- **Dependency-aware**: Understand relationships between tasks
- **Modular approach**: Each subtask paired with best model
- **Dynamic adjustment**: Adapt decomposition based on complexity
- **70-90% cost reduction** using smaller models for simpler tasks

---

## System Architecture

### High-Level Flow

```
User submits prompt/iteration request
    ↓
Claude Master Orchestrator receives request
    ↓
1. Analyzes complexity and scope
2. Decomposes into subtasks with dependencies
3. Assigns complexity ratings (high/medium/low)
4. Creates task queue in Redis
    ↓
Task Scheduler spawns agent instances
    ↓
Claude Code ────┐
  (High)        │
                ├─→ Work on different pieces concurrently
Copilot CLI ────┤   (coordinated via Redis)
  (Medium)      │
                │
Amazon Q ───────┘
  (Low)
    ↓
Each agent:
  - Pulls task from Redis queue
  - Executes in isolated workspace
  - Updates progress in Redis
  - Pushes completed work
    ↓
Claude Orchestrator:
  - Monitors progress in real-time
  - Validates completed work
  - Resolves conflicts
  - Merges into main workspace
    ↓
Git commit with iteration metadata
    ↓
OrbStack container rebuild
    ↓
Live preview updates
```

---

## Component Architecture

### 1. Master Orchestrator (Claude as Coordinator)

```typescript
export class MasterOrchestrator {
  private redisClient: Redis;
  private claudeClient: ClaudeCodeClient;
  private copilotClient: CopilotClient;
  private qClient: QClient;
  private mcpServer: SPARCMCPServer;
  private gitService: GitService;

  constructor() {
    this.redisClient = new Redis({
      host: config.redisHost,
      port: config.redisPort,
    });
  }

  /**
   * Main orchestration entry point
   * Claude analyzes the request and creates a work breakdown
   */
  async orchestrateIteration(
    project: Project,
    userPrompt: string,
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<OrchestrationResult> {

    // Step 1: Ask Claude to analyze and decompose the work
    emitFeedback(this.createMessage('🧠 Claude analyzing request and decomposing work...'));

    const workBreakdown = await this.analyzeAndDecompose(project, userPrompt);

    emitFeedback(this.createMessage(
      `📋 Work broken into ${workBreakdown.tasks.length} tasks:\n` +
      workBreakdown.tasks.map(t => `  - ${t.description} [${t.complexity}]`).join('\n')
    ));

    // Step 2: Create task queue in Redis
    const sessionId = uuidv4();
    await this.createTaskQueue(sessionId, workBreakdown);

    // Step 3: Spawn agent instances based on task distribution
    const agentInstances = await this.spawnAgentInstances(sessionId, workBreakdown);

    emitFeedback(this.createMessage(
      `🚀 Spawned ${agentInstances.length} agent instances:\n` +
      agentInstances.map(a => `  - ${a.name} (${a.taskCount} tasks)`).join('\n')
    ));

    // Step 4: Execute tasks concurrently with coordination
    const results = await this.executeConcurrentTasks(
      sessionId,
      agentInstances,
      emitFeedback
    );

    // Step 5: Claude validates and merges results
    emitFeedback(this.createMessage('🔍 Claude reviewing and validating work...'));

    const mergedResult = await this.validateAndMerge(
      sessionId,
      results,
      workBreakdown,
      emitFeedback
    );

    // Step 6: Commit to git
    await this.gitService.commitIteration(
      project,
      userPrompt,
      mergedResult.filesModified
    );

    emitFeedback(this.createMessage('✅ Iteration complete and committed to git'));

    return mergedResult;
  }

  /**
   * Claude analyzes the request and creates a work breakdown structure
   */
  private async analyzeAndDecompose(
    project: Project,
    userPrompt: string
  ): Promise<WorkBreakdown> {

    const analysisPrompt = `You are Genesis, the master orchestrator for a software development project.

PROJECT CONTEXT:
${this.getProjectContext(project)}

USER REQUEST:
"${userPrompt}"

YOUR TASK:
Analyze this request and break it down into independent, parallelizable subtasks.

For each subtask, provide:
1. Clear description
2. Files to create/modify
3. Complexity rating (high/medium/low):
   - HIGH: Complex logic, architecture decisions, critical features
   - MEDIUM: Standard components, moderate logic, refactoring
   - LOW: Simple fixes, config changes, documentation, styling
4. Dependencies on other tasks (if any)
5. Estimated lines of code

OUTPUT FORMAT (JSON):
{
  "analysis": "Brief analysis of the request",
  "tasks": [
    {
      "id": "task-1",
      "description": "Create authentication service",
      "files": ["src/services/auth.ts", "src/types/user.ts"],
      "complexity": "high",
      "dependencies": [],
      "estimatedLoc": 150
    },
    ...
  ],
  "totalEstimatedTime": "15 minutes",
  "parallelizable": true
}

Begin analysis:`;

    // Call Claude via MCP
    const response = await this.mcpServer.callTool('analyze_decompose', {
      project,
      prompt: userPrompt,
    });

    return JSON.parse(response);
  }

  /**
   * Create task queue in Redis for coordination
   */
  private async createTaskQueue(
    sessionId: string,
    breakdown: WorkBreakdown
  ): Promise<void> {

    const taskQueue = `genesis:session:${sessionId}:tasks`;

    // Store session metadata
    await this.redisClient.hset(
      `genesis:session:${sessionId}:meta`,
      {
        totalTasks: breakdown.tasks.length,
        status: 'queued',
        startTime: Date.now(),
      }
    );

    // Queue each task
    for (const task of breakdown.tasks) {
      const taskKey = `genesis:task:${task.id}`;

      await this.redisClient.hset(taskKey, {
        sessionId,
        description: task.description,
        complexity: task.complexity,
        files: JSON.stringify(task.files),
        dependencies: JSON.stringify(task.dependencies),
        status: 'pending',
        assignedTo: null,
        workspaceId: null,
      });

      // Add to priority queue (high complexity = higher priority)
      const priority = task.complexity === 'high' ? 3 : task.complexity === 'medium' ? 2 : 1;
      await this.redisClient.zadd(taskQueue, priority, task.id);
    }
  }

  /**
   * Determine how many instances of each agent to spawn
   */
  private async spawnAgentInstances(
    sessionId: string,
    breakdown: WorkBreakdown
  ): Promise<AgentInstance[]> {

    // Count tasks by complexity
    const highCount = breakdown.tasks.filter(t => t.complexity === 'high').length;
    const mediumCount = breakdown.tasks.filter(t => t.complexity === 'medium').length;
    const lowCount = breakdown.tasks.filter(t => t.complexity === 'low').length;

    const instances: AgentInstance[] = [];

    // Spawn Claude instances (1 per high complexity task, max 3)
    const claudeInstances = Math.min(highCount, 3);
    for (let i = 0; i < claudeInstances; i++) {
      instances.push({
        id: `claude-${i}`,
        name: `Claude Code ${i + 1}`,
        client: this.claudeClient,
        complexity: 'high',
        taskCount: 0,
        workspaceId: `workspace-claude-${i}`,
      });
    }

    // Spawn Copilot instances (1 per 2 medium tasks, max 3)
    const copilotInstances = Math.min(Math.ceil(mediumCount / 2), 3);
    for (let i = 0; i < copilotInstances; i++) {
      instances.push({
        id: `copilot-${i}`,
        name: `Copilot ${i + 1}`,
        client: this.copilotClient,
        complexity: 'medium',
        taskCount: 0,
        workspaceId: `workspace-copilot-${i}`,
      });
    }

    // Spawn Amazon Q instances (1 per 3 low tasks, max 2)
    const qInstances = Math.min(Math.ceil(lowCount / 3), 2);
    for (let i = 0; i < qInstances; i++) {
      instances.push({
        id: `amazonq-${i}`,
        name: `Amazon Q ${i + 1}`,
        client: this.qClient,
        complexity: 'low',
        taskCount: 0,
        workspaceId: `workspace-q-${i}`,
      });
    }

    // Create isolated workspaces for each instance
    for (const instance of instances) {
      await this.createIsolatedWorkspace(sessionId, instance.workspaceId);
    }

    return instances;
  }

  /**
   * Execute tasks concurrently with Redis coordination
   */
  private async executeConcurrentTasks(
    sessionId: string,
    instances: AgentInstance[],
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<TaskResult[]> {

    const results: TaskResult[] = [];
    const taskQueue = `genesis:session:${sessionId}:tasks`;

    // Start all agent instances concurrently
    const instancePromises = instances.map(instance =>
      this.runAgentInstance(sessionId, instance, taskQueue, emitFeedback)
    );

    // Monitor progress
    const monitor = this.monitorProgress(sessionId, instances, emitFeedback);

    // Wait for all to complete
    const instanceResults = await Promise.all(instancePromises);
    monitor.stop();

    // Flatten results
    for (const instanceResult of instanceResults) {
      results.push(...instanceResult);
    }

    return results;
  }

  /**
   * Run a single agent instance (pulls tasks from Redis queue)
   */
  private async runAgentInstance(
    sessionId: string,
    instance: AgentInstance,
    taskQueue: string,
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<TaskResult[]> {

    const results: TaskResult[] = [];

    while (true) {
      // Pull next task matching complexity from queue
      const taskId = await this.pullNextTask(taskQueue, instance.complexity);

      if (!taskId) break; // No more tasks

      const taskKey = `genesis:task:${taskId}`;
      const task = await this.redisClient.hgetall(taskKey);

      // Mark task as in-progress
      await this.redisClient.hset(taskKey, {
        status: 'in-progress',
        assignedTo: instance.id,
        workspaceId: instance.workspaceId,
        startTime: Date.now(),
      });

      emitFeedback({
        id: uuidv4(),
        timestamp: Date.now(),
        type: 'info',
        content: `${instance.name} started: ${task.description}`,
        source: instance.name,
      });

      try {
        // Execute task in isolated workspace
        const result = await this.executeTask(instance, task);

        // Mark task as complete
        await this.redisClient.hset(taskKey, {
          status: 'completed',
          endTime: Date.now(),
          result: JSON.stringify(result),
        });

        emitFeedback({
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'success',
          content: `${instance.name} completed: ${task.description}`,
          source: instance.name,
          filesAffected: result.filesModified,
        });

        results.push(result);
      } catch (error) {
        // Mark task as failed
        await this.redisClient.hset(taskKey, {
          status: 'failed',
          error: error.message,
        });

        emitFeedback({
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'error',
          content: `${instance.name} failed: ${task.description} - ${error.message}`,
          source: instance.name,
        });
      }
    }

    return results;
  }

  /**
   * Claude validates all outputs and merges into main workspace
   */
  private async validateAndMerge(
    sessionId: string,
    results: TaskResult[],
    breakdown: WorkBreakdown,
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<MergedResult> {

    emitFeedback(this.createMessage('🔍 Claude reviewing code quality...'));

    // Ask Claude to review all generated code
    const reviewPrompt = `You are Genesis, the master orchestrator reviewing work from multiple AI agents.

ORIGINAL REQUEST:
${breakdown.analysis}

COMPLETED TASKS:
${results.map(r => `- ${r.taskDescription}: ${r.filesModified.join(', ')}`).join('\n')}

YOUR TASK:
1. Review all generated code for quality, consistency, and correctness
2. Check for integration issues between different agents' work
3. Identify any conflicts or inconsistencies
4. Suggest fixes if needed
5. Approve or request revisions

For each file, provide:
- Quality rating (excellent/good/needs-revision)
- Issues found (if any)
- Suggested fixes (if any)

OUTPUT FORMAT (JSON):
{
  "overallQuality": "good",
  "approvedFiles": ["src/auth.ts", ...],
  "needsRevision": [
    {
      "file": "src/api.ts",
      "issues": ["Missing error handling", "Type mismatches"],
      "suggestedFixes": ["Add try-catch", "Update interface"]
    }
  ],
  "integrationIssues": [],
  "recommendation": "approve" | "revise"
}`;

    const review = await this.mcpServer.callTool('review_code', {
      sessionId,
      results,
      prompt: reviewPrompt,
    });

    const reviewData = JSON.parse(review);

    if (reviewData.recommendation === 'revise') {
      emitFeedback(this.createMessage('⚠️ Claude identified issues, requesting revisions...'));

      // Queue revision tasks
      for (const revision of reviewData.needsRevision) {
        await this.queueRevisionTask(sessionId, revision);
      }

      // Recursively handle revisions
      // (simplified - in production would limit recursion depth)
      return await this.handleRevisions(sessionId, reviewData, emitFeedback);
    }

    // Merge all workspaces into main project
    emitFeedback(this.createMessage('🔄 Merging all changes into main project...'));

    const mergedFiles = await this.mergeWorkspaces(sessionId, results);

    return {
      success: true,
      filesModified: mergedFiles,
      quality: reviewData.overallQuality,
      sessionId,
    };
  }

  /**
   * Helper: Pull next task matching complexity from queue
   */
  private async pullNextTask(
    queueKey: string,
    complexity: 'high' | 'medium' | 'low'
  ): Promise<string | null> {

    // Get all pending tasks
    const tasks = await this.redisClient.zrevrange(queueKey, 0, -1);

    for (const taskId of tasks) {
      const task = await this.redisClient.hgetall(`genesis:task:${taskId}`);

      if (task.status === 'pending' && task.complexity === complexity) {
        // Remove from queue
        await this.redisClient.zrem(queueKey, taskId);
        return taskId;
      }
    }

    return null;
  }

  /**
   * Monitor overall progress and emit updates
   */
  private monitorProgress(
    sessionId: string,
    instances: AgentInstance[],
    emitFeedback: (message: ActivityMessage) => void
  ): { stop: () => void } {

    const intervalId = setInterval(async () => {
      const meta = await this.redisClient.hgetall(`genesis:session:${sessionId}:meta`);
      const completed = await this.getCompletedTaskCount(sessionId);
      const total = parseInt(meta.totalTasks);
      const progress = Math.round((completed / total) * 100);

      emitFeedback({
        id: uuidv4(),
        timestamp: Date.now(),
        type: 'info',
        content: `Overall progress: ${completed}/${total} tasks (${progress}%)`,
      });
    }, 5000); // Every 5 seconds

    return {
      stop: () => clearInterval(intervalId),
    };
  }
}
```

### 2. MCP Server for SPARC Methodology

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';

/**
 * MCP Server exposing SPARC methodology tools
 */
export class SPARCMCPServer {
  private server: Server;
  private projectService: any;
  private orchestrator: MasterOrchestrator;

  constructor(projectService: any, orchestrator: MasterOrchestrator) {
    this.projectService = projectService;
    this.orchestrator = orchestrator;

    this.server = new Server(
      {
        name: 'genesis-sparc',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupTools();
    this.setupHandlers();
  }

  private setupTools(): void {
    const tools: Tool[] = [
      {
        name: 'analyze_decompose',
        description: 'Analyze a user request and decompose it into subtasks for parallel execution',
        inputSchema: {
          type: 'object',
          properties: {
            project: {
              type: 'object',
              description: 'Current project context',
            },
            prompt: {
              type: 'string',
              description: 'User request to analyze',
            },
          },
          required: ['project', 'prompt'],
        },
      },
      {
        name: 'review_code',
        description: 'Review generated code for quality and consistency',
        inputSchema: {
          type: 'object',
          properties: {
            sessionId: {
              type: 'string',
              description: 'Session ID',
            },
            results: {
              type: 'array',
              description: 'Task results to review',
            },
            prompt: {
              type: 'string',
              description: 'Review instructions',
            },
          },
          required: ['sessionId', 'results', 'prompt'],
        },
      },
      {
        name: 'get_project_context',
        description: 'Get full context about a project including files, structure, and history',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
          },
          required: ['projectId'],
        },
      },
      {
        name: 'execute_sparc_phase',
        description: 'Execute a specific SPARC phase (Specification, Pseudocode, Architecture, Refinement, Completion)',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            phase: {
              type: 'string',
              enum: ['specification', 'pseudocode', 'architecture', 'refinement', 'completion'],
              description: 'SPARC phase to execute',
            },
          },
          required: ['projectId', 'phase'],
        },
      },
    ];

    // Register tools in server
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools,
    }));
  }

  private setupHandlers(): void {
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      switch (name) {
        case 'analyze_decompose':
          return await this.handleAnalyzeDecompose(args);

        case 'review_code':
          return await this.handleReviewCode(args);

        case 'get_project_context':
          return await this.handleGetProjectContext(args);

        case 'execute_sparc_phase':
          return await this.handleExecuteSPARCPhase(args);

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    });
  }

  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.log('✅ SPARC MCP Server running');
  }

  /**
   * Call an MCP tool (for internal use by orchestrator)
   */
  async callTool(toolName: string, args: any): Promise<string> {
    // This would use the MCP client to call back into the server
    // For now, directly call handlers
    switch (toolName) {
      case 'analyze_decompose':
        return await this.handleAnalyzeDecompose(args);
      case 'review_code':
        return await this.handleReviewCode(args);
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  private async handleAnalyzeDecompose(args: any): Promise<string> {
    // Use Claude to analyze and decompose
    // This is where Claude's intelligence comes in
    const { project, prompt } = args;

    // Build comprehensive prompt for Claude
    const analysisPrompt = this.buildAnalysisPrompt(project, prompt);

    // Call Claude API directly
    const response = await this.callClaude(analysisPrompt);

    return response;
  }

  private async handleReviewCode(args: any): Promise<string> {
    const { sessionId, results, prompt } = args;

    // Read all generated files
    const files = await this.readAllGeneratedFiles(sessionId, results);

    // Build review prompt with file contents
    const reviewPrompt = this.buildReviewPrompt(results, files, prompt);

    // Call Claude to review
    const response = await this.callClaude(reviewPrompt);

    return response;
  }

  private async callClaude(prompt: string): Promise<string> {
    // Use Anthropic SDK to call Claude
    const anthropic = new Anthropic({
      apiKey: config.anthropicApiKey,
    });

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const textContent = message.content.find(block => block.type === 'text');
    return textContent ? (textContent as any).text : '';
  }
}
```

### 3. Redis Coordination Schema

```typescript
/**
 * Redis key structure for coordination
 */

// Session metadata
Key: `genesis:session:{sessionId}:meta`
Type: Hash
Fields: {
  totalTasks: number,
  completedTasks: number,
  failedTasks: number,
  status: 'queued' | 'running' | 'completed' | 'failed',
  startTime: timestamp,
  endTime: timestamp,
}

// Task queue (sorted by priority)
Key: `genesis:session:{sessionId}:tasks`
Type: Sorted Set
Score: priority (3=high, 2=medium, 1=low)
Members: taskId[]

// Individual task
Key: `genesis:task:{taskId}`
Type: Hash
Fields: {
  sessionId: string,
  description: string,
  complexity: 'high' | 'medium' | 'low',
  files: JSON array of file paths,
  dependencies: JSON array of task IDs,
  status: 'pending' | 'in-progress' | 'completed' | 'failed',
  assignedTo: instance ID,
  workspaceId: string,
  startTime: timestamp,
  endTime: timestamp,
  result: JSON result data,
  error: string (if failed),
}

// Agent instance status
Key: `genesis:instance:{instanceId}`
Type: Hash
Fields: {
  name: string,
  complexity: 'high' | 'medium' | 'low',
  status: 'idle' | 'working' | 'completed',
  currentTask: taskId,
  completedTasks: number,
  workspaceId: string,
}

// Workspace file locks
Key: `genesis:workspace:{workspaceId}:locks`
Type: Hash
Fields: {
  [filePath]: instanceId (who has the lock),
}

// Pub/Sub channels for real-time updates
Channel: `genesis:session:{sessionId}:events`
Messages: {
  type: 'task:start' | 'task:complete' | 'task:fail' | 'progress',
  data: any,
}
```

### 4. Git Strategy (Feature Branches)

```typescript
export class GitService {
  /**
   * Git branching strategy for iterations
   */
  async handleIteration(
    projectPath: string,
    sessionId: string,
    userPrompt: string,
    filesModified: string[]
  ): Promise<void> {

    // Create feature branch for this iteration
    const branchName = `iteration/${sessionId}`;
    await this.createBranch(projectPath, branchName);

    // Stage and commit changes
    await this.stageFiles(projectPath, filesModified);
    await this.commit(projectPath, {
      message: `Apply iteration: ${userPrompt}`,
      prompt: userPrompt,
      sessionId,
      filesModified,
      timestamp: Date.now(),
    });

    // Merge back to main if validation passed
    await this.mergeBranch(projectPath, branchName, 'main');

    console.log(`✅ Iteration committed and merged to main`);
  }

  /**
   * Rollback to a specific iteration
   */
  async rollbackToIteration(
    projectPath: string,
    commitHash: string
  ): Promise<void> {

    // Create a new branch from the target commit
    const rollbackBranch = `rollback/${commitHash.substring(0, 7)}`;

    execSync(`git checkout -b ${rollbackBranch} ${commitHash}`, {
      cwd: projectPath,
    });

    // Merge into main (force)
    execSync('git checkout main', { cwd: projectPath });
    execSync(`git reset --hard ${commitHash}`, { cwd: projectPath });

    console.log(`✅ Rolled back to commit: ${commitHash}`);
  }
}
```

---

## Updated Frontend Components

### Orchestration Visualizer

```typescript
export const OrchestrationVisualizer: React.FC = () => {
  const [session, setSession] = useState<OrchestrationSession | null>(null);

  return (
    <div className="bg-base-100 border border-base-300 rounded p-4">
      <h3 className="font-bold mb-3">🧠 Claude Orchestration</h3>

      {/* Work Breakdown */}
      <div className="mb-4">
        <h4 className="text-sm font-semibold mb-2">Work Breakdown</h4>
        <div className="space-y-1">
          {session?.breakdown.tasks.map(task => (
            <div key={task.id} className="flex items-center gap-2 text-sm">
              <div className={`badge badge-xs ${
                task.complexity === 'high' ? 'badge-error' :
                task.complexity === 'medium' ? 'badge-warning' :
                'badge-success'
              }`}>
                {task.complexity}
              </div>
              <span className="flex-1">{task.description}</span>
              <TaskStatus status={task.status} />
            </div>
          ))}
        </div>
      </div>

      {/* Agent Instances */}
      <div className="mb-4">
        <h4 className="text-sm font-semibold mb-2">Active Agents</h4>
        <div className="grid grid-cols-3 gap-2">
          {session?.instances.map(instance => (
            <div key={instance.id} className="bg-base-200 rounded p-2">
              <div className="text-xs font-medium">{instance.name}</div>
              <div className="text-xs opacity-60">
                {instance.taskCount} tasks
              </div>
              <div className="w-full bg-base-300 rounded-full h-1 mt-1">
                <div
                  className="bg-primary h-1 rounded-full"
                  style={{ width: `${instance.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Progress */}
      <div>
        <h4 className="text-sm font-semibold mb-2">Overall Progress</h4>
        <div className="w-full bg-base-200 rounded-full h-4">
          <div
            className="bg-primary h-4 rounded-full flex items-center justify-center text-xs text-white"
            style={{ width: `${session?.progress || 0}%` }}
          >
            {session?.progress || 0}%
          </div>
        </div>
      </div>
    </div>
  );
};
```

---

## Implementation Phases (Updated)

### Phase 1: Redis Coordination + MCP Server (Week 1)

**Goal**: Foundation for multi-agent coordination

**Tasks**:
1. Install Redis and Redis client (`ioredis`)
2. Design Redis schema for task coordination
3. Create coordination service
4. Install MCP SDK (`@modelcontextprotocol/sdk`)
5. Create SPARC MCP Server
6. Implement `analyze_decompose` tool
7. Implement `review_code` tool
8. Create task queue management
9. Test Redis pub/sub for events
10. Document MCP tools

**Testing**:
- Redis connection works
- Can create task queues
- Can publish/subscribe to events
- MCP server starts correctly
- Tools callable from orchestrator

**Deliverables**:
- Working Redis coordination
- Functional MCP server

---

### Phase 2: Master Orchestrator (Week 2)

**Goal**: Claude-powered work decomposition and orchestration

**Tasks**:
1. Create MasterOrchestrator class
2. Implement `analyzeAndDecompose` with Claude
3. Implement complexity-based task assignment
4. Implement dynamic instance spawning
5. Create isolated workspace management
6. Implement `executeConcurrentTasks`
7. Implement `validateAndMerge` with Claude review
8. Add progress monitoring
9. Test with simple iteration
10. Test with complex iteration

**Testing**:
- Claude correctly decomposes work
- Tasks assigned by complexity
- Agents work concurrently
- Results merge correctly
- Quality validation works

**Deliverables**:
- Functional orchestrator
- Work decomposition working

---

### Phase 3: Multi-AI Client Integration (Week 3)

**Goal**: Integrate Copilot CLI and Amazon Q CLI

**Tasks**:
1. Create AIClient interface
2. Refactor ClaudeCodeClient to implement AIClient
3. Implement CopilotClient
4. Implement QClient
5. Add availability checks for all clients
6. Create isolated workspace per agent
7. Implement task execution in workspaces
8. Test each client individually
9. Test concurrent execution
10. Handle failures gracefully

**Testing**:
- All 3 clients detected
- Each can execute tasks
- Work in isolated workspaces
- No file conflicts
- Failures handled

**Deliverables**:
- 3 working AI clients
- Concurrent task execution

---

### Phase 4: Git Integration (Week 4)

**Goal**: Full version control with rollback

**Tasks**:
1. Enhance GitService with branch strategy
2. Create feature branch per iteration
3. Commit after merge validation
4. Implement rollback to any commit
5. Add git history API
6. Create GitHistory UI component
7. Add diff viewing
8. Test rollback + container rebuild
9. Document git workflow
10. Add git status to project view

**Testing**:
- Feature branches created
- Commits include metadata
- Rollback works correctly
- History displays properly
- Diff viewing functional

**Deliverables**:
- Full git integration
- Rollback capability

---

### Phase 5: File Tree + Code Editor + OrbStack (Week 5)

**Goal**: IDE interface with containerization

**Tasks**:
1. Install @codeium/react-code-editor
2. Create FileTree component
3. Create CodeEditor component
4. Add FileService
5. Install dockerode
6. Create OrbStackService
7. Implement Dockerfile generation
8. Add container build/start/stop
9. Create DockerPreview component
10. Integrate all in ProjectDetailPage

**Testing**:
- File tree works
- Code editor functional
- OrbStack builds images
- Containers run correctly
- Preview shows app

**Deliverables**:
- Working IDE interface
- Working containerization

---

### Phase 6: UI Polish + Mobile + Production (Week 6)

**Goal**: Production-ready polish

**Tasks**:
1. Create OrchestrationVisualizer component
2. Add resizable panes
3. Mobile-optimized layout (activity feed only)
4. Add loading states everywhere
5. Add error boundaries
6. Implement rate limiting
7. Add usage tracking
8. Security hardening
9. Performance optimization
10. Comprehensive documentation

**Testing**:
- UI smooth and polished
- Mobile works well
- No memory leaks
- Security validated
- Performance acceptable

**Deliverables**:
- Production-ready application

---

## Updated System Requirements

### Backend Dependencies

```json
{
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.19.1",
    "@anthropic-ai/sdk": "latest",
    "ioredis": "^5.3.2",
    "dockerode": "^4.0.8",
    "express": "^4.18.2",
    "socket.io": "^4.6.1",
    "level": "^8.0.0"
  }
}
```

### Infrastructure Requirements

- **Redis**: Version 7+ running locally or remote
- **OrbStack**: Latest version on macOS
- **Git**: Version 2.30+
- **Claude Code CLI**: Latest version
- **GitHub Copilot CLI**: Latest version (`gh extension install github/gh-copilot`)
- **Amazon Q CLI**: Latest version (`brew install amazon-q`)

---

## Cost Analysis (Updated)

### Per-Project Generation

**Work Decomposition (Claude)**:
- ~1000 tokens to analyze and decompose
- Cost: ~$0.03

**Task Execution**:
- High complexity tasks → Claude Code (~2000 tokens each)
- Medium complexity → Copilot (included in subscription)
- Low complexity → Amazon Q (free tier)
- Estimated: 3 high + 5 medium + 7 low tasks
- Cost: ~$0.20 for Claude tasks

**Quality Review (Claude)**:
- ~1500 tokens to review all work
- Cost: ~$0.05

**Total per project**: ~$0.28 + subscriptions

### Per-Iteration

**Work Decomposition**: ~$0.02
**Task Execution**: ~$0.05 (most work done by Copilot/Q)
**Quality Review**: ~$0.03

**Total per iteration**: ~$0.10

**Savings**: 60-70% cost reduction vs all-Claude approach

---

## Key Innovations

1. **Claude as Intelligent Orchestrator**: Not just another worker, Claude coordinates and validates all work

2. **Dynamic Instance Spawning**: System decides optimal number of agents based on workload

3. **Complexity-Based Assignment**: Smart routing ensures efficient resource usage

4. **Redis Coordination**: Real-time task queue prevents conflicts and enables true parallelism

5. **MCP Protocol**: Standardized interface for SPARC methodology

6. **Git-Based Rollback**: Every iteration is a checkpoint

7. **Quality Gates**: Claude validates before merge

---

## Success Metrics

- ✅ Can decompose complex requests into 5-15 subtasks
- ✅ Spawn 2-8 concurrent agent instances dynamically
- ✅ Complete iterations 2-3x faster than single-agent
- ✅ Maintain 95%+ code quality (Claude validation)
- ✅ Zero file conflicts via Redis coordination
- ✅ Rollback to any iteration in <5 seconds

---

## Questions for Final Confirmation

1. **Redis Hosting**: Run Redis locally or use managed service (Redis Cloud, AWS ElastiCache)?

2. **MCP Exposure**: Should we expose the SPARC MCP server to external Claude Desktop clients, or keep it internal only?

3. **Instance Limits**: What's the maximum number of concurrent agent instances we should allow? (Current plan: 3 Claude + 3 Copilot + 2 Q = 8 max)

4. **Quality Threshold**: If Claude's quality review rates work below a certain threshold, should we auto-reject or let user decide?

5. **Workspace Cleanup**: When should we clean up isolated workspaces? (Immediately after merge, after 24h, user-triggered)

---

## Conclusion

This architecture transforms Genesis into a **true multi-agent orchestration system** where:

- Claude acts as the intelligent brain, decomposing and coordinating
- Multiple AI agents work on different pieces concurrently
- Redis ensures no conflicts and enables real-time coordination
- MCP provides standardized protocol for SPARC methodology
- Git enables easy rollback to any iteration
- OrbStack provides fast containerization

**Complexity**: Very High (Orchestration + Multi-AI + Redis + MCP + Git + Docker)
**Timeline**: 6 weeks for full implementation
**Impact**: 2-3x faster development, 60-70% cost reduction, enterprise-grade coordination

Ready to begin implementation!
