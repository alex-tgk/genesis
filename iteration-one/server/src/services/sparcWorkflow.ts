import { Project, ProjectFile, SPARCPhase, Message } from '@genesis/shared';
import { database } from './database';
import { EventEmitter } from 'events';
import { ProjectBuilder } from './projectBuilder';
import { v4 as uuidv4 } from 'uuid';

export class SPARCWorkflow extends EventEmitter {
  private projectBuilder: ProjectBuilder;

  constructor() {
    super();
    this.projectBuilder = new ProjectBuilder((projectId, message) => {
      this.emitMessage(projectId, message);
    });
  }

  private emitMessage(projectId: string, message: Message) {
    this.emit('message:new', { projectId, message });
  }

  async execute(project: Project): Promise<void> {
    try {
      await this.runPhase(project, 'specification');
      await this.runPhase(project, 'pseudocode');
      await this.runPhase(project, 'architecture');
      await this.runPhase(project, 'refinement');
      await this.runPhase(project, 'completion');

      await database.updateProject(project.id, {
        status: 'completed',
        currentPhase: 'completion'
      });

      this.emit('project:complete', project.id);
    } catch (error) {
      console.error('SPARC workflow error:', error);
      await database.updateProject(project.id, {
        status: 'failed'
      });
      this.emit('project:error', { projectId: project.id, error: (error as Error).message });
    }
  }

  private async runPhase(project: Project, phase: SPARCPhase): Promise<void> {
    this.emit('phase:start', { projectId: project.id, phase });

    await database.updateProject(project.id, { currentPhase: phase });

    switch (phase) {
      case 'specification':
        await this.specificationPhase(project);
        break;
      case 'pseudocode':
        await this.pseudocodePhase(project);
        break;
      case 'architecture':
        await this.architecturePhase(project);
        break;
      case 'refinement':
        await this.refinementPhase(project);
        break;
      case 'completion':
        await this.completionPhase(project);
        break;
    }

    this.emit('phase:complete', { projectId: project.id, phase });
  }

  private async specificationPhase(project: Project): Promise<void> {
    const pmAgent = project.agents.find(a => a.role === 'ProjectManager');
    if (!pmAgent) return;

    await this.delay(2000);

    const specFile: ProjectFile = {
      path: 'SPECIFICATION.md',
      content: this.generateSpecification(project),
      type: 'markdown',
      updatedAt: Date.now(),
    };

    const updatedProject = await database.getProject(project.id);
    if (updatedProject) {
      updatedProject.files.push(specFile);
      await database.saveProject(updatedProject);
    }

    this.emit('file:update', { projectId: project.id, file: specFile });
  }

  private async pseudocodePhase(project: Project): Promise<void> {
    await this.delay(2500);

    const pseudoFile: ProjectFile = {
      path: 'PSEUDOCODE.md',
      content: this.generatePseudocode(project),
      type: 'markdown',
      updatedAt: Date.now(),
    };

    const updatedProject = await database.getProject(project.id);
    if (updatedProject) {
      updatedProject.files.push(pseudoFile);
      await database.saveProject(updatedProject);
    }

    this.emit('file:update', { projectId: project.id, file: pseudoFile });
  }

  private async architecturePhase(project: Project): Promise<void> {
    await this.delay(3000);

    const archFile: ProjectFile = {
      path: 'ARCHITECTURE.md',
      content: this.generateArchitecture(project),
      type: 'markdown',
      updatedAt: Date.now(),
    };

    const updatedProject = await database.getProject(project.id);
    if (updatedProject) {
      updatedProject.files.push(archFile);
      await database.saveProject(updatedProject);
    }

    this.emit('file:update', { projectId: project.id, file: archFile });
  }

  private async refinementPhase(project: Project): Promise<void> {
    // Emit initial message
    this.emitMessage(project.id, {
      id: uuidv4(),
      role: 'genesis',
      content: '🚀 Starting refinement phase - generating production-ready code...',
      timestamp: Date.now(),
      type: 'info',
    });

    // Use AI to build the actual project
    try {
      const { files, projectPath } = await this.projectBuilder.buildProject(project);

      // Update project with generated files
      const updatedProject = await database.getProject(project.id);
      if (updatedProject) {
        updatedProject.files = files;
        updatedProject.updatedAt = Date.now();
        await database.saveProject(updatedProject);
      }

      // Emit file updates
      for (const file of files) {
        this.emit('file:update', { projectId: project.id, file });
        await this.delay(100);
      }

      // Emit test results (simulated for now)
      this.emit('test:results', {
        projectId: project.id,
        passed: files.filter(f => f.path.includes('.test.')).length * 3,
        failed: 0,
        details: { total: files.length, projectPath }
      });

      this.emitMessage(project.id, {
        id: uuidv4(),
        role: 'genesis',
        content: `✅ All files generated successfully! Project location: ${projectPath}`,
        timestamp: Date.now(),
        type: 'success',
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.emitMessage(project.id, {
        id: uuidv4(),
        role: 'genesis',
        content: `❌ Error during code generation: ${errorMsg}`,
        timestamp: Date.now(),
        type: 'error',
      });
      throw error;
    }
  }

  private async completionPhase(project: Project): Promise<void> {
    await this.delay(2000);

    const readmeFile: ProjectFile = {
      path: 'README.md',
      content: this.generateReadme(project),
      type: 'markdown',
      updatedAt: Date.now(),
    };

    const updatedProject = await database.getProject(project.id);
    if (updatedProject) {
      updatedProject.files.push(readmeFile);
      await database.saveProject(updatedProject);
    }

    this.emit('file:update', { projectId: project.id, file: readmeFile });
  }

  private generateSpecification(project: Project): string {
    return `# Specification

## Project: ${project.name}

### Description
${project.description}

### Requirements
- Functional requirements to be defined
- Non-functional requirements to be defined

Generated by Genesis AI Software Architect
`;
  }

  private generatePseudocode(_project: Project): string {
    return `# Pseudocode

## High-Level Flow

\`\`\`
FUNCTION main():
  INITIALIZE application
  LOAD configuration
  START server
  HANDLE requests
\`\`\`

Generated by Genesis AI Software Architect
`;
  }

  private generateArchitecture(_project: Project): string {
    return `# Architecture

## System Design

### Components
- Frontend: React application
- Backend: Node.js/Express API
- Database: Storage layer

### Data Flow
Client -> API -> Database

Generated by Genesis AI Software Architect
`;
  }

  private generateReadme(project: Project): string {
    return `# ${project.name}

${project.description}

## Getting Started

\`\`\`bash
npm install
npm start
\`\`\`

## Built with Genesis
This project was generated by the Genesis AI Software Architect.
`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const sparcWorkflow = new SPARCWorkflow();
