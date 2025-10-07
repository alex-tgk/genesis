import { RedisCoordination } from '../redisCoordination';
import Redis from 'ioredis';
import type { WorkBreakdown, TaskComplexity, TaskStatus } from '@genesis/shared';

// Mock ioredis
jest.mock('ioredis');
jest.mock('../../config', () => ({
  config: {
    redisHost: 'localhost',
    redisPort: 6379,
    redisPassword: undefined,
  },
}));

describe('RedisCoordination', () => {
  let redisCoordination: RedisCoordination;
  let mockRedis: jest.Mocked<Redis>;
  let mockPubsub: jest.Mocked<Redis>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create mock Redis instances
    mockRedis = {
      hset: jest.fn().mockResolvedValue('OK'),
      hgetall: jest.fn(),
      zadd: jest.fn().mockResolvedValue(1),
      zrevrange: jest.fn(),
      zrem: jest.fn().mockResolvedValue(1),
      hincrby: jest.fn().mockResolvedValue(1),
      publish: jest.fn().mockResolvedValue(1),
      subscribe: jest.fn().mockResolvedValue(1),
      hget: jest.fn(),
      hdel: jest.fn().mockResolvedValue(1),
      scan: jest.fn(),
      del: jest.fn().mockResolvedValue(1),
      quit: jest.fn().mockResolvedValue('OK'),
      on: jest.fn(),
      off: jest.fn(),
      unsubscribe: jest.fn().mockResolvedValue(1),
    } as any;

    mockPubsub = {
      publish: jest.fn().mockResolvedValue(1),
      subscribe: jest.fn().mockResolvedValue(1),
      on: jest.fn(),
      off: jest.fn(),
      unsubscribe: jest.fn().mockResolvedValue(1),
      quit: jest.fn().mockResolvedValue('OK'),
    } as any;

    // Mock the Redis constructor to return different instances
    let callCount = 0;
    (Redis as unknown as jest.Mock).mockImplementation(() => {
      callCount++;
      // First call is redis, second is pubsub
      return callCount === 1 ? mockRedis : mockPubsub;
    });

    redisCoordination = new RedisCoordination();
  });

  afterEach(async () => {
    await redisCoordination.close();
  });

  describe('createTaskQueue', () => {
    it('should create a task queue with proper metadata', async () => {
      const sessionId = 'test-session-1';
      const breakdown: WorkBreakdown = {
        analysis: 'Test analysis',
        tasks: [
          {
            id: 'task-1',
            description: 'Create auth service',
            files: ['src/auth.ts'],
            complexity: 'high',
            dependencies: [],
            estimatedLoc: 100,
          },
          {
            id: 'task-2',
            description: 'Add login endpoint',
            files: ['src/routes/auth.ts'],
            complexity: 'medium',
            dependencies: ['task-1'],
            estimatedLoc: 50,
          },
        ],
        totalEstimatedTime: '15 minutes',
        parallelizable: true,
      };

      await redisCoordination.createTaskQueue(sessionId, breakdown);

      // Verify session metadata was created
      expect(mockRedis.hset).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:meta`,
        expect.objectContaining({
          totalTasks: 2,
          completedTasks: 0,
          failedTasks: 0,
          status: 'queued',
        })
      );

      // Verify each task was stored
      expect(mockRedis.hset).toHaveBeenCalledWith(
        'genesis:task:task-1',
        expect.objectContaining({
          sessionId,
          description: 'Create auth service',
          complexity: 'high',
          status: 'pending',
        })
      );

      // Verify tasks were added to priority queue (high = 3, medium = 2)
      expect(mockRedis.zadd).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:tasks`,
        3,
        'task-1'
      );
      expect(mockRedis.zadd).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:tasks`,
        2,
        'task-2'
      );
    });

    it('should assign correct priority based on complexity', async () => {
      const sessionId = 'test-session-2';
      const breakdown: WorkBreakdown = {
        analysis: 'Test',
        tasks: [
          {
            id: 'low-task',
            description: 'Low priority task',
            files: [],
            complexity: 'low',
            dependencies: [],
            estimatedLoc: 10,
          },
        ],
        totalEstimatedTime: '5 minutes',
        parallelizable: true,
      };

      await redisCoordination.createTaskQueue(sessionId, breakdown);

      // Low complexity should get priority 1
      expect(mockRedis.zadd).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:tasks`,
        1,
        'low-task'
      );
    });
  });

  describe('pullNextTask', () => {
    it('should pull a task matching the requested complexity', async () => {
      const sessionId = 'test-session-3';
      const complexity: TaskComplexity = 'high';

      // Mock zrevrange to return task IDs
      mockRedis.zrevrange.mockResolvedValue(['task-1', 'task-2']);

      // Mock hgetall for first task (high complexity, pending)
      mockRedis.hgetall
        .mockResolvedValueOnce({
          sessionId,
          description: 'High complexity task',
          complexity: 'high',
          files: '["src/auth.ts"]',
          dependencies: '[]',
          status: 'pending',
          assignedTo: null,
          workspaceId: null,
        } as any)
        .mockResolvedValueOnce({
          sessionId,
          description: 'Medium complexity task',
          complexity: 'medium',
          files: '[]',
          dependencies: '[]',
          status: 'pending',
        } as any);

      const result = await redisCoordination.pullNextTask(sessionId, complexity);

      expect(result).not.toBeNull();
      expect(result?.taskId).toBe('task-1');
      expect(result?.task.complexity).toBe('high');
      expect(result?.task.files).toEqual(['src/auth.ts']);

      // Verify task was removed from queue
      expect(mockRedis.zrem).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:tasks`,
        'task-1'
      );
    });

    it('should return null if no matching task is found', async () => {
      const sessionId = 'test-session-4';
      const complexity: TaskComplexity = 'high';

      mockRedis.zrevrange.mockResolvedValue(['task-1']);
      mockRedis.hgetall.mockResolvedValue({
        complexity: 'low',
        status: 'pending',
      } as any);

      const result = await redisCoordination.pullNextTask(sessionId, complexity);

      expect(result).toBeNull();
      expect(mockRedis.zrem).not.toHaveBeenCalled();
    });

    it('should skip tasks that are not pending', async () => {
      const sessionId = 'test-session-5';
      const complexity: TaskComplexity = 'medium';

      mockRedis.zrevrange.mockResolvedValue(['task-1', 'task-2']);
      mockRedis.hgetall
        .mockResolvedValueOnce({
          complexity: 'medium',
          status: 'completed',
        } as any)
        .mockResolvedValueOnce({
          sessionId,
          description: 'Available task',
          complexity: 'medium',
          files: '[]',
          dependencies: '[]',
          status: 'pending',
        } as any);

      const result = await redisCoordination.pullNextTask(sessionId, complexity);

      expect(result?.taskId).toBe('task-2');
    });
  });

  describe('updateTaskStatus', () => {
    it('should update task status and increment session counters on completion', async () => {
      const taskId = 'task-1';
      const status: TaskStatus = 'completed';

      mockRedis.hgetall.mockResolvedValue({
        sessionId: 'test-session-6',
      } as any);

      await redisCoordination.updateTaskStatus(taskId, status);

      expect(mockRedis.hset).toHaveBeenCalledWith(`genesis:task:${taskId}`, {
        status,
      });

      expect(mockRedis.hincrby).toHaveBeenCalledWith(
        'genesis:session:test-session-6:meta',
        'completedTasks',
        1
      );
    });

    it('should increment failedTasks counter when task fails', async () => {
      const taskId = 'task-2';
      const status: TaskStatus = 'failed';

      mockRedis.hgetall.mockResolvedValue({
        sessionId: 'test-session-7',
      } as any);

      await redisCoordination.updateTaskStatus(taskId, status);

      expect(mockRedis.hincrby).toHaveBeenCalledWith(
        'genesis:session:test-session-7:meta',
        'failedTasks',
        1
      );
    });

    it('should accept additional updates', async () => {
      const taskId = 'task-3';
      const status: TaskStatus = 'in-progress';
      const updates = {
        assignedTo: 'claude-instance-1',
        workspaceId: 'workspace-1',
      };

      mockRedis.hgetall.mockResolvedValue({
        sessionId: 'test-session-8',
      } as any);

      await redisCoordination.updateTaskStatus(taskId, status, updates);

      expect(mockRedis.hset).toHaveBeenCalledWith(`genesis:task:${taskId}`, {
        status,
        ...updates,
      });
    });
  });

  describe('getSessionMeta', () => {
    it('should retrieve and parse session metadata', async () => {
      const sessionId = 'test-session-9';

      mockRedis.hgetall.mockResolvedValue({
        totalTasks: '10',
        completedTasks: '5',
        failedTasks: '1',
        status: 'running',
        startTime: '1234567890',
      } as any);

      const meta = await redisCoordination.getSessionMeta(sessionId);

      expect(meta).toEqual({
        totalTasks: 10,
        completedTasks: 5,
        failedTasks: 1,
        status: 'running',
        startTime: 1234567890,
        endTime: undefined,
      });
    });

    it('should include endTime when present', async () => {
      const sessionId = 'test-session-10';

      mockRedis.hgetall.mockResolvedValue({
        totalTasks: '5',
        completedTasks: '5',
        failedTasks: '0',
        status: 'completed',
        startTime: '1234567890',
        endTime: '1234567999',
      } as any);

      const meta = await redisCoordination.getSessionMeta(sessionId);

      expect(meta.endTime).toBe(1234567999);
    });
  });

  describe('updateSessionStatus', () => {
    it('should update session status', async () => {
      const sessionId = 'test-session-11';

      await redisCoordination.updateSessionStatus(sessionId, 'running');

      expect(mockRedis.hset).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:meta`,
        { status: 'running' }
      );
    });

    it('should add endTime when completing or failing', async () => {
      const sessionId = 'test-session-12';

      await redisCoordination.updateSessionStatus(sessionId, 'completed');

      expect(mockRedis.hset).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:meta`,
        expect.objectContaining({
          status: 'completed',
          endTime: expect.any(Number),
        })
      );
    });
  });

  describe('file locking', () => {
    it('should successfully lock an unlocked file', async () => {
      const workspaceId = 'workspace-1';
      const filePath = 'src/auth.ts';
      const instanceId = 'instance-1';

      mockRedis.hget.mockResolvedValue(null);

      const result = await redisCoordination.lockFile(workspaceId, filePath, instanceId);

      expect(result).toBe(true);
      expect(mockRedis.hset).toHaveBeenCalledWith(
        `genesis:workspace:${workspaceId}:locks`,
        filePath,
        instanceId
      );
    });

    it('should fail to lock a file locked by another instance', async () => {
      const workspaceId = 'workspace-2';
      const filePath = 'src/auth.ts';
      const instanceId = 'instance-2';

      mockRedis.hget.mockResolvedValue('instance-1');

      const result = await redisCoordination.lockFile(workspaceId, filePath, instanceId);

      expect(result).toBe(false);
      expect(mockRedis.hset).not.toHaveBeenCalled();
    });

    it('should allow the same instance to re-lock a file', async () => {
      const workspaceId = 'workspace-3';
      const filePath = 'src/auth.ts';
      const instanceId = 'instance-1';

      mockRedis.hget.mockResolvedValue('instance-1');

      const result = await redisCoordination.lockFile(workspaceId, filePath, instanceId);

      expect(result).toBe(true);
    });

    it('should unlock a file', async () => {
      const workspaceId = 'workspace-4';
      const filePath = 'src/auth.ts';

      await redisCoordination.unlockFile(workspaceId, filePath);

      expect(mockRedis.hdel).toHaveBeenCalledWith(
        `genesis:workspace:${workspaceId}:locks`,
        filePath
      );
    });
  });

  describe('publishEvent and subscribeToSession', () => {
    it('should publish an event to a session channel', async () => {
      const sessionId = 'test-session-13';
      const event = { type: 'task-completed', taskId: 'task-1' };

      await redisCoordination.publishEvent(sessionId, event);

      expect(mockPubsub.publish).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:events`,
        JSON.stringify(event)
      );
    });

    it('should subscribe to session events and return cleanup function', async () => {
      const sessionId = 'test-session-14';
      const callback = jest.fn();

      const cleanup = await redisCoordination.subscribeToSession(sessionId, callback);

      expect(mockPubsub.subscribe).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:events`
      );

      // Cleanup should be a function
      expect(typeof cleanup).toBe('function');

      // Simulate message received
      const messageHandler = mockPubsub.on.mock.calls.find(
        (call) => call[0] === 'message'
      )?.[1];

      expect(messageHandler).toBeDefined();

      if (messageHandler) {
        const event = { type: 'test-event' };
        messageHandler(`genesis:session:${sessionId}:events`, JSON.stringify(event));

        expect(callback).toHaveBeenCalledWith(event);
      }
    });

    it('should cleanup listener when cleanup function is called', async () => {
      const sessionId = 'test-session-cleanup';
      const callback = jest.fn();

      const cleanup = await redisCoordination.subscribeToSession(sessionId, callback);

      // Call cleanup
      cleanup();

      // Should remove listener and unsubscribe
      expect(mockPubsub.off).toHaveBeenCalled();
      expect(mockPubsub.unsubscribe).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:events`
      );
    });

    it('should handle JSON parse errors in message handler', async () => {
      const sessionId = 'test-session-error';
      const callback = jest.fn();

      await redisCoordination.subscribeToSession(sessionId, callback);

      const messageHandler = mockPubsub.on.mock.calls.find(
        (call) => call[0] === 'message'
      )?.[1];

      // Send invalid JSON
      messageHandler?.(`genesis:session:${sessionId}:events`, 'invalid-json');

      // Callback should not be called
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('cleanupSession', () => {
    it('should use SCAN to delete session-related keys without blocking', async () => {
      const sessionId = 'test-session-15';

      // Mock SCAN to return keys in multiple iterations
      mockRedis.scan
        .mockResolvedValueOnce([
          '123', // cursor
          [`genesis:session:${sessionId}:meta`, `genesis:session:${sessionId}:tasks`]
        ])
        .mockResolvedValueOnce([
          '0', // cursor = 0 means done
          [`genesis:task:task-1`]
        ]);

      await redisCoordination.cleanupSession(sessionId);

      // Should use SCAN, not KEYS
      expect(mockRedis.scan).toHaveBeenCalledWith(
        '0',
        'MATCH',
        `genesis:*${sessionId}*`,
        'COUNT',
        100
      );

      // Should delete all found keys
      expect(mockRedis.del).toHaveBeenCalledWith(
        `genesis:session:${sessionId}:meta`,
        `genesis:session:${sessionId}:tasks`,
        `genesis:task:task-1`
      );
    });

    it('should handle empty result from SCAN', async () => {
      const sessionId = 'test-session-16';

      mockRedis.scan.mockResolvedValue(['0', []]);

      await redisCoordination.cleanupSession(sessionId);

      expect(mockRedis.del).not.toHaveBeenCalled();
    });

    it('should delete keys in batches of 100', async () => {
      const sessionId = 'test-session-17';

      // Create 250 keys to test batching
      const keys = Array.from({ length: 250 }, (_, i) => `genesis:task:${i}`);
      mockRedis.scan.mockResolvedValue(['0', keys]);

      await redisCoordination.cleanupSession(sessionId);

      // Should call del 3 times (100 + 100 + 50)
      expect(mockRedis.del).toHaveBeenCalledTimes(3);
    });
  });

  describe('getAllTasks', () => {
    it('should retrieve all tasks for a session', async () => {
      const sessionId = 'test-session-17';

      mockRedis.zrevrange.mockResolvedValue(['task-1', 'task-2']);
      mockRedis.hgetall
        .mockResolvedValueOnce({
          description: 'Task 1',
          complexity: 'high',
          files: '["src/auth.ts"]',
          dependencies: '[]',
          status: 'completed',
          assignedTo: 'instance-1',
          workspaceId: 'workspace-1',
        } as any)
        .mockResolvedValueOnce({
          description: 'Task 2',
          complexity: 'medium',
          files: '[]',
          dependencies: '["task-1"]',
          status: 'pending',
          assignedTo: null,
          workspaceId: null,
        } as any);

      const tasks = await redisCoordination.getAllTasks(sessionId);

      expect(tasks).toHaveLength(2);
      expect(tasks[0]).toEqual({
        id: 'task-1',
        description: 'Task 1',
        complexity: 'high',
        files: ['src/auth.ts'],
        dependencies: [],
        estimatedLoc: 0,
        status: 'completed',
        assignedTo: 'instance-1',
        workspaceId: 'workspace-1',
      });
      expect(tasks[1].assignedTo).toBeUndefined();
    });
  });

  describe('close', () => {
    it('should close both Redis connections', async () => {
      await redisCoordination.close();

      expect(mockRedis.quit).toHaveBeenCalled();
      expect(mockPubsub.quit).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle Redis connection errors gracefully', async () => {
      const errorHandler = mockRedis.on.mock.calls.find(
        (call) => call[0] === 'error'
      )?.[1];

      expect(errorHandler).toBeDefined();

      // Should not throw when error handler is called
      expect(() => {
        errorHandler?.(new Error('Connection failed'));
      }).not.toThrow();
    });

    it('should handle Redis connection success', async () => {
      const connectHandler = mockRedis.on.mock.calls.find(
        (call) => call[0] === 'connect'
      )?.[1];

      expect(connectHandler).toBeDefined();

      // Should not throw when connect handler is called
      expect(() => {
        connectHandler?.();
      }).not.toThrow();
    });
  });
});
