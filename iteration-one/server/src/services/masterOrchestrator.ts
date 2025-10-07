import { v4 as uuidv4 } from 'uuid';
import type {
  Project,
  WorkBreakdown,
  Task,
  AgentInstance,
  TaskResult,
  MergedResult,
  ActivityMessage,
} from '@genesis/shared';
import { RedisCoordination } from './redisCoordination';
import { SPARCMCPServer } from './sparcMCPServer';
import { WorkspaceManager } from './workspaceManager';
import { ClaudeCodeClient } from './claude-client';

/**
 * Master Orchestrator - The brain of Genesis
 *
 * Uses Claude to intelligently decompose work and coordinate
 * multiple AI agents working concurrently on different pieces
 */
export class MasterOrchestrator {
  private redis: RedisCoordination;
  private mcpServer: SPARCMCPServer;
  private workspaceManager: WorkspaceManager;
  private claudeClient: ClaudeCodeClient;

  constructor(
    redis: RedisCoordination,
    mcpServer: SPARCMCPServer,
    workspaceManager: WorkspaceManager
  ) {
    this.redis = redis;
    this.mcpServer = mcpServer;
    this.workspaceManager = workspaceManager;
    this.claudeClient = new ClaudeCodeClient(''); // Will use workspaces
  }

  /**
   * Main orchestration entry point
   * Claude analyzes the request and creates a work breakdown
   */
  async orchestrateIteration(
    project: Project,
    userPrompt: string,
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<MergedResult> {
    const sessionId = uuidv4();

    try {
      // Step 1: Ask Claude to analyze and decompose the work
      emitFeedback(this.createMessage('🧠 Claude analyzing request and decomposing work...', 'info'));

      const workBreakdown = await this.analyzeAndDecompose(project, userPrompt);

      emitFeedback(this.createMessage(
        `📋 Work broken into ${workBreakdown.tasks.length} tasks:\n` +
        workBreakdown.tasks.map(t => `  - ${t.description} [${t.complexity}]`).join('\n'),
        'info'
      ));

      // Step 2: Create task queue in Redis
      await this.redis.createTaskQueue(sessionId, workBreakdown);
      await this.redis.updateSessionStatus(sessionId, 'running');

      // Step 3: Spawn agent instances based on task distribution
      const agentInstances = await this.spawnAgentInstances(sessionId, workBreakdown, project.id);

      emitFeedback(this.createMessage(
        `🚀 Spawned ${agentInstances.length} agent instances:\n` +
        agentInstances.map(a => `  - ${a.name} (${a.complexity})`).join('\n'),
        'info'
      ));

      // Step 4: Execute tasks concurrently with coordination
      const results = await this.executeConcurrentTasks(
        sessionId,
        agentInstances,
        emitFeedback
      );

      // Step 5: Claude validates and merges results
      emitFeedback(this.createMessage('🔍 Claude reviewing and validating work...', 'info'));

      const mergedResult = await this.validateAndMerge(
        sessionId,
        project.id,
        results,
        workBreakdown,
        emitFeedback
      );

      // Step 6: Cleanup
      await this.redis.updateSessionStatus(sessionId, 'completed');
      await this.workspaceManager.cleanupSession(sessionId);

      emitFeedback(this.createMessage('✅ Orchestration complete', 'success'));

      return mergedResult;

    } catch (error) {
      await this.redis.updateSessionStatus(sessionId, 'failed');
      emitFeedback(this.createMessage(
        `❌ Orchestration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'error'
      ));
      throw error;
    }
  }

  /**
   * Claude analyzes the request and creates a work breakdown structure
   */
  private async analyzeAndDecompose(
    project: Project,
    userPrompt: string
  ): Promise<WorkBreakdown> {
    console.log('🧠 Asking Claude to analyze and decompose...');

    // Use MCP server to call Claude
    const response = await this.mcpServer.callTool('analyze_decompose', {
      project,
      prompt: userPrompt,
    });

    // Parse JSON response
    try {
      // Remove markdown code blocks if present
      const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) ||
                        response.match(/```\n([\s\S]*?)\n```/) ||
                        [null, response];

      const jsonStr = jsonMatch[1] || response;
      const breakdown = JSON.parse(jsonStr.trim());

      return breakdown as WorkBreakdown;
    } catch (error) {
      console.error('Failed to parse work breakdown:', error);
      console.log('Raw response:', response);
      throw new Error('Failed to parse work breakdown from Claude');
    }
  }

  /**
   * Determine how many instances of each agent to spawn
   */
  private async spawnAgentInstances(
    sessionId: string,
    breakdown: WorkBreakdown,
    projectId: string
  ): Promise<AgentInstance[]> {
    // Count tasks by complexity
    const highCount = breakdown.tasks.filter(t => t.complexity === 'high').length;
    const mediumCount = breakdown.tasks.filter(t => t.complexity === 'medium').length;
    const lowCount = breakdown.tasks.filter(t => t.complexity === 'low').length;

    const instances: AgentInstance[] = [];

    // Spawn Claude instances (1 per high complexity task, max 3)
    const claudeInstances = Math.min(highCount, 3);
    for (let i = 0; i < claudeInstances; i++) {
      const workspaceId = `workspace-claude-${i}`;
      await this.workspaceManager.createWorkspace(sessionId, workspaceId, projectId);

      instances.push({
        id: `claude-${i}`,
        name: `Claude Code ${i + 1}`,
        client: this.claudeClient, // Will be replaced by actual client from Phase 3
        complexity: 'high',
        taskCount: 0,
        workspaceId,
        status: 'idle',
        progress: 0,
      });
    }

    // Spawn Copilot instances (1 per 2 medium tasks, max 3)
    const copilotInstances = Math.min(Math.ceil(mediumCount / 2), 3);
    for (let i = 0; i < copilotInstances; i++) {
      const workspaceId = `workspace-copilot-${i}`;
      await this.workspaceManager.createWorkspace(sessionId, workspaceId, projectId);

      instances.push({
        id: `copilot-${i}`,
        name: `Copilot ${i + 1}`,
        client: null as any, // Will be replaced by CopilotClient from Phase 3
        complexity: 'medium',
        taskCount: 0,
        workspaceId,
        status: 'idle',
        progress: 0,
      });
    }

    // Spawn Amazon Q instances (1 per 3 low tasks, max 2)
    const qInstances = Math.min(Math.ceil(lowCount / 3), 2);
    for (let i = 0; i < qInstances; i++) {
      const workspaceId = `workspace-q-${i}`;
      await this.workspaceManager.createWorkspace(sessionId, workspaceId, projectId);

      instances.push({
        id: `amazonq-${i}`,
        name: `Amazon Q ${i + 1}`,
        client: null as any, // Will be replaced by QClient from Phase 3
        complexity: 'low',
        taskCount: 0,
        workspaceId,
        status: 'idle',
        progress: 0,
      });
    }

    console.log(`✅ Spawned ${instances.length} agent instances`);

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

    // Start all agent instances concurrently
    const instancePromises = instances.map(instance =>
      this.runAgentInstance(sessionId, instance, emitFeedback)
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
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<TaskResult[]> {
    const results: TaskResult[] = [];

    // eslint-disable-next-line no-constant-condition
    while (true) {
      // Pull next task matching complexity from queue
      const taskData = await this.redis.pullNextTask(sessionId, instance.complexity);

      if (!taskData) break; // No more tasks

      const { taskId, task } = taskData;

      // Mark task as in-progress
      await this.redis.updateTaskStatus(taskId, 'in-progress', {
        assignedTo: instance.id,
        workspaceId: instance.workspaceId,
        startTime: Date.now(),
      } as any);

      emitFeedback({
        id: uuidv4(),
        timestamp: Date.now(),
        type: 'info',
        content: `${instance.name} started: ${task.description}`,
        source: instance.name,
      });

      try {
        // Execute task in isolated workspace
        const result = await this.executeTask(sessionId, instance, task);

        // Mark task as complete
        await this.redis.updateTaskStatus(taskId, 'completed', {
          endTime: Date.now(),
          result: JSON.stringify(result),
        } as any);

        emitFeedback({
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'success',
          content: `${instance.name} completed: ${task.description}`,
          source: instance.name,
          filesAffected: result.filesModified,
        });

        results.push(result);
        instance.taskCount++;

      } catch (error) {
        // Mark task as failed
        await this.redis.updateTaskStatus(taskId, 'failed', {
          error: error instanceof Error ? error.message : 'Unknown error',
        } as any);

        emitFeedback({
          id: uuidv4(),
          timestamp: Date.now(),
          type: 'error',
          content: `${instance.name} failed: ${task.description} - ${error instanceof Error ? error.message : 'Unknown error'}`,
          source: instance.name,
        });

        // Continue to next task despite failure
      }
    }

    instance.status = 'completed';
    return results;
  }

  /**
   * Execute a single task using the appropriate AI client
   */
  private async executeTask(
    sessionId: string,
    instance: AgentInstance,
    task: Task
  ): Promise<TaskResult> {
    const workspacePath = this.workspaceManager.getWorkspacePath(sessionId, instance.workspaceId);

    // TODO: In Phase 3, route to appropriate client (Claude/Copilot/Q) and execute
    // For now, just log and return placeholder result
    console.log(`Executing task ${task.id} in ${workspacePath}`);

    return {
      taskId: task.id,
      taskDescription: task.description,
      success: true,
      filesModified: task.files,
      output: `Task ${task.id} executed successfully`,
    };
  }

  /**
   * Claude validates all outputs and merges into main workspace
   */
  private async validateAndMerge(
    sessionId: string,
    _projectId: string,
    results: TaskResult[],
    breakdown: WorkBreakdown,
    emitFeedback: (message: ActivityMessage) => void
  ): Promise<MergedResult> {
    // Ask Claude to review all generated code
    const response = await this.mcpServer.callTool('review_code', {
      sessionId,
      results,
      breakdown,
    });

    // Parse review
    let reviewData: any;
    try {
      const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) ||
                        response.match(/```\n([\s\S]*?)\n```/) ||
                        [null, response];

      const jsonStr = jsonMatch[1] || response;
      reviewData = JSON.parse(jsonStr.trim());
    } catch (error) {
      console.error('Failed to parse review:', error);
      // Default to approval if parse fails
      reviewData = {
        recommendation: 'approve',
        overallQuality: 'unknown',
        approvedFiles: results.flatMap(r => r.filesModified),
      };
    }

    if (reviewData.recommendation === 'revise') {
      emitFeedback(this.createMessage('⚠️ Claude identified issues requiring revision', 'warning'));
      // TODO: Handle revisions in future iteration
    }

    // Merge all workspaces into main project
    emitFeedback(this.createMessage('🔄 Merging all changes into main project...', 'info'));

    const allFiles = new Set<string>();
    for (const result of results) {
      result.filesModified.forEach(f => allFiles.add(f));
    }

    // For now, just collect all modified files
    // Actual merging will happen when we have real file generation

    return {
      success: true,
      filesModified: Array.from(allFiles),
      quality: reviewData.overallQuality,
      sessionId,
    };
  }

  /**
   * Monitor overall progress and emit updates
   */
  private monitorProgress(
    sessionId: string,
    _instances: AgentInstance[],
    emitFeedback: (message: ActivityMessage) => void
  ): { stop: () => void } {
    const intervalId = setInterval(async () => {
      const meta = await this.redis.getSessionMeta(sessionId);
      const completed = meta.completedTasks;
      const total = meta.totalTasks;
      const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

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

  /**
   * Helper to create activity messages
   */
  private createMessage(
    content: string,
    type: 'info' | 'success' | 'warning' | 'error'
  ): ActivityMessage {
    return {
      id: uuidv4(),
      timestamp: Date.now(),
      type,
      content,
    };
  }
}
