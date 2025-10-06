import { spawn } from 'child_process';
import { execSync } from 'child_process';
import * as fs from 'fs-extra';
import * as path from 'path';
import {
  AIClient,
  ClientType,
  ClientCapability,
  ClientStatus,
  ProjectRequest,
  IterateRequest,
  TaskRequest,
  GenerationResult,
  IterationResult,
  TaskResult,
  CostEstimate,
} from './types';

/**
 * GitHub Copilot CLI client implementation
 * Uses gh copilot or copilot command
 */
export class CopilotClient implements AIClient {
  name = 'GitHub Copilot CLI';
  type: ClientType = 'copilot';
  capabilities: ClientCapability[] = [
    { type: 'file_modification', quality: 'excellent', speed: 'fast' },
    { type: 'code_review', quality: 'good', speed: 'fast' },
    { type: 'refactoring', quality: 'excellent', speed: 'fast' },
    { type: 'project_generation', quality: 'good', speed: 'fast' },
  ];

  private cliCommand: string | null = null;

  /**
   * Check if GitHub Copilot CLI is available
   */
  async checkAvailability(): Promise<ClientStatus> {
    // Try 'gh copilot' first
    try {
      const version = execSync('gh copilot --version', {
        encoding: 'utf-8',
        stdio: 'pipe',
      }).trim();

      this.cliCommand = 'gh copilot';

      return {
        name: this.name,
        type: this.type,
        available: true,
        version,
      };
    } catch {
      // Try standalone 'copilot' command
      try {
        const version = execSync('copilot --version', {
          encoding: 'utf-8',
          stdio: 'pipe',
        }).trim();

        this.cliCommand = 'copilot';

        return {
          name: this.name,
          type: this.type,
          available: true,
          version,
        };
      } catch {
        return {
          name: this.name,
          type: this.type,
          available: false,
          error: 'GitHub Copilot CLI not found. Install: gh extension install github/gh-copilot',
        };
      }
    }
  }

  /**
   * Generate a new project from scratch
   */
  async generateProject(request: ProjectRequest): Promise<GenerationResult> {
    if (!this.cliCommand) {
      await this.checkAvailability();
      if (!this.cliCommand) {
        throw new Error('Copilot CLI not available');
      }
    }

    const prompt = this.createProjectPrompt(request);

    try {
      await fs.ensureDir(request.targetDirectory);

      const output = await this.executeCopilot(prompt, request.targetDirectory);

      const files = await this.getGeneratedFiles(request.targetDirectory);

      return {
        success: true,
        output,
        files,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Apply iterative changes to existing project
   */
  async applyChanges(request: IterateRequest): Promise<IterationResult> {
    if (!this.cliCommand) {
      await this.checkAvailability();
      if (!this.cliCommand) {
        throw new Error('Copilot CLI not available');
      }
    }

    const prompt = this.createIterativePrompt(request);

    try {
      const output = await this.executeCopilot(prompt, request.projectPath);

      const filesModified = await this.detectModifiedFiles(request.projectPath);

      return {
        success: true,
        output,
        filesModified,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Execute a specific task (for orchestration)
   */
  async executeTask(request: TaskRequest): Promise<TaskResult> {
    if (!this.cliCommand) {
      await this.checkAvailability();
      if (!this.cliCommand) {
        throw new Error('Copilot CLI not available');
      }
    }

    const startTime = Date.now();

    const prompt = `Task: ${request.description}

Files to work on:
${request.files.join('\n')}

Context:
${request.projectContext}

Complete this task efficiently with clean, production-ready code.`;

    try {
      const workspacePath = this.getWorkspacePath(request.workspaceId);
      await fs.ensureDir(workspacePath);

      const output = await this.executeCopilot(prompt, workspacePath);

      return {
        taskId: request.taskId,
        success: true,
        description: request.description,
        complexity: request.complexity,
        filesModified: request.files,
        output,
        executionTime: Date.now() - startTime,
      };
    } catch (error) {
      return {
        taskId: request.taskId,
        success: false,
        description: request.description,
        complexity: request.complexity,
        filesModified: [],
        error: error instanceof Error ? error.message : String(error),
        executionTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Estimate cost for a request
   */
  async estimateCost(
    _request: ProjectRequest | IterateRequest | TaskRequest
  ): Promise<CostEstimate> {
    // Copilot is included in subscription ($10/month unlimited)
    // Return zero marginal cost
    return {
      estimatedTokens: 0,
      estimatedCost: 0,
      currency: 'USD',
    };
  }

  /**
   * Execute Copilot CLI command
   */
  private async executeCopilot(prompt: string, cwd: string): Promise<string> {
    if (!this.cliCommand) {
      throw new Error('Copilot CLI command not determined');
    }

    return new Promise((resolve, reject) => {
      if (!this.cliCommand) {
        reject(new Error('Copilot CLI command not determined'));
        return;
      }

      // Use programmatic mode with -p flag
      const args = this.cliCommand === 'gh copilot' ? ['copilot', '-p', prompt] : ['-p', prompt];

      const copilotProcess = spawn(this.cliCommand.split(' ')[0], args, {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      copilotProcess.stdout?.on('data', (data) => {
        const text = data.toString();
        output += text;
        console.log(`[Copilot] ${text.trim()}`);
      });

      copilotProcess.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      copilotProcess.on('close', (code) => {
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(`Copilot CLI exited with code ${code}: ${errorOutput}`));
        }
      });

      copilotProcess.on('error', (error) => {
        reject(new Error(`Failed to spawn Copilot CLI: ${error.message}`));
      });
    });
  }

  /**
   * Create prompt for project generation
   */
  private createProjectPrompt(request: ProjectRequest): string {
    const techStack = request.techStack?.join(', ') || 'Modern best practices';
    const requirements = request.requirements?.join('\n- ') || 'Standard features';

    return `Generate project: ${request.projectName}

Description: ${request.description}

Tech stack: ${techStack}

Requirements:
- ${requirements}

Create complete project with all files, configs, and code.`;
  }

  /**
   * Create prompt for iterative changes
   */
  private createIterativePrompt(request: IterateRequest): string {
    const context = request.filesContext
      ? `\nFiles: ${request.filesContext.join(', ')}`
      : '';

    return `${request.prompt}${context}

Apply changes maintaining quality and consistency.`;
  }

  /**
   * Get list of generated files in directory
   */
  private async getGeneratedFiles(dir: string): Promise<string[]> {
    const files: string[] = [];

    async function scan(currentDir: string, relativePath = '') {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        if (['node_modules', '.git', 'dist', 'build', '.cache'].includes(entry.name)) {
          continue;
        }

        const relPath = path.join(relativePath, entry.name);

        if (entry.isDirectory()) {
          await scan(path.join(currentDir, entry.name), relPath);
        } else {
          files.push(relPath);
        }
      }
    }

    await scan(dir);
    return files;
  }

  /**
   * Detect modified files
   */
  private async detectModifiedFiles(projectPath: string): Promise<string[]> {
    try {
      const diff = execSync('git diff --name-only', {
        cwd: projectPath,
        encoding: 'utf-8',
        stdio: 'pipe',
      });

      return diff.split('\n').filter((f) => f.trim());
    } catch {
      return [];
    }
  }

  /**
   * Get workspace path for isolated execution
   */
  private getWorkspacePath(workspaceId: string): string {
    return path.join(process.cwd(), 'workspaces', workspaceId);
  }
}
