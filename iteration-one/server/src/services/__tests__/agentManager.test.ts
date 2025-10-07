import { AgentManager } from '../agentManager';
import { ProjectManagerAgent } from '../../agents/ProjectManagerAgent';
import { ArchitectAgent } from '../../agents/ArchitectAgent';
import { BackendAgent } from '../../agents/BackendAgent';
import { FrontendAgent } from '../../agents/FrontendAgent';
import { QAAgent } from '../../agents/QAAgent';
import { DevOpsAgent } from '../../agents/DevOpsAgent';

// Mock all agent classes
jest.mock('../../agents/ProjectManagerAgent');
jest.mock('../../agents/ArchitectAgent');
jest.mock('../../agents/BackendAgent');
jest.mock('../../agents/FrontendAgent');
jest.mock('../../agents/QAAgent');
jest.mock('../../agents/DevOpsAgent');

describe('AgentManager', () => {
  let agentManager: AgentManager;

  beforeEach(() => {
    jest.clearAllMocks();
    agentManager = new AgentManager();

    // Setup mock implementations
    (ProjectManagerAgent as jest.Mock).mockImplementation(() => ({
      role: 'ProjectManager',
      id: 'pm-agent',
    }));

    (ArchitectAgent as jest.Mock).mockImplementation(() => ({
      role: 'Architect',
      id: 'arch-agent',
    }));

    (BackendAgent as jest.Mock).mockImplementation(() => ({
      role: 'Backend',
      id: 'backend-agent',
    }));

    (FrontendAgent as jest.Mock).mockImplementation(() => ({
      role: 'Frontend',
      id: 'frontend-agent',
    }));

    (QAAgent as jest.Mock).mockImplementation(() => ({
      role: 'QA',
      id: 'qa-agent',
    }));

    (DevOpsAgent as jest.Mock).mockImplementation(() => ({
      role: 'DevOps',
      id: 'devops-agent',
    }));
  });

  describe('createAgentTeam', () => {
    it('should create all six agents', () => {
      const agents = agentManager.createAgentTeam();

      expect(agents).toHaveLength(6);
    });

    it('should create ProjectManager agent', () => {
      const agents = agentManager.createAgentTeam();

      expect(ProjectManagerAgent).toHaveBeenCalledTimes(1);
      expect(agents.find(a => a.role === 'ProjectManager')).toBeDefined();
    });

    it('should create Architect agent', () => {
      const agents = agentManager.createAgentTeam();

      expect(ArchitectAgent).toHaveBeenCalledTimes(1);
      expect(agents.find(a => a.role === 'Architect')).toBeDefined();
    });

    it('should create Backend agent', () => {
      const agents = agentManager.createAgentTeam();

      expect(BackendAgent).toHaveBeenCalledTimes(1);
      expect(agents.find(a => a.role === 'Backend')).toBeDefined();
    });

    it('should create Frontend agent', () => {
      const agents = agentManager.createAgentTeam();

      expect(FrontendAgent).toHaveBeenCalledTimes(1);
      expect(agents.find(a => a.role === 'Frontend')).toBeDefined();
    });

    it('should create QA agent', () => {
      const agents = agentManager.createAgentTeam();

      expect(QAAgent).toHaveBeenCalledTimes(1);
      expect(agents.find(a => a.role === 'QA')).toBeDefined();
    });

    it('should create DevOps agent', () => {
      const agents = agentManager.createAgentTeam();

      expect(DevOpsAgent).toHaveBeenCalledTimes(1);
      expect(agents.find(a => a.role === 'DevOps')).toBeDefined();
    });

    it('should create agents in correct order', () => {
      const agents = agentManager.createAgentTeam();

      expect(agents[0].role).toBe('ProjectManager');
      expect(agents[1].role).toBe('Architect');
      expect(agents[2].role).toBe('Backend');
      expect(agents[3].role).toBe('Frontend');
      expect(agents[4].role).toBe('QA');
      expect(agents[5].role).toBe('DevOps');
    });

    it('should create new instances each time', () => {
      const team1 = agentManager.createAgentTeam();
      const team2 = agentManager.createAgentTeam();

      expect(ProjectManagerAgent).toHaveBeenCalledTimes(2);
      expect(team1).not.toBe(team2);
    });

    it('should handle agent construction errors gracefully', () => {
      (ProjectManagerAgent as jest.Mock).mockImplementation(() => {
        throw new Error('Failed to create agent');
      });

      expect(() => agentManager.createAgentTeam()).toThrow('Failed to create agent');
    });
  });

  describe('getAgent', () => {
    let mockAgents: any[];

    beforeEach(() => {
      mockAgents = [
        { role: 'ProjectManager', id: 'pm-1' },
        { role: 'Architect', id: 'arch-1' },
        { role: 'Backend', id: 'backend-1' },
        { role: 'Frontend', id: 'frontend-1' },
        { role: 'QA', id: 'qa-1' },
        { role: 'DevOps', id: 'devops-1' },
      ];
    });

    it('should find agent by role', () => {
      const agent = agentManager.getAgent(mockAgents, 'ProjectManager');

      expect(agent).toBeDefined();
      expect(agent?.role).toBe('ProjectManager');
    });

    it('should find Architect agent', () => {
      const agent = agentManager.getAgent(mockAgents, 'Architect');

      expect(agent?.role).toBe('Architect');
    });

    it('should find Backend agent', () => {
      const agent = agentManager.getAgent(mockAgents, 'Backend');

      expect(agent?.role).toBe('Backend');
    });

    it('should find Frontend agent', () => {
      const agent = agentManager.getAgent(mockAgents, 'Frontend');

      expect(agent?.role).toBe('Frontend');
    });

    it('should find QA agent', () => {
      const agent = agentManager.getAgent(mockAgents, 'QA');

      expect(agent?.role).toBe('QA');
    });

    it('should find DevOps agent', () => {
      const agent = agentManager.getAgent(mockAgents, 'DevOps');

      expect(agent?.role).toBe('DevOps');
    });

    it('should return undefined for non-existent role', () => {
      const agent = agentManager.getAgent(mockAgents, 'NonExistent');

      expect(agent).toBeUndefined();
    });

    it('should return undefined for empty array', () => {
      const agent = agentManager.getAgent([], 'ProjectManager');

      expect(agent).toBeUndefined();
    });

    it('should be case sensitive', () => {
      const agent = agentManager.getAgent(mockAgents, 'projectmanager');

      expect(agent).toBeUndefined();
    });

    it('should return first match if multiple agents have same role', () => {
      const duplicateAgents = [
        { role: 'Backend', id: 'backend-1' },
        { role: 'Backend', id: 'backend-2' },
      ] as any;

      const agent = agentManager.getAgent(duplicateAgents, 'Backend');

      expect(agent?.id).toBe('backend-1');
    });

    it('should handle null role gracefully', () => {
      const agent = agentManager.getAgent(mockAgents, null as any);

      expect(agent).toBeUndefined();
    });

    it('should handle undefined role gracefully', () => {
      const agent = agentManager.getAgent(mockAgents, undefined as any);

      expect(agent).toBeUndefined();
    });
  });

  describe('integration scenarios', () => {
    it('should create team and find all agents', () => {
      const team = agentManager.createAgentTeam();

      expect(agentManager.getAgent(team, 'ProjectManager')).toBeDefined();
      expect(agentManager.getAgent(team, 'Architect')).toBeDefined();
      expect(agentManager.getAgent(team, 'Backend')).toBeDefined();
      expect(agentManager.getAgent(team, 'Frontend')).toBeDefined();
      expect(agentManager.getAgent(team, 'QA')).toBeDefined();
      expect(agentManager.getAgent(team, 'DevOps')).toBeDefined();
    });

    it('should handle multiple teams independently', () => {
      const team1 = agentManager.createAgentTeam();
      const team2 = agentManager.createAgentTeam();

      const pm1 = agentManager.getAgent(team1, 'ProjectManager');
      const pm2 = agentManager.getAgent(team2, 'ProjectManager');

      expect(pm1).toBeDefined();
      expect(pm2).toBeDefined();
      expect(pm1).not.toBe(pm2);
    });
  });

  describe('edge cases', () => {
    it('should handle agents array with null elements', () => {
      const agentsWithNull = [
        { role: 'ProjectManager', id: 'pm-1' },
        null,
        { role: 'Backend', id: 'backend-1' },
      ];

      const agent = agentManager.getAgent(agentsWithNull as any, 'Backend');

      expect(agent?.role).toBe('Backend');
    });

    it('should handle agents with missing role property', () => {
      const agentsWithMissingRole = [
        { id: 'agent-1' },
        { role: 'Backend', id: 'backend-1' },
      ];

      const agent = agentManager.getAgent(agentsWithMissingRole as any, 'Backend');

      expect(agent?.role).toBe('Backend');
    });
  });
});
