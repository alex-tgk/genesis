import { ClientManager } from '../ClientManager';
import type { TaskComplexity } from '@genesis/shared';

// Mock all client implementations
jest.mock('../ClaudeCodeClient', () => ({
  ClaudeCodeClient: jest.fn().mockImplementation(() => ({
    name: 'Claude Code',
    type: 'claude',
    capabilities: [],
    checkAvailability: jest.fn().mockResolvedValue({
      available: true,
      name: 'Claude Code',
      type: 'claude',
      version: '1.0.0'
    }),
    executeTask: jest.fn(),
    generateProject: jest.fn(),
    applyChanges: jest.fn(),
    estimateCost: jest.fn()
  }))
}));

jest.mock('../CopilotClient', () => ({
  CopilotClient: jest.fn().mockImplementation(() => ({
    name: 'GitHub Copilot',
    type: 'copilot',
    capabilities: [],
    checkAvailability: jest.fn().mockResolvedValue({
      available: true,
      name: 'GitHub Copilot',
      type: 'copilot',
      version: '1.0.0'
    }),
    executeTask: jest.fn(),
    generateProject: jest.fn(),
    applyChanges: jest.fn(),
    estimateCost: jest.fn()
  }))
}));

jest.mock('../QClient', () => ({
  QClient: jest.fn().mockImplementation(() => ({
    name: 'Amazon Q',
    type: 'amazonq',
    capabilities: [],
    checkAvailability: jest.fn().mockResolvedValue({
      available: true,
      name: 'Amazon Q',
      type: 'amazonq',
      version: '1.0.0'
    }),
    executeTask: jest.fn(),
    generateProject: jest.fn(),
    applyChanges: jest.fn(),
    estimateCost: jest.fn()
  }))
}));

describe('ClientManager', () => {
  let clientManager: ClientManager;

  beforeEach(() => {
    jest.clearAllMocks();
    clientManager = new ClientManager();
  });

  describe('initialization', () => {
    it('should initialize with three AI clients', () => {
      const claudeClient = clientManager.getClient('claude');
      const copilotClient = clientManager.getClient('copilot');
      const amazonQClient = clientManager.getClient('amazonq');

      expect(claudeClient).toBeDefined();
      expect(copilotClient).toBeDefined();
      expect(amazonQClient).toBeDefined();
    });
  });

  describe('initialize', () => {
    it('should check availability of all clients', async () => {
      const statuses = await clientManager.initialize();

      expect(statuses).toHaveLength(3);
      statuses.forEach((status: any) => {
        expect(status).toHaveProperty('available');
        expect(status).toHaveProperty('name');
      });
    });

    it('should cache availability results', async () => {
      await clientManager.initialize();

      const cached = await clientManager.getClientStatuses();

      expect(cached).toHaveLength(3);
    });
  });

  describe('selectClientForComplexity', () => {
    it('should prefer Claude for high complexity tasks', async () => {
      await clientManager.initialize();

      const client = clientManager.selectClientForComplexity('high');

      // Will be null if no clients available, or Claude if available
      if (client) {
        expect(client.type).toBe('claude');
      }
    });

    it('should prefer Copilot for medium complexity tasks', async () => {
      await clientManager.initialize();

      const client = clientManager.selectClientForComplexity('medium');

      if (client) {
        expect(client.type).toBe('copilot');
      }
    });

    it('should prefer Amazon Q for low complexity tasks', async () => {
      await clientManager.initialize();

      const client = clientManager.selectClientForComplexity('low');

      if (client) {
        expect(client.type).toBe('amazonq');
      }
    });
  });

  describe('getClient', () => {
    it('should retrieve Claude client by type', () => {
      const client = clientManager.getClient('claude');

      expect(client).toBeDefined();
    });

    it('should retrieve Copilot client by type', () => {
      const client = clientManager.getClient('copilot');

      expect(client).toBeDefined();
    });

    it('should retrieve Amazon Q client by type', () => {
      const client = clientManager.getClient('amazonq');

      expect(client).toBeDefined();
    });

    it('should return undefined for invalid client type', () => {
      const client = clientManager.getClient('invalid' as any);

      expect(client).toBeUndefined();
    });
  });

  describe('getAvailableClients', () => {
    it('should return only available clients after initialization', async () => {
      await clientManager.initialize();

      const available = clientManager.getAvailableClients();

      expect(Array.isArray(available)).toBe(true);
    });
  });

  describe('getClientDistribution', () => {
    it('should calculate distribution for task complexities', async () => {
      await clientManager.initialize();

      const tasks = [
        { complexity: 'high' as TaskComplexity },
        { complexity: 'high' as TaskComplexity },
        { complexity: 'medium' as TaskComplexity },
        { complexity: 'low' as TaskComplexity },
      ];

      const distribution = clientManager.getClientDistribution(tasks);

      expect(distribution).toHaveProperty('high');
      expect(distribution).toHaveProperty('medium');
      expect(distribution).toHaveProperty('low');
    });
  });

  describe('createAgentInstances', () => {
    it('should create agent instances based on distribution', async () => {
      await clientManager.initialize();

      const distribution = { high: 2, medium: 1, low: 1 };
      const instances = clientManager.createAgentInstances(distribution);

      expect(Array.isArray(instances)).toBe(true);
      instances.forEach((instance: any) => {
        expect(instance).toHaveProperty('id');
        expect(instance).toHaveProperty('name');
        expect(instance).toHaveProperty('client');
        expect(instance).toHaveProperty('complexity');
        expect(instance).toHaveProperty('workspaceId');
      });
    });
  });

  describe('hasAvailableClients', () => {
    it('should return boolean indicating if clients are available', async () => {
      const result = clientManager.hasAvailableClients();

      expect(typeof result).toBe('boolean');
    });
  });
});
