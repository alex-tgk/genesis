import { SPARCMCPServer } from '../sparcMCPServer';
import type { WorkBreakdown, TaskResult, Project } from '@genesis/shared';

// Mock dependencies
jest.mock('../claude-client');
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

describe('SPARCMCPServer', () => {
  let sparcServer: SPARCMCPServer;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock child_process spawn
    jest.mock('child_process', () => ({
      spawn: jest.fn(),
      execSync: jest.fn(),
    }));

    sparcServer = new SPARCMCPServer();
  });

  describe('initialization', () => {
    it('should create server with correct capabilities', async () => {
      const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');

      expect(Server).toHaveBeenCalledWith(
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
    });
  });

  describe('callTool - analyze_decompose', () => {
    it('should analyze and decompose a user request', async () => {
      const project: Project = {
        id: 'proj-1',
        name: 'Test Project',
        description: 'Test description',
        status: 'in_progress',
        currentPhase: 'specification',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        files: [],
        chatHistory: [],
      };

      const userPrompt = 'Create a user authentication system';

      const expectedResponse = JSON.stringify({
        analysis: 'Need to create auth service, login endpoints, and user management',
        tasks: [
          {
            id: 'task-1',
            description: 'Create authentication service with JWT support',
            files: ['src/services/auth.ts', 'src/types/user.ts'],
            complexity: 'high',
            dependencies: [],
            estimatedLoc: 150,
          },
        ],
        totalEstimatedTime: '15-20 minutes',
        parallelizable: true,
      });

      // Mock the callClaudeCode method to return expected response
      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(expectedResponse);

      const result = await sparcServer.callTool('analyze_decompose', {
        project,
        prompt: userPrompt,
      });

      expect(result).toBe(expectedResponse);
      expect(callClaudeCodeSpy).toHaveBeenCalled();

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];
      expect(callArgs).toContain(userPrompt);
      expect(callArgs).toContain('Test Project');
    });

    it('should include project context in the analysis prompt', async () => {
      const project: Project = {
        id: 'proj-2',
        name: 'E-commerce Site',
        description: 'Online store',
        status: 'in_progress',
        currentPhase: 'architecture',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        chatHistory: [],
        analysis: {
          spirit: 'Build a modern e-commerce platform',
          goal: 'Enable online sales',
          valueProposition: 'Increase revenue',
          technicalPreferences: ['React', 'Node.js', 'PostgreSQL'],
          deploymentTarget: 'AWS',
        },
        files: [
          {
            path: 'src/index.ts',
            content: 'console.log("hello")',
            type: 'code',
            updatedAt: Date.now(),
          },
        ],
      };

      const mockResponse = JSON.stringify({
        analysis: 'Adding shopping cart feature',
        tasks: [],
        totalEstimatedTime: '5 minutes',
        parallelizable: true,
      });

      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(mockResponse);

      await sparcServer.callTool('analyze_decompose', {
        project,
        prompt: 'Add shopping cart feature',
      });

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];

      expect(callArgs).toContain('E-commerce Site');
      expect(callArgs).toContain('architecture');
      expect(callArgs).toContain('React');
      expect(callArgs).toContain('AWS');
      expect(callArgs).toContain('src/index.ts');
    });
  });

  describe('callTool - review_code', () => {
    it('should review code from multiple agents', async () => {
      const sessionId = 'session-1';
      const breakdown: WorkBreakdown = {
        analysis: 'Create authentication system',
        tasks: [
          {
            id: 'task-1',
            description: 'Auth service',
            files: ['src/auth.ts'],
            complexity: 'high',
            dependencies: [],
            estimatedLoc: 100,
          },
        ],
        totalEstimatedTime: '10 minutes',
        parallelizable: true,
      };

      const results: TaskResult[] = [
        {
          taskId: 'task-1',
          taskDescription: 'Auth service',
          success: true,
          filesModified: ['src/auth.ts'],
          output: 'Successfully created auth service',
        },
      ];

      const reviewResponse = JSON.stringify({
        overallQuality: 'excellent',
        overallAssessment: 'Well-implemented authentication service',
        approvedFiles: ['src/auth.ts'],
        needsRevision: [],
        integrationIssues: [],
        recommendation: 'approve',
        revisionPriority: 'low',
      });

      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(reviewResponse);

      const result = await sparcServer.callTool('review_code', {
        sessionId,
        results,
        breakdown,
      });

      expect(result).toBe(reviewResponse);
      expect(callClaudeCodeSpy).toHaveBeenCalled();

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];

      expect(callArgs).toContain(sessionId);
      expect(callArgs).toContain('Create authentication system');
      expect(callArgs).toContain('src/auth.ts');
      expect(callArgs).toContain('✅ Success');
    });

    it('should handle failed task results in review', async () => {
      const sessionId = 'session-2';
      const breakdown: WorkBreakdown = {
        analysis: 'Test',
        tasks: [],
        totalEstimatedTime: '5 minutes',
        parallelizable: true,
      };

      const results: TaskResult[] = [
        {
          taskId: 'task-1',
          taskDescription: 'Failed task',
          success: false,
          filesModified: [],
          output: '',
          error: 'Type error in implementation',
        },
      ];

      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue('{}');

      await sparcServer.callTool('review_code', {
        sessionId,
        results,
        breakdown,
      });

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];

      expect(callArgs).toContain('❌ Failed');
    });
  });

  describe('callTool - get_project_context', () => {
    it('should return project context as JSON', async () => {
      const project: Project = {
        id: 'proj-3',
        name: 'Test App',
        description: 'A test application',
        status: 'in_progress',
        currentPhase: 'refinement',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        chatHistory: [],
        files: [
          {
            path: 'src/app.ts',
            content: 'code',
            type: 'code',
            updatedAt: Date.now(),
          },
          {
            path: 'src/utils.ts',
            content: 'utils',
            type: 'code',
            updatedAt: Date.now(),
          },
        ],
        analysis: {
          spirit: 'Build amazing app',
          goal: 'Help users',
          valueProposition: 'Save time',
          technicalPreferences: ['TypeScript'],
          deploymentTarget: 'Vercel',
        },
      };

      const result = await sparcServer.callTool('get_project_context', {
        project,
      });

      const parsed = JSON.parse(result);

      expect(parsed.name).toBe('Test App');
      expect(parsed.description).toBe('A test application');
      expect(parsed.currentPhase).toBe('refinement');
      expect(parsed.fileCount).toBe(2);
      expect(parsed.analysis).toBeDefined();
      expect(parsed.analysis.technicalPreferences).toEqual(['TypeScript']);
    });

    it('should handle project without files', async () => {
      const project: Project = {
        id: 'proj-4',
        name: 'Empty Project',
        description: 'No files yet',
        status: 'initializing',
        currentPhase: 'specification',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        files: [],
        chatHistory: [],
      };

      const result = await sparcServer.callTool('get_project_context', {
        project,
      });

      const parsed = JSON.parse(result);

      expect(parsed.fileCount).toBe(0);
      expect(parsed.analysis).toBeUndefined();
    });
  });

  describe('error handling', () => {
    it('should throw error for unknown tool', async () => {
      await expect(
        sparcServer.callTool('unknown_tool', {})
      ).rejects.toThrow('Unknown tool: unknown_tool');
    });

    it('should handle Claude Code CLI errors', async () => {
      const project: Project = {
        id: 'proj-5',
        name: 'Test',
        description: 'Test',
        status: 'in_progress',
        currentPhase: 'specification',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        files: [],
        chatHistory: [],
      };

      jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockRejectedValue(new Error('Claude Code CLI not found'));

      await expect(
        sparcServer.callTool('analyze_decompose', {
          project,
          prompt: 'test',
        })
      ).rejects.toThrow('Claude Code CLI not found');
    });
  });

  describe('prompt building', () => {
    it('should build analysis prompt with complexity guidelines', async () => {
      const project: Project = {
        id: 'proj-7',
        name: 'Test',
        description: 'Test',
        status: 'in_progress',
        currentPhase: 'specification',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        files: [],
        chatHistory: [],
      };

      const mockResponse = JSON.stringify({
        analysis: 'Building feature',
        tasks: [],
        totalEstimatedTime: '5 minutes',
        parallelizable: true,
      });

      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(mockResponse);

      await sparcServer.callTool('analyze_decompose', {
        project,
        prompt: 'Build feature',
      });

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];

      // Should include complexity guidelines
      expect(callArgs).toContain('HIGH:');
      expect(callArgs).toContain('MEDIUM:');
      expect(callArgs).toContain('LOW:');
      expect(callArgs).toContain('Claude Code CLI');
      expect(callArgs).toContain('GitHub Copilot CLI');
      expect(callArgs).toContain('Amazon Q CLI');
    });

    it('should build review prompt with quality criteria', async () => {
      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue('{}');

      await sparcServer.callTool('review_code', {
        sessionId: 'test',
        results: [],
        breakdown: {
          analysis: 'Test',
          tasks: [],
          totalEstimatedTime: '5 min',
          parallelizable: true,
        },
      });

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];

      // Should include review criteria
      expect(callArgs).toContain('Code quality');
      expect(callArgs).toContain('Consistency');
      expect(callArgs).toContain('Integration issues');
      expect(callArgs).toContain('Type safety');
      expect(callArgs).toContain('error handling');
    });
  });

  describe('project context formatting', () => {
    it('should limit file list to 20 files', async () => {
      const files = Array.from({ length: 30 }, (_, i) => ({
        path: `src/file${i}.ts`,
        content: 'code',
        type: 'code' as const,
        updatedAt: Date.now(),
      }));

      const project: Project = {
        id: 'proj-8',
        name: 'Large Project',
        description: 'Many files',
        status: 'in_progress',
        currentPhase: 'refinement',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        agents: [],
        chatHistory: [],
        files,
      };

      const mockResponse = JSON.stringify({
        analysis: 'Test analysis',
        tasks: [],
        totalEstimatedTime: '5 minutes',
        parallelizable: true,
      });

      const callClaudeCodeSpy = jest
        .spyOn(sparcServer as any, 'callClaudeCode')
        .mockResolvedValue(mockResponse);

      await sparcServer.callTool('analyze_decompose', {
        project,
        prompt: 'test',
      });

      const callArgs = callClaudeCodeSpy.mock.calls[0][0];

      expect(callArgs).toContain('and 10 more files');
    });
  });

  describe('start', () => {
    it('should connect server with stdio transport', async () => {
      const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');

      await sparcServer.start();

      expect(StdioServerTransport).toHaveBeenCalled();
    });
  });

  describe('getClaudePath', () => {
    it('should find Claude Code CLI path', () => {
      // Call the private method through the sparcServer instance
      const result = (sparcServer as any).getClaudePath();

      // Should either find a path or return null
      expect(result === null || typeof result === 'string').toBe(true);
    });
  });
});
