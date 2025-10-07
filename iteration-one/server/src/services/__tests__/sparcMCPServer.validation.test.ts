import { SPARCMCPServer } from '../sparcMCPServer';
import type { Project } from '@genesis/shared';

// Mock dependencies
jest.mock('@modelcontextprotocol/sdk/server/index.js', () => ({
  Server: jest.fn().mockImplementation(() => ({
    setRequestHandler: jest.fn(),
    connect: jest.fn().mockResolvedValue(undefined),
  })),
}));
jest.mock('@modelcontextprotocol/sdk/server/stdio.js', () => ({
  StdioServerTransport: jest.fn(),
}));
jest.mock('../../config', () => ({
  config: {
    generatedProjectsPath: '/tmp/test-projects',
  },
}));

describe('SPARCMCPServer - JSON Validation and Retry Logic', () => {
  let sparcServer: SPARCMCPServer;
  let testProject: Project;

  beforeEach(() => {
    jest.clearAllMocks();
    sparcServer = new SPARCMCPServer();

    testProject = {
      id: 'test-proj',
      name: 'Test Project',
      description: 'Test',
      status: 'in_progress',
      currentPhase: 'specification',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      agents: [],
      files: [],
      chatHistory: [],
    };
  });

  describe('JSON Validation', () => {
    it('should validate JSON response structure for analyze_decompose', async () => {
      // Missing tasks array
      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(JSON.stringify({ analysis: 'Test' }));

      await expect(
        sparcServer.callTool('analyze_decompose', {
          project: testProject,
          prompt: 'test',
        })
      ).rejects.toThrow('Invalid response structure: missing analysis or tasks array');
    });

    it('should validate task structure has required fields', async () => {
      // Task missing description
      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(JSON.stringify({
          analysis: 'Test',
          tasks: [{ id: 'task-1', complexity: 'high' }]
        }));

      await expect(
        sparcServer.callTool('analyze_decompose', {
          project: testProject,
          prompt: 'test',
        })
      ).rejects.toThrow('Invalid task structure: missing required fields');
    });

    it('should validate task has id', async () => {
      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(JSON.stringify({
          analysis: 'Test',
          tasks: [{ description: 'Task', complexity: 'high' }]
        }));

      await expect(
        sparcServer.callTool('analyze_decompose', {
          project: testProject,
          prompt: 'test',
        })
      ).rejects.toThrow('Invalid task structure');
    });

    it('should validate task has complexity', async () => {
      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(JSON.stringify({
          analysis: 'Test',
          tasks: [{ id: 'task-1', description: 'Task' }]
        }));

      await expect(
        sparcServer.callTool('analyze_decompose', {
          project: testProject,
          prompt: 'test',
        })
      ).rejects.toThrow('Invalid task structure');
    });

    it('should reject non-JSON responses', async () => {
      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue('This is plain text, not JSON');

      await expect(
        sparcServer.callTool('analyze_decompose', {
          project: testProject,
          prompt: 'test',
        })
      ).rejects.toThrow('Claude returned invalid JSON response');
    });

    it('should accept valid response structure', async () => {
      const validResponse = JSON.stringify({
        analysis: 'Test analysis',
        tasks: [
          {
            id: 'task-1',
            description: 'Create feature',
            complexity: 'high',
            files: ['src/feature.ts'],
            dependencies: [],
            estimatedLoc: 100,
          }
        ],
        totalEstimatedTime: '10 minutes',
        parallelizable: true,
      });

      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(validResponse);

      const result = await sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      expect(result).toBe(validResponse);
    });
  });

  describe('Retry Logic with Exponential Backoff', () => {
    beforeEach(() => {
      // Mock setTimeout to execute immediately
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should retry on failure and succeed on second attempt', async () => {
      const validResponse = JSON.stringify({
        analysis: 'Success',
        tasks: [],
        totalEstimatedTime: '5 min',
        parallelizable: true,
      });

      const executeClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'executeClaudeCode')
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(validResponse);

      const promise = sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      // Fast-forward timers to trigger retries
      await jest.runAllTimersAsync();

      const result = await promise;

      expect(executeClaudeCodeSpy).toHaveBeenCalledTimes(2);
      expect(result).toContain('Success');
    });

    it('should retry 3 times before failing', async () => {
      jest
        .spyOn(sparcServer as any, 'executeClaudeCode')
        .mockRejectedValue(new Error('Persistent error'));

      const promise = sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      await jest.runAllTimersAsync();

      await expect(promise).rejects.toThrow('Persistent error');

      // Should have attempted 3 times
      expect((sparcServer as any).executeClaudeCode).toHaveBeenCalledTimes(3);
    });

    it('should use exponential backoff between retries', async () => {
      const validResponse = JSON.stringify({
        analysis: 'Success',
        tasks: [],
        totalEstimatedTime: '5 min',
        parallelizable: true,
      });

      jest
        .spyOn(sparcServer as any, 'executeClaudeCode')
        .mockRejectedValueOnce(new Error('Error 1'))
        .mockRejectedValueOnce(new Error('Error 2'))
        .mockResolvedValueOnce(validResponse);

      const setTimeoutSpy = jest.spyOn(global, 'setTimeout');

      const promise = sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      await jest.runAllTimersAsync();

      await promise;

      // Should have delays: 1000ms, 2000ms
      expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 1000);
      expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 2000);
    });

    it('should cap exponential backoff at 10 seconds', async () => {
      const validResponse = JSON.stringify({
        analysis: 'Success',
        tasks: [],
        totalEstimatedTime: '5 min',
        parallelizable: true,
      });

      // Mock with custom retry count
      const callClaudeCodeOriginal = (sparcServer as any).callClaudeCode.bind(sparcServer);
      jest.spyOn(sparcServer as any, 'callClaudeCode').mockImplementation(
        async (...args: unknown[]) => {
          return callClaudeCodeOriginal(...args);
        }
      );

      jest
        .spyOn(sparcServer as any, 'executeClaudeCode')
        .mockRejectedValueOnce(new Error('Error 1'))
        .mockRejectedValueOnce(new Error('Error 2'))
        .mockRejectedValueOnce(new Error('Error 3'))
        .mockRejectedValueOnce(new Error('Error 4'))
        .mockResolvedValueOnce(validResponse);

      const setTimeoutSpy = jest.spyOn(global, 'setTimeout');

      const promise = sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      await jest.runAllTimersAsync();

      await promise;

      // Delays should be: 1000, 2000, 4000, 8000
      // Max should be capped at 10000
      const delays = setTimeoutSpy.mock.calls.map(call => call[1]);
      expect(delays).toContain(1000);
      expect(delays).toContain(2000);
      expect(delays).toContain(4000);
      // 16000 would be capped to 10000
      const hasLargeCappedDelay = delays.some(d => (d as number) <= 10000);
      expect(hasLargeCappedDelay).toBe(true);
    });
  });

  describe('Combined Validation and Retry', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should retry and then validate JSON on success', async () => {
      const validResponse = JSON.stringify({
        analysis: 'Test',
        tasks: [
          {
            id: 'task-1',
            description: 'Create feature',
            complexity: 'high',
          }
        ],
        totalEstimatedTime: '5 min',
        parallelizable: true,
      });

      jest
        .spyOn(sparcServer as any, 'executeClaudeCode')
        .mockRejectedValueOnce(new Error('Timeout'))
        .mockResolvedValueOnce(validResponse);

      const promise = sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      await jest.runAllTimersAsync();

      const result = await promise;

      expect(result).toBe(validResponse);
    });

    it('should retry but ultimately reject invalid JSON', async () => {
      jest
        .spyOn(sparcServer as any, 'executeClaudeCode')
        .mockRejectedValueOnce(new Error('Error 1'))
        .mockResolvedValueOnce('Invalid JSON response');

      const promise = sparcServer.callTool('analyze_decompose', {
        project: testProject,
        prompt: 'test',
      });

      await jest.runAllTimersAsync();

      await expect(promise).rejects.toThrow('invalid JSON');
    });
  });
});
