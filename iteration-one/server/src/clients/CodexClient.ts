import { spawn, execSync } from 'child_process';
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
 * Codex CLI client implementation
 * Uses 'codex' command for AI-powered code generation
 */
export class CodexClient implements AIClient {
  name = 'Codex CLI';
  type: ClientType = 'codex';
  capabilities: ClientCapability[] = [
    { type: 'project_generation', quality: 'excellent', speed: 'medium' },
    { type: 'file_modification', quality: 'excellent', speed: 'fast' },
    { type: 'code_review', quality: 'excellent', speed: 'fast' },
    { type: 'refactoring', quality: 'good', speed: 'fast' },
  ];

  /**
   * Check if Codex CLI is available
   */
  async checkAvailability(): Promise<ClientStatus> {
    const cliPath = this.getCliPath();

    if (!cliPath) {
      return {
        name: this.name,
        type: this.type,
        available: false,
        error: 'Codex CLI not found in PATH',
      };
    }

    try {
      const version = execSync(`${cliPath} --version`, {
        encoding: 'utf-8',
        stdio: 'pipe',
      }).trim();

      return {
        name: this.name,
        type: this.type,
        available: true,
        version,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);

      return {
        name: this.name,
        type: this.type,
        available: false,
        error: `Codex CLI error: ${errorMsg}`,
      };
    }
  }

  /**
   * Generate a complete project
   */
  async generateProject(request: ProjectRequest): Promise<GenerationResult> {
    const prompt = this.buildProjectPrompt(request);

    return new Promise((resolve) => {
      const process = spawn('codex', [prompt], {
        cwd: request.targetDirectory,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      process.stdout?.on('data', (data: Buffer) => {
        const chunk = data.toString();
        output += chunk;
        console.log(`[Codex] ${chunk.trim()}`);
      });

      process.stderr?.on('data', (data: Buffer) => {
        errorOutput += data.toString();
      });

      const timeoutId = setTimeout(() => {
        if (!process.killed) {
          process.kill('SIGTERM');
          resolve({
            success: false,
            error: 'Codex process timed out after 10 minutes',
          });
        }
      }, 10 * 60 * 1000);

      process.on('close', (code: number) => {
        clearTimeout(timeoutId);

        if (code === 0) {
          const files = this.parseModifiedFiles(output);

          resolve({
            success: true,
            files,
          });
        } else {
          resolve({
            success: false,
            error: `Codex exited with code ${code}: ${errorOutput}`,
          });
        }
      });

      process.on('error', (error: Error) => {
        clearTimeout(timeoutId);
        resolve({
          success: false,
          error: `Failed to start Codex: ${error.message}`,
        });
      });
    });
  }

  /**
   * Apply iterative changes to a project
   */
  async applyChanges(request: IterateRequest): Promise<IterationResult> {
    const prompt = this.buildIteratePrompt(request);

    return new Promise((resolve) => {
      const process = spawn('codex', [prompt], {
        cwd: request.projectPath,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      process.stdout?.on('data', (data: Buffer) => {
        const chunk = data.toString();
        output += chunk;
        console.log(`[Codex] ${chunk.trim()}`);
      });

      process.stderr?.on('data', (data: Buffer) => {
        errorOutput += data.toString();
      });

      const timeoutId = setTimeout(() => {
        if (!process.killed) {
          process.kill('SIGTERM');
          resolve({
            success: false,
            filesModified: [],
            error: 'Codex process timed out after 5 minutes',
          });
        }
      }, 5 * 60 * 1000);

      process.on('close', (code: number) => {
        clearTimeout(timeoutId);

        if (code === 0) {
          const filesModified = this.parseModifiedFiles(output);

          resolve({
            success: true,
            filesModified,
          });
        } else {
          resolve({
            success: false,
            filesModified: [],
            error: `Codex exited with code ${code}: ${errorOutput}`,
          });
        }
      });

      process.on('error', (error: Error) => {
        clearTimeout(timeoutId);
        resolve({
          success: false,
          filesModified: [],
          error: `Failed to start Codex: ${error.message}`,
        });
      });
    });
  }

  /**
   * Execute a single task
   */
  async executeTask(request: TaskRequest): Promise<TaskResult> {
    // Codex CLI doesn't have a specific task execution mode
    // Delegate to applyChanges
    return {
      taskId: request.taskId,
      success: false,
      description: request.description,
      complexity: request.complexity,
      filesModified: [],
      output: '',
      error: 'Task execution not supported directly by Codex. Use applyChanges instead.',
    };
  }

  /**
   * Estimate cost for a request
   */
  async estimateCost(_request: ProjectRequest | IterateRequest): Promise<CostEstimate> {
    // Codex pricing depends on usage
    return {
      estimatedTokens: 5000,
      estimatedCost: 0.10,
      currency: 'USD',
    };
  }

  /**
   * Build project generation prompt
   */
  private buildProjectPrompt(request: ProjectRequest): string {
    const techStack = request.techStack?.join(', ') || 'TypeScript, React, Node.js';

    return `Generate a complete ${techStack} project: ${request.description}

Target Directory: ${request.targetDirectory}

Requirements:
- Complete, production-ready code
- All necessary dependencies in package.json
- TypeScript with strict mode
- Proper error handling and validation
- Clean, well-documented code
- README with setup instructions

Create all files needed for a working application.`;
  }

  /**
   * Build iteration prompt
   */
  private buildIteratePrompt(request: IterateRequest): string {
    return `Apply the following changes to the existing project:

${request.prompt}

Project Path: ${request.projectPath}

Requirements:
- Maintain existing code quality
- Follow the project's conventions
- Add proper error handling
- Update documentation as needed

Make the necessary changes to fulfill this request.`;
  }

  /**
   * Parse modified files from output
   */
  private parseModifiedFiles(output: string): string[] {
    const filePattern = /(?:Created|Modified|Updated|Writing|Wrote|Edited)\s+(?:file\s+)?['"]?([^\s'"]+\.(?:ts|tsx|js|jsx|json|md|css|html|yaml|yml))['"]?/gi;
    const matches = output.matchAll(filePattern);
    const files: string[] = [];

    for (const match of matches) {
      if (match[1]) {
        files.push(match[1]);
      }
    }

    return [...new Set(files)]; // Remove duplicates
  }

  /**
   * Get Codex CLI path
   */
  private getCliPath(): string | null {
    const paths = [
      'codex',
      '/usr/local/bin/codex',
      '/opt/homebrew/bin/codex',
    ];

    for (const path of paths) {
      try {
        execSync(`${path} --version`, { stdio: 'ignore' });
        return path;
      } catch {
        continue;
      }
    }

    return null;
  }
}
