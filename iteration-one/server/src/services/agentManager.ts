import { Agent } from '../agents/Agent';
import { ProjectManagerAgent } from '../agents/ProjectManagerAgent';
import { ArchitectAgent } from '../agents/ArchitectAgent';
import { BackendAgent } from '../agents/BackendAgent';
import { FrontendAgent } from '../agents/FrontendAgent';
import { QAAgent } from '../agents/QAAgent';
import { DevOpsAgent } from '../agents/DevOpsAgent';

export class AgentManager {
  createAgentTeam(): Agent[] {
    return [
      new ProjectManagerAgent(),
      new ArchitectAgent(),
      new BackendAgent(),
      new FrontendAgent(),
      new QAAgent(),
      new DevOpsAgent(),
    ];
  }

  getAgent(agents: Agent[], role: string): Agent | undefined {
    return agents.find(agent => agent && agent.role === role);
  }
}

export const agentManager = new AgentManager();
