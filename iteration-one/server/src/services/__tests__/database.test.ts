import type { Project } from '@genesis/shared';
import { database } from '../database';

// Mock level
jest.mock('level', () => {
  return {
    Level: jest.fn().mockImplementation(() => ({
      open: jest.fn().mockResolvedValue(undefined),
      close: jest.fn().mockResolvedValue(undefined),
      put: jest.fn().mockResolvedValue(undefined),
      get: jest.fn(),
      del: jest.fn().mockResolvedValue(undefined),
      iterator: jest.fn(),
    })),
  };
});

jest.mock('../../config', () => ({
  config: {
    dbPath: '/tmp/test-db',
  },
}));

describe('Database Service', () => {
  let mockDb: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Get the mock db instance
    mockDb = (database as any).db;

    // Reset initialized state before each test
    (database as any).initialized = false;

    // Setup default mock implementations
    mockDb.open = jest.fn().mockResolvedValue(undefined);
    mockDb.close = jest.fn().mockResolvedValue(undefined);
    mockDb.put = jest.fn().mockResolvedValue(undefined);
    mockDb.get = jest.fn();
    mockDb.del = jest.fn().mockResolvedValue(undefined);
    mockDb.iterator = jest.fn();
  });

  describe('initialize', () => {
    it('should open the database on first initialization', async () => {
      await database.initialize();

      expect(mockDb.open).toHaveBeenCalledTimes(1);
    });

    it('should not open database if already initialized', async () => {
      await database.initialize();
      await database.initialize();

      expect(mockDb.open).toHaveBeenCalledTimes(1);
    });

    it('should handle initialization errors', async () => {
      mockDb.open.mockRejectedValue(new Error('Failed to open database'));

      await expect(database.initialize()).rejects.toThrow('Failed to open database');
    });
  });

  describe('close', () => {
    it('should close the database if initialized', async () => {
      await database.initialize();
      await database.close();

      expect(mockDb.close).toHaveBeenCalledTimes(1);
    });

    it('should not close database if not initialized', async () => {
      await database.close();

      expect(mockDb.close).not.toHaveBeenCalled();
    });

    it('should handle close errors', async () => {
      await database.initialize();
      mockDb.close.mockRejectedValue(new Error('Failed to close'));

      await expect(database.close()).rejects.toThrow('Failed to close');
    });
  });

  describe('saveProject', () => {
    const mockProject: Project = {
      id: 'project-1',
      name: 'Test Project',
      description: 'A test project',
      status: 'initializing',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'specification',
      agents: [],
      files: [],
      chatHistory: [],
    };

    it('should save project with correct key', async () => {
      await database.saveProject(mockProject);

      expect(mockDb.put).toHaveBeenCalledWith(
        'project:project-1',
        JSON.stringify(mockProject)
      );
    });

    it('should handle save errors', async () => {
      mockDb.put.mockRejectedValue(new Error('Write failed'));

      await expect(database.saveProject(mockProject)).rejects.toThrow('Write failed');
    });

    it('should serialize complex project data correctly', async () => {
      const complexProject: Project = {
        ...mockProject,
        analysis: {
          spirit: 'Build amazing app',
          goal: 'Help users',
          valueProposition: 'Save time',
          technicalPreferences: ['React', 'Node.js'],
          deploymentTarget: 'AWS',
        },
        files: [
          {
            path: 'src/index.ts',
            content: 'console.log("test")',
            type: 'code',
            updatedAt: Date.now(),
          },
        ],
      };

      await database.saveProject(complexProject);

      const savedData = (mockDb.put as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(savedData);

      expect(parsed.analysis).toBeDefined();
      expect(parsed.files).toHaveLength(1);
    });
  });

  describe('getProject', () => {
    const mockProject: Project = {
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
    };

    it('should retrieve project by ID', async () => {
      mockDb.get.mockResolvedValue(JSON.stringify(mockProject));

      const result = await database.getProject('project-1');

      expect(mockDb.get).toHaveBeenCalledWith('project:project-1');
      expect(result).toEqual(mockProject);
    });

    it('should return null if project not found', async () => {
      const error: any = new Error('Not found');
      error.code = 'LEVEL_NOT_FOUND';
      mockDb.get.mockRejectedValue(error);

      const result = await database.getProject('nonexistent');

      expect(result).toBeNull();
    });

    it('should throw error for database errors', async () => {
      mockDb.get.mockRejectedValue(new Error('Database error'));

      await expect(database.getProject('project-1')).rejects.toThrow('Database error');
    });

    it('should handle malformed JSON gracefully', async () => {
      mockDb.get.mockResolvedValue('invalid json {');

      await expect(database.getProject('project-1')).rejects.toThrow();
    });
  });

  describe('getAllProjects', () => {
    it('should retrieve all projects sorted by createdAt descending', async () => {
      const project1: Project = {
        id: 'project-1',
        name: 'Project 1',
        description: 'First project',
        status: 'completed',
        createdAt: 1000,
        updatedAt: 1000,
        currentPhase: 'completion',
        agents: [],
        files: [],
        chatHistory: [],
      };

      const project2: Project = {
        id: 'project-2',
        name: 'Project 2',
        description: 'Second project',
        status: 'in_progress',
        createdAt: 2000,
        updatedAt: 2000,
        currentPhase: 'refinement',
        agents: [],
        files: [],
        chatHistory: [],
      };

      const mockIterator = {
        [Symbol.asyncIterator]: async function* () {
          yield ['project:project-1', JSON.stringify(project1)];
          yield ['project:project-2', JSON.stringify(project2)];
        },
      };

      mockDb.iterator.mockReturnValue(mockIterator as any);

      const results = await database.getAllProjects();

      expect(mockDb.iterator).toHaveBeenCalledWith({
        gte: 'project:',
        lte: 'project:\xFF',
      });

      expect(results).toHaveLength(2);
      // Should be sorted newest first
      expect(results[0].id).toBe('project-2');
      expect(results[1].id).toBe('project-1');
    });

    it('should return empty array if no projects exist', async () => {
      const mockIterator = {
        [Symbol.asyncIterator]: async function* () {
          // Yield nothing
        },
      };

      mockDb.iterator.mockReturnValue(mockIterator as any);

      const results = await database.getAllProjects();

      expect(results).toEqual([]);
    });

    it('should handle iterator errors', async () => {
      mockDb.iterator.mockImplementation(() => {
        throw new Error('Iterator failed');
      });

      await expect(database.getAllProjects()).rejects.toThrow('Iterator failed');
    });
  });

  describe('deleteProject', () => {
    it('should delete project by ID', async () => {
      await database.deleteProject('project-1');

      expect(mockDb.del).toHaveBeenCalledWith('project:project-1');
    });

    it('should handle delete errors', async () => {
      mockDb.del.mockRejectedValue(new Error('Delete failed'));

      await expect(database.deleteProject('project-1')).rejects.toThrow('Delete failed');
    });

    it('should not throw if deleting non-existent project', async () => {
      mockDb.del.mockResolvedValue(undefined);

      await expect(database.deleteProject('nonexistent')).resolves.not.toThrow();
    });
  });

  describe('updateProject', () => {
    const existingProject: Project = {
      id: 'project-1',
      name: 'Test Project',
      description: 'Original description',
      status: 'in_progress',
      createdAt: 1000,
      updatedAt: 1000,
      currentPhase: 'specification',
      agents: [],
      files: [],
      chatHistory: [],
    };

    beforeEach(() => {
      mockDb.get.mockResolvedValue(JSON.stringify(existingProject));
    });

    it('should update project fields', async () => {
      const updates = {
        status: 'completed' as const,
        currentPhase: 'completion' as const,
      };

      const result = await database.updateProject('project-1', updates);

      expect(result).toBeTruthy();
      expect(result?.status).toBe('completed');
      expect(result?.currentPhase).toBe('completion');
      expect(result?.description).toBe('Original description');
    });

    it('should update the updatedAt timestamp', async () => {
      const beforeUpdate = Date.now();

      const result = await database.updateProject('project-1', {
        description: 'New description',
      });

      expect(result?.updatedAt).toBeGreaterThanOrEqual(beforeUpdate);
      expect(result?.updatedAt).not.toBe(existingProject.updatedAt);
    });

    it('should return null if project not found', async () => {
      const error: any = new Error('Not found');
      error.code = 'LEVEL_NOT_FOUND';
      mockDb.get.mockRejectedValue(error);

      const result = await database.updateProject('nonexistent', {
        status: 'completed',
      });

      expect(result).toBeNull();
      expect(mockDb.put).not.toHaveBeenCalled();
    });

    it('should save updated project', async () => {
      const updates = { status: 'completed' as const };

      await database.updateProject('project-1', updates);

      expect(mockDb.put).toHaveBeenCalledWith(
        'project:project-1',
        expect.stringContaining('"status":"completed"')
      );
    });

    it('should preserve existing fields when updating', async () => {
      const result = await database.updateProject('project-1', {
        currentPhase: 'architecture',
      });

      expect(result?.name).toBe('Test Project');
      expect(result?.createdAt).toBe(1000);
      expect(result?.agents).toEqual([]);
      expect(result?.files).toEqual([]);
    });

    it('should handle partial updates with complex data', async () => {
      const updates = {
        files: [
          {
            path: 'src/new.ts',
            content: 'new code',
            type: 'code',
            updatedAt: Date.now(),
          },
        ],
      };

      const result = await database.updateProject('project-1', updates);

      expect(result?.files).toHaveLength(1);
      expect(result?.files[0].path).toBe('src/new.ts');
    });
  });

  describe('edge cases and error scenarios', () => {
    it('should handle very long project names', async () => {
      const longName = 'A'.repeat(10000);
      const project: Project = {
        id: 'project-long',
        name: longName,
        description: 'Test',
        status: 'initializing',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        currentPhase: 'specification',
        agents: [],
        files: [],
        chatHistory: [],
      };

      await database.saveProject(project);

      expect(mockDb.put).toHaveBeenCalled();
      const savedData = JSON.parse((mockDb.put as jest.Mock).mock.calls[0][1]);
      expect(savedData.name).toBe(longName);
    });

    it('should handle projects with many files', async () => {
      const manyFiles = Array.from({ length: 1000 }, (_, i) => ({
        path: `src/file${i}.ts`,
        content: 'code',
        type: 'code',
        updatedAt: Date.now(),
      }));

      const project: Project = {
        id: 'project-many-files',
        name: 'Many Files Project',
        description: 'Test',
        status: 'in_progress',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        currentPhase: 'refinement',
        agents: [],
        files: manyFiles,
        chatHistory: [],
      };

      await database.saveProject(project);

      const savedData = JSON.parse((mockDb.put as jest.Mock).mock.calls[0][1]);
      expect(savedData.files).toHaveLength(1000);
    });

    it('should handle special characters in project IDs', async () => {
      const weirdId = 'project-with-#-and-@-and-%-chars';

      await database.deleteProject(weirdId);

      expect(mockDb.del).toHaveBeenCalledWith(`project:${weirdId}`);
    });

    it('should handle concurrent operations', async () => {
      const project1: Project = {
        id: 'concurrent-1',
        name: 'Project 1',
        description: 'Test',
        status: 'initializing',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        currentPhase: 'specification',
        agents: [],
        files: [],
        chatHistory: [],
      };

      const project2: Project = {
        ...project1,
        id: 'concurrent-2',
        name: 'Project 2',
      };

      await Promise.all([
        database.saveProject(project1),
        database.saveProject(project2),
      ]);

      expect(mockDb.put).toHaveBeenCalledTimes(2);
    });
  });
});
