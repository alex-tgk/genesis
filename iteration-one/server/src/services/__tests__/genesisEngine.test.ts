import { GenesisEngine } from '../genesisEngine';
import type { Project, Message } from '@genesis/shared';
import { database } from '../database';
import { agentManager } from '../agentManager';
import { sparcWorkflow } from '../sparcWorkflow';

// Mock dependencies
jest.mock('../database');
jest.mock('../agentManager');
jest.mock('../sparcWorkflow');
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-1234'),
}));

describe('GenesisEngine', () => {
  let genesisEngine: GenesisEngine;
  let mockSaveProject: jest.Mock;
  let mockGetProject: jest.Mock;
  let mockCreateAgentTeam: jest.Mock;
  let mockExecute: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup database mocks
    mockSaveProject = jest.fn().mockResolvedValue(undefined);
    mockGetProject = jest.fn();
    (database.saveProject as jest.Mock) = mockSaveProject;
    (database.getProject as jest.Mock) = mockGetProject;

    // Setup agent manager mocks
    mockExecute = jest.fn().mockResolvedValue({
      spirit: 'Build amazing app',
      goal: 'Help users',
      valueProposition: 'Save time',
      technicalPreferences: ['React', 'Node.js'],
      deploymentTarget: 'AWS',
    });

    const mockAgents = [
      {
        role: 'ProjectManager',
        id: 'agent-pm',
        status: 'idle',
        execute: mockExecute,
        toJSON: () => ({
          id: 'agent-pm',
          role: 'ProjectManager',
          status: 'idle',
          currentTask: null,
          completedTasks: [],
        }),
      },
      {
        role: 'Architect',
        id: 'agent-arch',
        status: 'idle',
        execute: jest.fn(),
        toJSON: () => ({
          id: 'agent-arch',
          role: 'Architect',
          status: 'idle',
          currentTask: null,
          completedTasks: [],
        }),
      },
    ];

    mockCreateAgentTeam = jest.fn().mockReturnValue(mockAgents);
    (agentManager.createAgentTeam as jest.Mock) = mockCreateAgentTeam;

    // Setup workflow mock
    (sparcWorkflow.execute as jest.Mock) = jest.fn().mockResolvedValue(undefined);

    genesisEngine = new GenesisEngine();
  });

  describe('createProject', () => {
    it('should create a new project with generated ID', async () => {
      const prompt = 'Build a todo app';

      const project = await genesisEngine.createProject(prompt);

      expect(project.id).toBe('mock-uuid-1234');
      expect(project.description).toBe(prompt);
      expect(project.status).toBe('initializing');
      expect(project.currentPhase).toBe('specification');
    });

    it('should generate project name from prompt', async () => {
      const prompt = 'build a todo list application';

      const project = await genesisEngine.createProject(prompt);

      expect(project.name).toBe('Build A Todo');
    });

    it('should handle short prompts for name generation', async () => {
      const prompt = 'app';

      const project = await genesisEngine.createProject(prompt);

      expect(project.name).toBe('App');
    });

    it('should create agent team', async () => {
      await genesisEngine.createProject('test prompt');

      expect(mockCreateAgentTeam).toHaveBeenCalledTimes(1);
    });

    it('should get initial analysis from ProjectManager agent', async () => {
      await genesisEngine.createProject('Build e-commerce site');

      expect(mockExecute).toHaveBeenCalledWith(
        'mock-uuid-1234',
        expect.objectContaining({
          project: expect.objectContaining({
            description: 'Build e-commerce site',
          }),
        })
      );
    });

    it('should include analysis in project', async () => {
      const project = await genesisEngine.createProject('Build chat app');

      expect(project.analysis).toBeDefined();
      expect(project.analysis?.spirit).toBe('Build amazing app');
      expect(project.analysis?.technicalPreferences).toEqual(['React', 'Node.js']);
    });

    it('should save project to database', async () => {
      await genesisEngine.createProject('test');

      expect(mockSaveProject).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'mock-uuid-1234',
          status: 'initializing',
        })
      );
    });

    it('should initialize with empty files and chat history', async () => {
      const project = await genesisEngine.createProject('test');

      expect(project.files).toEqual([]);
      expect(project.chatHistory).toEqual([]);
    });

    it('should set timestamps on creation', async () => {
      const before = Date.now();
      const project = await genesisEngine.createProject('test');
      const after = Date.now();

      expect(project.createdAt).toBeGreaterThanOrEqual(before);
      expect(project.createdAt).toBeLessThanOrEqual(after);
      expect(project.updatedAt).toBe(project.createdAt);
    });

    it('should start SPARC workflow asynchronously', async () => {
      // Mock the project retrieval
      const mockProject: Project = {
        id: 'mock-uuid-1234',
        name: 'Test',
        description: 'test',
        status: 'initializing',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        currentPhase: 'specification',
        agents: [],
        files: [],
        chatHistory: [],
      };

      mockGetProject.mockResolvedValue(mockProject);

      await genesisEngine.createProject('test');

      // Wait for setImmediate to execute
      await new Promise(resolve => setImmediate(resolve));
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(mockGetProject).toHaveBeenCalledWith('mock-uuid-1234');
      expect(mockSaveProject).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'in_progress',
        })
      );
      expect(sparcWorkflow.execute).toHaveBeenCalled();
    });

    it('should handle errors during project creation', async () => {
      mockSaveProject.mockRejectedValue(new Error('Database error'));

      await expect(
        genesisEngine.createProject('test')
      ).rejects.toThrow('Database error');
    });

    it('should handle missing ProjectManager agent gracefully', async () => {
      // Create team without ProjectManager
      mockCreateAgentTeam.mockReturnValue([
        {
          role: 'Architect',
          id: 'agent-arch',
          status: 'idle',
          execute: jest.fn(),
          toJSON: () => ({
            id: 'agent-arch',
            role: 'Architect',
            status: 'idle',
            currentTask: null,
            completedTasks: [],
          }),
        },
      ]);

      const project = await genesisEngine.createProject('test');

      expect(project.analysis).toBeUndefined();
      expect(mockSaveProject).toHaveBeenCalled();
    });

    it('should handle very long prompts', async () => {
      const longPrompt = 'Create '.repeat(1000) + 'application';

      const project = await genesisEngine.createProject(longPrompt);

      expect(project.description).toBe(longPrompt);
      expect(project.name).toBeTruthy();
    });
  });

  describe('processMessage', () => {
    const createMockProject = (): Project => ({
      id: 'project-1',
      name: 'Test Project',
      description: 'A test project',
      status: 'in_progress',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'architecture',
      agents: [],
      files: [],
      chatHistory: [],
    });

    beforeEach(() => {
      mockGetProject.mockImplementation(() => Promise.resolve(createMockProject()));
    });

    it('should throw error if project not found', async () => {
      mockGetProject.mockResolvedValue(null);

      await expect(
        genesisEngine.processMessage('nonexistent', 'Hello')
      ).rejects.toThrow('Project not found');
    });

    it('should create user message', async () => {
      await genesisEngine.processMessage('project-1', 'Hello');

      expect(mockSaveProject).toHaveBeenCalled();
      const savedProject = mockSaveProject.mock.calls[0][0];
      const userMessage = savedProject.chatHistory[0];

      expect(userMessage.role).toBe('user');
      expect(userMessage.content).toBe('Hello');
      expect(userMessage.id).toBe('mock-uuid-1234');
    });

    it('should create Genesis response', async () => {
      const response = await genesisEngine.processMessage('project-1', 'Hello');

      expect(response.role).toBe('genesis');
      expect(response.content).toBeTruthy();
      expect(response.id).toBeTruthy();
    });

    it('should add both messages to chat history', async () => {
      await genesisEngine.processMessage('project-1', 'Test message');

      const savedProject = mockSaveProject.mock.calls[0][0];

      expect(savedProject.chatHistory).toHaveLength(2);
      expect(savedProject.chatHistory[0].role).toBe('user');
      expect(savedProject.chatHistory[1].role).toBe('genesis');
    });

    it('should respond to status queries', async () => {
      const response = await genesisEngine.processMessage('project-1', 'What is the status?');

      expect(response.content).toContain('architecture');
      expect(response.content).toContain('phase');
    });

    it('should respond to progress queries', async () => {
      const response = await genesisEngine.processMessage('project-1', 'Show me the progress');

      expect(response.content).toContain('architecture');
    });

    it('should respond to time queries', async () => {
      const response = await genesisEngine.processMessage('project-1', 'How long will this take?');

      expect(response.content).toContain('progress');
    });

    it('should respond to when queries', async () => {
      const response = await genesisEngine.processMessage('project-1', 'When will it be done?');

      expect(response.content).toContain('progress');
    });

    it('should respond to change requests', async () => {
      const response = await genesisEngine.processMessage('project-1', 'I want to change something');

      expect(response.content).toContain('change');
    });

    it('should respond to modify requests', async () => {
      const response = await genesisEngine.processMessage('project-1', 'Can I modify the design?');

      expect(response.content).toContain('change');
    });

    it('should provide default response for other messages', async () => {
      const response = await genesisEngine.processMessage('project-1', 'Random question');

      expect(response.content).toContain('Thank you');
    });

    it('should be case insensitive for queries', async () => {
      const response1 = await genesisEngine.processMessage('project-1', 'STATUS');
      const response2 = await genesisEngine.processMessage('project-1', 'StAtUs');

      expect(response1.content).toContain('architecture');
      expect(response2.content).toContain('architecture');
    });

    it('should set timestamp on messages', async () => {
      const before = Date.now();
      const response = await genesisEngine.processMessage('project-1', 'test');
      const after = Date.now();

      expect(response.timestamp).toBeGreaterThanOrEqual(before);
      expect(response.timestamp).toBeLessThanOrEqual(after);
    });

    it('should save updated project with messages', async () => {
      await genesisEngine.processMessage('project-1', 'test');

      expect(mockSaveProject).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'project-1',
          chatHistory: expect.arrayContaining([
            expect.objectContaining({ role: 'user' }),
            expect.objectContaining({ role: 'genesis' }),
          ]),
        })
      );
    });

    it('should preserve existing chat history', async () => {
      const existingMessage: Message = {
        id: 'msg-1',
        role: 'user',
        content: 'Previous message',
        timestamp: Date.now() - 1000,
      };

      mockGetProject.mockResolvedValue({
        ...createMockProject(),
        chatHistory: [existingMessage],
      });

      await genesisEngine.processMessage('project-1', 'New message');

      const savedProject = mockSaveProject.mock.calls[0][0];
      expect(savedProject.chatHistory).toHaveLength(3);
      expect(savedProject.chatHistory[0]).toEqual(existingMessage);
    });

    it('should handle empty messages', async () => {
      const response = await genesisEngine.processMessage('project-1', '');

      expect(response.content).toBeTruthy();
    });

    it('should handle very long messages', async () => {
      const longMessage = 'a'.repeat(10000);

      const response = await genesisEngine.processMessage('project-1', longMessage);

      expect(response).toBeDefined();
    });
  });

  describe('generateProjectName', () => {
    it('should capitalize first letter of each word', () => {
      const name = (genesisEngine as any).generateProjectName('build a todo app');

      expect(name).toBe('Build A Todo');
    });

    it('should handle single word', () => {
      const name = (genesisEngine as any).generateProjectName('app');

      expect(name).toBe('App');
    });

    it('should handle two words', () => {
      const name = (genesisEngine as any).generateProjectName('my app');

      expect(name).toBe('My App');
    });

    it('should only take first three words', () => {
      const name = (genesisEngine as any).generateProjectName('one two three four five');

      expect(name).toBe('One Two Three');
    });

    it('should handle mixed case input', () => {
      const name = (genesisEngine as any).generateProjectName('BuILD a ToDo');

      expect(name).toBe('Build A Todo');
    });

    it('should handle extra spaces', () => {
      const name = (genesisEngine as any).generateProjectName('  build   a   todo  ');

      expect(name).not.toContain('  ');
    });
  });

  describe('generateResponse', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'Test',
      description: 'test',
      status: 'in_progress',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'refinement',
      agents: [],
      files: [],
      chatHistory: [],
    };

    it('should detect status keyword', () => {
      const response = (genesisEngine as any).generateResponse('status', mockProject);

      expect(response).toContain('refinement');
    });

    it('should detect progress keyword', () => {
      const response = (genesisEngine as any).generateResponse('progress', mockProject);

      expect(response).toContain('refinement');
    });

    it('should detect how long keyword', () => {
      const response = (genesisEngine as any).generateResponse('how long', mockProject);

      expect(response).toContain('progress');
    });

    it('should detect when keyword', () => {
      const response = (genesisEngine as any).generateResponse('when done', mockProject);

      expect(response).toContain('progress');
    });

    it('should detect change keyword', () => {
      const response = (genesisEngine as any).generateResponse('change it', mockProject);

      expect(response).toContain('change');
    });

    it('should detect modify keyword', () => {
      const response = (genesisEngine as any).generateResponse('modify this', mockProject);

      expect(response).toContain('change');
    });

    it('should return default message for unrecognized input', () => {
      const response = (genesisEngine as any).generateResponse('random', mockProject);

      expect(response).toContain('Thank you');
    });

    it('should be case insensitive', () => {
      const response1 = (genesisEngine as any).generateResponse('STATUS', mockProject);
      const response2 = (genesisEngine as any).generateResponse('Status', mockProject);

      expect(response1).toContain('refinement');
      expect(response2).toContain('refinement');
    });
  });

  describe('error scenarios', () => {
    it('should handle database failures during message processing', async () => {
      const mockProject: Project = {
        id: 'project-1',
        name: 'Test',
        description: 'test',
        status: 'in_progress',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        currentPhase: 'architecture',
        agents: [],
        files: [],
        chatHistory: [],
      };

      mockGetProject.mockResolvedValue(mockProject);
      mockSaveProject.mockRejectedValue(new Error('Save failed'));

      await expect(
        genesisEngine.processMessage('project-1', 'test')
      ).rejects.toThrow('Save failed');
    });

    it('should handle agent execution failures during project creation', async () => {
      mockExecute.mockRejectedValue(new Error('Agent failed'));

      // Should still create project even if agent fails
      await expect(
        genesisEngine.createProject('test')
      ).rejects.toThrow('Agent failed');
    });
  });
});
