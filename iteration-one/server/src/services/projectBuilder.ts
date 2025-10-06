import { Project, ProjectFile, Message } from '@genesis/shared';
import { aiService } from './aiService';
import { ClaudeCodeClient } from './claude-client';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs-extra';
import * as path from 'path';
import { config } from '../config';

export class ProjectBuilder {
  private emitMessage: (projectId: string, message: Message) => void;
  private claudeClient: ClaudeCodeClient;

  constructor(emitMessageFn: (projectId: string, message: Message) => void) {
    this.emitMessage = emitMessageFn;
    this.claudeClient = new ClaudeCodeClient(config.generatedProjectsPath);
  }

  private createMessage(content: string, role: 'genesis' | 'agent' = 'genesis', agentRole?: string, type?: 'info' | 'success' | 'warning' | 'error'): Message {
    return {
      id: uuidv4(),
      role,
      content,
      timestamp: Date.now(),
      agentRole: agentRole as any,
      type,
    };
  }

  private emit(projectId: string, content: string, role: 'genesis' | 'agent' = 'genesis', agentRole?: string, type?: 'info' | 'success' | 'warning' | 'error') {
    const message = this.createMessage(content, role, agentRole, type);
    this.emitMessage(projectId, message);
  }

  async buildProject(project: Project): Promise<{ files: ProjectFile[]; projectPath: string }> {
    // Initialize Claude Code client
    await this.claudeClient.init();

    // Check if Claude Code is available
    const status = await this.claudeClient.checkClaudeStatus();
    if (!status.available) {
      this.emit(project.id, `⚠️ Claude Code not available: ${status.error}`, 'genesis', undefined, 'warning');
      this.emit(project.id, '💡 Install Claude Code from https://claude.ai/code', 'genesis', undefined, 'info');
      return { files: [], projectPath: '' };
    }

    this.emit(project.id, `🤖 Using Claude Code (${status.version}) to generate production code...`, 'genesis', undefined, 'info');

    try {
      const projectSlug = project.name.toLowerCase().replace(/\s+/g, '-');
      const projectPath = path.join(config.generatedProjectsPath, projectSlug);

      // Ensure project directory exists
      await fs.ensureDir(projectPath);

      this.emit(project.id, '📋 Analyzing requirements and generating project structure...', 'agent', 'Architect', 'info');

      const techStack = project.analysis?.technicalPreferences || ['TypeScript', 'React', 'Node.js'];

      // Use Claude Code to generate the complete project
      const result = await this.claudeClient.generateProject({
        id: project.id,
        description: project.description,
        technicalPreferences: techStack,
        targetDirectory: projectPath,
      });

      if (!result.success) {
        throw new Error(result.error || 'Project generation failed');
      }

      this.emit(project.id, `✅ Generated complete project with ${result.files?.length || 0} files`, 'agent', 'Architect', 'success');

      // Read generated files from disk
      const files = await this.readProjectFiles(projectPath);

      this.emit(project.id, `✅ Project written to: ${projectPath}`, 'agent', 'DevOps', 'success');
      this.emit(project.id, `🎉 Project generation complete! Run: cd ${projectSlug} && pnpm install && pnpm dev`, 'genesis', undefined, 'success');

      return { files, projectPath };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.emit(project.id, `❌ Error during code generation: ${errorMsg}`, 'genesis', undefined, 'error');
      throw error;
    }
  }

  private async readProjectFiles(projectPath: string): Promise<ProjectFile[]> {
    const files: ProjectFile[] = [];
    const readDir = async (dir: string, basePath: string = '') => {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.join(basePath, entry.name);

        // Skip node_modules and hidden directories
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
          continue;
        }

        if (entry.isDirectory()) {
          await readDir(fullPath, relativePath);
        } else {
          const content = await fs.readFile(fullPath, 'utf-8');
          files.push({
            path: relativePath,
            content,
            type: this.getFileType(relativePath),
            updatedAt: Date.now(),
          });
        }
      }
    };

    await readDir(projectPath);
    return files;
  }

  private getFileType(filePath: string): string {
    const ext = path.extname(filePath);
    const typeMap: Record<string, string> = {
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.json': 'json',
      '.md': 'markdown',
      '.css': 'css',
      '.html': 'html',
    };
    return typeMap[ext] || 'text';
  }

  private async generateReadme(project: Project, packageJson: any): Promise<string> {
    return `# ${project.name}

${project.description}

## Tech Stack

${Object.keys(packageJson.dependencies || {}).slice(0, 5).map((dep: string) => `- ${dep}`).join('\n')}

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm

### Installation

\`\`\`bash
pnpm install
\`\`\`

### Development

\`\`\`bash
pnpm dev
\`\`\`

### Build

\`\`\`bash
pnpm build
\`\`\`

### Production

\`\`\`bash
pnpm start
\`\`\`

## Project Structure

\`\`\`
${project.name}/
├── src/           # Source code
├── public/        # Static assets
├── package.json   # Dependencies
└── README.md      # This file
\`\`\`

---

**Built with Genesis AI Software Architect** 🤖

Generated on ${new Date().toLocaleDateString()}
`;
  }

  private async writeProjectToDisk(project: Project, files: ProjectFile[]): Promise<string> {
    const projectSlug = project.name.toLowerCase().replace(/\s+/g, '-');
    const projectPath = path.join(config.generatedProjectsPath, projectSlug);

    // Create project directory
    await fs.ensureDir(projectPath);

    // Write all files
    for (const file of files) {
      const filePath = path.join(projectPath, file.path);
      await fs.ensureDir(path.dirname(filePath));
      await fs.writeFile(filePath, file.content, 'utf-8');
    }

    return projectPath;
  }
}
