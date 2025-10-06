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
 * Amazon Q Developer CLI client implementation
 * Uses 'q' command with Claude 3.7 Sonnet
 */
export class QClient implements AIClient {
  name = 'Amazon Q Developer';
  type: ClientType = 'amazonq';
  capabilities: ClientCapability[] = [
    { type: 'project_generation', quality: 'good', speed: 'fast' },
    { type: 'file_modification', quality: 'good', speed: 'fast' },
    { type: 'testing', quality: 'good', speed: 'medium' },
    { type: 'refactoring', quality: 'good', speed: 'fast' },
  ];

  /**
   * Check if Amazon Q CLI is available and authenticated
   */
  async checkAvailability(): Promise<ClientStatus> {
    try {
      // Check if Q CLI exists
      const version = execSync('q --version', {
        encoding: 'utf-8',
        stdio: 'pipe',
      }).trim();

      // Check if authenticated
      try {
        execSync('q doctor', {
          encoding: 'utf-8',
          stdio: 'pipe',
        });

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
          error: 'Amazon Q not authenticated. Run: q login',
        };
      }
    } catch {
      return {
        name: this.name,
        type: this.type,
        available: false,
        error: 'Amazon Q CLI not found. Install: brew install amazon-q',
      };
    }
  }

  /**
   * Generate a new project from scratch
   */
  async generateProject(request: ProjectRequest): Promise<GenerationResult> {
    const prompt = this.createProjectPrompt(request);

    try {
      await fs.ensureDir(request.targetDirectory);

      const output = await this.executeQ(prompt, request.targetDirectory);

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
    const prompt = this.createIterativePrompt(request);

    try {
      const output = await this.executeQ(prompt, request.projectPath);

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
    const startTime = Date.now();

    const prompt = `Complete this task:

${request.description}

Target files:
${request.files.join('\n')}

Context: ${request.projectContext}

Provide clean, efficient code.`;

    try {
      const workspacePath = this.getWorkspacePath(request.workspaceId);
      await fs.ensureDir(workspacePath);

      const output = await this.executeQ(prompt, workspacePath);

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
    // Amazon Q free tier or included in Pro subscription
    // Return zero marginal cost
    return {
      estimatedTokens: 0,
      estimatedCost: 0,
      currency: 'USD',
    };
  }

  /**
   * Execute Amazon Q command
   */
  private async executeQ(prompt: string, cwd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const qProcess = spawn('q', ['chat', prompt], {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      qProcess.stdout?.on('data', (data) => {
        const text = data.toString();
        output += text;
        console.log(`[Amazon Q] ${text.trim()}`);
      });

      qProcess.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      qProcess.on('close', (code) => {
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(`Amazon Q CLI exited with code ${code}: ${errorOutput}`));
        }
      });

      qProcess.on('error', (error) => {
        reject(new Error(`Failed to spawn Amazon Q CLI: ${error.message}`));
      });
    });
  }

  /**
   * Create prompt for project generation
   */
  private createProjectPrompt(request: ProjectRequest): string {
    const techStack = request.techStack?.join(', ') || 'Modern stack';
    const requirements = request.requirements?.join('\n') || 'Standard features';

    return `Create project "${request.projectName}"

${request.description}

Stack: ${techStack}
Requirements: ${requirements}

Generate complete project structure.`;
  }

  /**
   * Create prompt for iterative changes
   */
  private createIterativePrompt(request: IterateRequest): string {
    return request.prompt;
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
