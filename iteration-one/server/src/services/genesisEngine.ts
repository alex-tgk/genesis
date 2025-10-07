import { Project, Message } from '@genesis/shared';
import { v4 as uuidv4 } from 'uuid';
import { database } from './database';
import { agentManager } from './agentManager';
import { sparcWorkflow } from './sparcWorkflow';

export class GenesisEngine {
  async createProject(prompt: string): Promise<Project> {
    const projectId = uuidv4();
    const agents = agentManager.createAgentTeam();

    // Get initial analysis from ProjectManager agent
    const pmAgent = agents.find(a => a.role === 'ProjectManager');
    let analysis;
    if (pmAgent) {
      analysis = await pmAgent.execute(projectId, {
        project: { description: prompt } as Project
      });
    }

    const project: Project = {
      id: projectId,
      name: this.generateProjectName(prompt),
      description: prompt,
      status: 'initializing',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      currentPhase: 'specification',
      agents: agents.map(a => a.toJSON()),
      files: [],
      chatHistory: [],
      analysis,
    };

    await database.saveProject(project);

    // Start SPARC workflow asynchronously
    setImmediate(async () => {
      const updatedProject = await database.getProject(projectId);
      if (updatedProject) {
        updatedProject.status = 'in_progress';
        await database.saveProject(updatedProject);
        await sparcWorkflow.execute(updatedProject);
      }
    });

    return project;
  }

  async processMessage(projectId: string, messageContent: string): Promise<Message> {
    const project = await database.getProject(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: messageContent,
      timestamp: Date.now(),
    };

    const genesisResponse: Message = {
      id: uuidv4(),
      role: 'genesis',
      content: this.generateResponse(messageContent, project),
      timestamp: Date.now(),
    };

    project.chatHistory.push(userMessage, genesisResponse);
    await database.saveProject(project);

    return genesisResponse;
  }

  private generateProjectName(prompt: string): string {
    const words = prompt.trim().split(/\s+/).filter(w => w.length > 0).slice(0, 3);
    return words
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  private generateResponse(message: string, project: Project): string {
    const lowerMsg = message.toLowerCase();

    if (lowerMsg.includes('status') || lowerMsg.includes('progress')) {
      return `Your project is currently in the ${project.currentPhase} phase. The team is working hard to bring your vision to life!`;
    }

    if (lowerMsg.includes('how long') || lowerMsg.includes('when')) {
      return `The project is progressing well. Each phase takes time to ensure quality. You can track the progress in real-time above.`;
    }

    if (lowerMsg.includes('change') || lowerMsg.includes('modify')) {
      return `I understand you'd like to make changes. In this demo version, modifications after project start are limited. In production, I can adapt the project based on your feedback.`;
    }

    return `Thank you for your message! I'm focused on building your project following the SPARC methodology. Feel free to ask about the project status or any questions you have.`;
  }
}

export const genesisEngine = new GenesisEngine();
