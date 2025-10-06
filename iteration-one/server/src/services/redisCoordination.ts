import Redis from 'ioredis';
import { config } from '../config';
import type {
  WorkBreakdown,
  Task,
  TaskStatus,
  RedisTaskData,
  RedisSessionMeta,
  TaskComplexity,
} from '@genesis/shared';

/**
 * Redis-based coordination service for multi-agent task management
 */
export class RedisCoordination {
  private redis: Redis;
  private pubsub: Redis;

  constructor() {
    this.redis = new Redis({
      host: config.redisHost,
      port: config.redisPort,
      password: config.redisPassword,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    // Separate connection for pub/sub
    this.pubsub = new Redis({
      host: config.redisHost,
      port: config.redisPort,
      password: config.redisPassword,
    });

    this.redis.on('error', (err) => {
      console.error('❌ Redis connection error:', err);
    });

    this.redis.on('connect', () => {
      console.log('✅ Connected to Redis');
    });
  }

  /**
   * Create task queue for a session
   */
  async createTaskQueue(
    sessionId: string,
    breakdown: WorkBreakdown
  ): Promise<void> {
    const taskQueue = `genesis:session:${sessionId}:tasks`;

    // Store session metadata
    await this.redis.hset(`genesis:session:${sessionId}:meta`, {
      totalTasks: breakdown.tasks.length,
      completedTasks: 0,
      failedTasks: 0,
      status: 'queued',
      startTime: Date.now(),
    });

    // Queue each task
    for (const task of breakdown.tasks) {
      const taskKey = `genesis:task:${task.id}`;

      const taskData: RedisTaskData = {
        sessionId,
        description: task.description,
        complexity: task.complexity,
        files: JSON.stringify(task.files),
        dependencies: JSON.stringify(task.dependencies),
        status: 'pending',
        assignedTo: null,
        workspaceId: null,
      };

      await this.redis.hset(taskKey, taskData as any);

      // Add to priority queue (high complexity = higher priority)
      const priority =
        task.complexity === 'high' ? 3 :
        task.complexity === 'medium' ? 2 : 1;

      await this.redis.zadd(taskQueue, priority, task.id);
    }

    console.log(`✅ Created task queue for session ${sessionId} with ${breakdown.tasks.length} tasks`);
  }

  /**
   * Pull next task matching complexity from queue
   */
  async pullNextTask(
    sessionId: string,
    complexity: TaskComplexity
  ): Promise<{ taskId: string; task: Task } | null> {
    const queueKey = `genesis:session:${sessionId}:tasks`;

    // Get all pending tasks (highest priority first)
    const taskIds = await this.redis.zrevrange(queueKey, 0, -1);

    for (const taskId of taskIds) {
      const taskKey = `genesis:task:${taskId}`;
      const taskData = await this.redis.hgetall(taskKey);

      if (taskData.status === 'pending' && taskData.complexity === complexity) {
        // Remove from queue
        await this.redis.zrem(queueKey, taskId);

        // Parse task data
        const task: Task = {
          id: taskId,
          description: taskData.description,
          complexity: taskData.complexity as TaskComplexity,
          files: JSON.parse(taskData.files),
          dependencies: JSON.parse(taskData.dependencies),
          estimatedLoc: 0,
          status: 'pending',
        };

        return { taskId, task };
      }
    }

    return null;
  }

  /**
   * Update task status
   */
  async updateTaskStatus(
    taskId: string,
    status: TaskStatus,
    updates: Partial<RedisTaskData> = {}
  ): Promise<void> {
    const taskKey = `genesis:task:${taskId}`;

    await this.redis.hset(taskKey, {
      status,
      ...updates,
    });

    // If task completed or failed, update session counters
    if (status === 'completed' || status === 'failed') {
      const taskData = await this.redis.hgetall(taskKey);
      const sessionKey = `genesis:session:${taskData.sessionId}:meta`;

      if (status === 'completed') {
        await this.redis.hincrby(sessionKey, 'completedTasks', 1);
      } else {
        await this.redis.hincrby(sessionKey, 'failedTasks', 1);
      }
    }
  }

  /**
   * Get session metadata
   */
  async getSessionMeta(sessionId: string): Promise<RedisSessionMeta> {
    const meta = await this.redis.hgetall(`genesis:session:${sessionId}:meta`);

    return {
      totalTasks: parseInt(meta.totalTasks) || 0,
      completedTasks: parseInt(meta.completedTasks) || 0,
      failedTasks: parseInt(meta.failedTasks) || 0,
      status: meta.status as any,
      startTime: parseInt(meta.startTime),
      endTime: meta.endTime ? parseInt(meta.endTime) : undefined,
    };
  }

  /**
   * Update session status
   */
  async updateSessionStatus(
    sessionId: string,
    status: 'queued' | 'running' | 'completed' | 'failed'
  ): Promise<void> {
    await this.redis.hset(`genesis:session:${sessionId}:meta`, {
      status,
      ...(status === 'completed' || status === 'failed' ? { endTime: Date.now() } : {}),
    });
  }

  /**
   * Publish event to session channel
   */
  async publishEvent(sessionId: string, event: any): Promise<void> {
    await this.pubsub.publish(
      `genesis:session:${sessionId}:events`,
      JSON.stringify(event)
    );
  }

  /**
   * Subscribe to session events
   */
  async subscribeToSession(
    sessionId: string,
    callback: (event: any) => void
  ): Promise<void> {
    await this.pubsub.subscribe(`genesis:session:${sessionId}:events`);

    this.pubsub.on('message', (channel, message) => {
      if (channel === `genesis:session:${sessionId}:events`) {
        callback(JSON.parse(message));
      }
    });
  }

  /**
   * Create workspace lock for a file
   */
  async lockFile(
    workspaceId: string,
    filePath: string,
    instanceId: string
  ): Promise<boolean> {
    const lockKey = `genesis:workspace:${workspaceId}:locks`;
    const existingLock = await this.redis.hget(lockKey, filePath);

    if (existingLock && existingLock !== instanceId) {
      return false; // File already locked by another instance
    }

    await this.redis.hset(lockKey, filePath, instanceId);
    return true;
  }

  /**
   * Release file lock
   */
  async unlockFile(workspaceId: string, filePath: string): Promise<void> {
    const lockKey = `genesis:workspace:${workspaceId}:locks`;
    await this.redis.hdel(lockKey, filePath);
  }

  /**
   * Clean up session data
   */
  async cleanupSession(sessionId: string): Promise<void> {
    const pattern = `genesis:*${sessionId}*`;
    const keys = await this.redis.keys(pattern);

    if (keys.length > 0) {
      await this.redis.del(...keys);
    }

    console.log(`🗑️  Cleaned up session ${sessionId}`);
  }

  /**
   * Get all tasks for a session
   */
  async getAllTasks(sessionId: string): Promise<Task[]> {
    const queueKey = `genesis:session:${sessionId}:tasks`;
    const taskIds = await this.redis.zrevrange(queueKey, 0, -1);

    const tasks: Task[] = [];

    for (const taskId of taskIds) {
      const taskData = await this.redis.hgetall(`genesis:task:${taskId}`);

      tasks.push({
        id: taskId,
        description: taskData.description,
        complexity: taskData.complexity as TaskComplexity,
        files: JSON.parse(taskData.files),
        dependencies: JSON.parse(taskData.dependencies),
        estimatedLoc: 0,
        status: taskData.status as TaskStatus,
        assignedTo: taskData.assignedTo || undefined,
        workspaceId: taskData.workspaceId || undefined,
      });
    }

    return tasks;
  }

  /**
   * Close Redis connections
   */
  async close(): Promise<void> {
    await this.redis.quit();
    await this.pubsub.quit();
    console.log('👋 Redis connections closed');
  }
}
