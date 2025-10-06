import request from 'supertest';
import express, { Express } from 'express';
import projectsRouter from '../projects';
import { database } from '../../services/database';
import { genesisEngine } from '../../services/genesisEngine';
import type { Project } from '@genesis/shared';

// Mock dependencies
jest.mock('../../services/database');
jest.mock('../../services/genesisEngine');

describe('Projects API Routes', () => {
  let app: Express;
  let mockGetProject: jest.Mock;
  let mockGetAllProjects: jest.Mock;
  let mockDeleteProject: jest.Mock;
  let mockCreateProject: jest.Mock;
  let mockProcessMessage: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup Express app with router
    app = express();
    app.use(express.json());
    app.use('/api/projects', projectsRouter);

    // Setup mocks
    mockGetProject = database.getProject as jest.Mock;
    mockGetAllProjects = database.getAllProjects as jest.Mock;
    mockDeleteProject = database.deleteProject as jest.Mock;
    mockCreateProject = genesisEngine.createProject as jest.Mock;
    mockProcessMessage = genesisEngine.processMessage as jest.Mock;
  });

  describe('POST /api/projects', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'Test Project',
      description: 'Build a todo app',
      status: 'initializing',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'specification',
      agents: [],
      files: [],
      chatHistory: [],
    };

    it('should create a new project', async () => {
      mockCreateProject.mockResolvedValue(mockProject);

      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: 'Build a todo app' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.project).toEqual(mockProject);
    });

    it('should validate prompt is required', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should validate prompt is a string', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: 123 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('string');
    });

    it('should validate prompt is not empty', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: '   ' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('non-empty');
    });

    it('should validate prompt length (max 5000 chars)', async () => {
      const longPrompt = 'a'.repeat(5001);

      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: longPrompt });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('too long');
    });

    it('should accept prompt with exactly 5000 chars', async () => {
      const maxPrompt = 'a'.repeat(5000);
      mockCreateProject.mockResolvedValue(mockProject);

      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: maxPrompt });

      expect(response.status).toBe(200);
      expect(mockCreateProject).toHaveBeenCalledWith(maxPrompt);
    });

    it('should handle engine errors', async () => {
      mockCreateProject.mockRejectedValue(new Error('Engine error'));

      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: 'Build app' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to create project');
    });

    it('should call genesisEngine.createProject with prompt', async () => {
      mockCreateProject.mockResolvedValue(mockProject);

      await request(app)
        .post('/api/projects')
        .send({ prompt: 'Build a calculator' });

      expect(mockCreateProject).toHaveBeenCalledWith('Build a calculator');
    });
  });

  describe('GET /api/projects', () => {
    it('should return all projects', async () => {
      const mockProjects: Project[] = [
        {
          id: 'project-1',
          name: 'Project 1',
          description: 'First',
          status: 'completed',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          currentPhase: 'completion',
          agents: [],
          files: [],
          chatHistory: [],
        },
        {
          id: 'project-2',
          name: 'Project 2',
          description: 'Second',
          status: 'in_progress',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          currentPhase: 'architecture',
          agents: [],
          files: [],
          chatHistory: [],
        },
      ];

      mockGetAllProjects.mockResolvedValue(mockProjects);

      const response = await request(app).get('/api/projects');

      expect(response.status).toBe(200);
      expect(response.body.projects).toEqual(mockProjects);
      expect(response.body.projects).toHaveLength(2);
    });

    it('should return empty array if no projects', async () => {
      mockGetAllProjects.mockResolvedValue([]);

      const response = await request(app).get('/api/projects');

      expect(response.status).toBe(200);
      expect(response.body.projects).toEqual([]);
    });

    it('should handle database errors', async () => {
      mockGetAllProjects.mockRejectedValue(new Error('DB error'));

      const response = await request(app).get('/api/projects');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch projects');
    });
  });

  describe('GET /api/projects/:id', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'Test Project',
      description: 'A test',
      status: 'in_progress',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'refinement',
      agents: [],
      files: [],
      chatHistory: [],
    };

    it('should return project by ID', async () => {
      mockGetProject.mockResolvedValue(mockProject);

      const response = await request(app).get('/api/projects/project-1');

      expect(response.status).toBe(200);
      expect(response.body.project).toEqual(mockProject);
      expect(mockGetProject).toHaveBeenCalledWith('project-1');
    });

    it('should return 404 if project not found', async () => {
      mockGetProject.mockResolvedValue(null);

      const response = await request(app).get('/api/projects/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Project not found');
    });

    it('should handle database errors', async () => {
      mockGetProject.mockRejectedValue(new Error('DB error'));

      const response = await request(app).get('/api/projects/project-1');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch project');
    });
  });

  describe('DELETE /api/projects/:id', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'Test',
      description: 'Test',
      status: 'completed',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'completion',
      agents: [],
      files: [],
      chatHistory: [],
    };

    it('should delete existing project', async () => {
      mockGetProject.mockResolvedValue(mockProject);
      mockDeleteProject.mockResolvedValue(undefined);

      const response = await request(app).delete('/api/projects/project-1');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(mockDeleteProject).toHaveBeenCalledWith('project-1');
    });

    it('should return 404 if project does not exist', async () => {
      mockGetProject.mockResolvedValue(null);

      const response = await request(app).delete('/api/projects/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Project not found');
      expect(mockDeleteProject).not.toHaveBeenCalled();
    });

    it('should handle delete errors', async () => {
      mockGetProject.mockResolvedValue(mockProject);
      mockDeleteProject.mockRejectedValue(new Error('Delete failed'));

      const response = await request(app).delete('/api/projects/project-1');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to delete project');
    });
  });

  describe('POST /api/projects/:id/messages', () => {
    const mockMessage = {
      id: 'msg-1',
      role: 'genesis' as const,
      content: 'Response message',
      timestamp: Date.now(),
    };

    it('should process message successfully', async () => {
      mockProcessMessage.mockResolvedValue(mockMessage);

      const response = await request(app)
        .post('/api/projects/project-1/messages')
        .send({ message: 'Hello' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.response).toEqual(mockMessage);
      expect(mockProcessMessage).toHaveBeenCalledWith('project-1', 'Hello');
    });

    it('should validate message is required', async () => {
      const response = await request(app)
        .post('/api/projects/project-1/messages')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should validate message is a string', async () => {
      const response = await request(app)
        .post('/api/projects/project-1/messages')
        .send({ message: 123 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should validate message is not empty', async () => {
      const response = await request(app)
        .post('/api/projects/project-1/messages')
        .send({ message: '   ' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should return 500 with specific error for project not found', async () => {
      mockProcessMessage.mockRejectedValue(new Error('Project not found'));

      const response = await request(app)
        .post('/api/projects/nonexistent/messages')
        .send({ message: 'Hello' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Project not found');
    });

    it('should handle other errors', async () => {
      mockProcessMessage.mockRejectedValue(new Error('Some other error'));

      const response = await request(app)
        .post('/api/projects/project-1/messages')
        .send({ message: 'Hello' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to process message');
    });
  });

  describe('GET /api/projects/:id/files', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'Test',
      description: 'Test',
      status: 'in_progress',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'refinement',
      agents: [],
      files: [
        {
          path: 'src/index.ts',
          content: 'code',
          type: 'code',
          updatedAt: Date.now(),
        },
      ],
      chatHistory: [],
    };

    it('should return project files', async () => {
      mockGetProject.mockResolvedValue(mockProject);

      const response = await request(app).get('/api/projects/project-1/files');

      expect(response.status).toBe(200);
      expect(response.body.files).toEqual(mockProject.files);
      expect(response.body.files).toHaveLength(1);
    });

    it('should return empty array if no files', async () => {
      mockGetProject.mockResolvedValue({
        ...mockProject,
        files: [],
      });

      const response = await request(app).get('/api/projects/project-1/files');

      expect(response.status).toBe(200);
      expect(response.body.files).toEqual([]);
    });

    it('should return 404 if project not found', async () => {
      mockGetProject.mockResolvedValue(null);

      const response = await request(app).get('/api/projects/nonexistent/files');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Project not found');
    });

    it('should handle database errors', async () => {
      mockGetProject.mockRejectedValue(new Error('DB error'));

      const response = await request(app).get('/api/projects/project-1/files');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch files');
    });
  });

  describe('GET /api/projects/:id/download', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'My Test Project',
      description: 'Test',
      status: 'completed',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'completion',
      agents: [],
      files: [
        {
          path: 'src/index.ts',
          content: 'console.log("hello");',
          type: 'code',
          updatedAt: Date.now(),
        },
        {
          path: 'README.md',
          content: '# Test Project',
          type: 'documentation',
          updatedAt: Date.now(),
        },
      ],
      chatHistory: [],
    };

    it('should return zip file with correct headers', async () => {
      mockGetProject.mockResolvedValue(mockProject);

      const response = await request(app).get('/api/projects/project-1/download');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('application/zip');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('My-Test-Project.zip');
    });

    it('should sanitize project name in filename', async () => {
      mockGetProject.mockResolvedValue({
        ...mockProject,
        name: 'Project   With   Spaces',
      });

      const response = await request(app).get('/api/projects/project-1/download');

      expect(response.headers['content-disposition']).toContain('Project-With-Spaces.zip');
    });

    it('should return 404 if project not found', async () => {
      mockGetProject.mockResolvedValue(null);

      const response = await request(app).get('/api/projects/nonexistent/download');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Project not found');
    });

    it('should handle database errors', async () => {
      mockGetProject.mockRejectedValue(new Error('DB error'));

      const response = await request(app).get('/api/projects/project-1/download');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to download project');
    });

    // Note: Testing actual zip content would require more complex setup
    // This ensures the route exists and returns correct content type
  });

  describe('Error handling', () => {
    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Content-Type', 'application/json')
        .send('{ invalid json ');

      expect(response.status).toBe(400);
    });

    it('should handle very large payloads', async () => {
      const largePrompt = 'a'.repeat(10000);
      mockCreateProject.mockResolvedValue({} as any);

      const response = await request(app)
        .post('/api/projects')
        .send({ prompt: largePrompt });

      // Should reject because > 5000 chars
      expect(response.status).toBe(400);
    });
  });
});
