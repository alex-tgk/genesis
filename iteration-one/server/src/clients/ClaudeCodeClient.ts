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
 * Claude Code CLI client implementation
 * Uses the claude-code CLI for code generation and modification
 */
export class ClaudeCodeClient implements AIClient {
  name = 'Claude Code CLI';
  type: ClientType = 'claude';
  capabilities: ClientCapability[] = [
    { type: 'project_generation', quality: 'excellent', speed: 'medium' },
    { type: 'file_modification', quality: 'excellent', speed: 'fast' },
    { type: 'code_review', quality: 'excellent', speed: 'fast' },
    { type: 'refactoring', quality: 'excellent', speed: 'medium' },
  ];

  private cliPath: string;

  constructor() {
    this.cliPath = 'claude-code'; // Assumes it's in PATH
  }

  /**
   * Check if Claude Code CLI is available
   */
  async checkAvailability(): Promise<ClientStatus> {
    try {
      const version = execSync('claude-code --version', {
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
      return {
        name: this.name,
        type: this.type,
        available: false,
        error: 'Claude Code CLI not found. Install from https://claude.com/claude-code',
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

      const output = await this.executeClaude(prompt, request.targetDirectory);

      // Get list of generated files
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
      const output = await this.executeClaude(prompt, request.projectPath);

      // Detect modified files (simplified - in production would track git diff)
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

    const prompt = `You are working on a specific task as part of a larger orchestrated project.

TASK ID: ${request.taskId}
COMPLEXITY: ${request.complexity}
WORKSPACE: ${request.workspaceId}

TASK DESCRIPTION:
${request.description}

FILES TO WORK ON:
${request.files.join('\n')}

PROJECT CONTEXT:
${request.projectContext}

INSTRUCTIONS:
1. Focus ONLY on this specific task
2. Modify/create the files listed above
3. Ensure code quality and best practices
4. Add appropriate error handling
5. Include brief comments where needed

Complete this task now:`;

    try {
      const workspacePath = this.getWorkspacePath(request.workspaceId);
      await fs.ensureDir(workspacePath);

      const output = await this.executeClaude(prompt, workspacePath);

      const filesModified = request.files; // Simplification

      return {
        taskId: request.taskId,
        success: true,
        description: request.description,
        complexity: request.complexity,
        filesModified,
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
    request: ProjectRequest | IterateRequest | TaskRequest
  ): Promise<CostEstimate> {
    // Rough estimation based on prompt complexity
    let estimatedTokens = 0;

    if ('projectName' in request) {
      // Project generation
      estimatedTokens = 5000;
    } else if ('taskId' in request) {
      // Task execution
      const complexity = request.complexity;
      estimatedTokens = complexity === 'high' ? 3000 : complexity === 'medium' ? 1500 : 500;
    } else {
      // Iteration
      estimatedTokens = 2000;
    }

    // Claude pricing: ~$3 per million input tokens, ~$15 per million output tokens
    // Average: ~$9 per million tokens
    const estimatedCost = (estimatedTokens / 1000000) * 9;

    return {
      estimatedTokens,
      estimatedCost,
      currency: 'USD',
    };
  }

  /**
   * Execute Claude Code CLI command
   */
  private async executeClaude(prompt: string, cwd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const claudeProcess = spawn(this.cliPath, ['--prompt', prompt], {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      claudeProcess.stdout?.on('data', (data) => {
        const text = data.toString();
        output += text;
        console.log(`[Claude] ${text.trim()}`);
      });

      claudeProcess.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      claudeProcess.on('close', (code) => {
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(`Claude Code CLI exited with code ${code}: ${errorOutput}`));
        }
      });

      claudeProcess.on('error', (error) => {
        reject(new Error(`Failed to spawn Claude Code CLI: ${error.message}`));
      });
    });
  }

  /**
   * Create prompt for project generation
   */
  private createProjectPrompt(request: ProjectRequest): string {
    const techStack = request.techStack?.join(', ') || 'Modern best practices';
    const requirements = request.requirements?.join('\n- ') || 'Standard features';

    return `Create a new software project with the following specifications:

PROJECT NAME: ${request.projectName}

DESCRIPTION:
${request.description}

TECHNOLOGY STACK:
${techStack}

REQUIREMENTS:
- ${requirements}

Generate a complete, production-ready project structure with all necessary files, configurations, and code.
Follow best practices and include proper error handling, documentation, and tests where appropriate.`;
  }

  /**
   * Create prompt for iterative changes
   */
  private createIterativePrompt(request: IterateRequest): string {
    const context = request.filesContext
      ? `\n\nFOCUS ON THESE FILES:\n${request.filesContext.join('\n')}`
      : '';

    return `Apply the following changes to the existing project:

REQUEST:
${request.prompt}${context}

Make the necessary modifications while maintaining code quality and consistency with the existing codebase.`;
  }

  /**
   * Get list of generated files in directory
   */
  private async getGeneratedFiles(dir: string): Promise<string[]> {
    const files: string[] = [];

    async function scan(currentDir: string, relativePath = '') {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        // Skip common ignored directories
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
   * Detect modified files (simplified version)
   */
  private async detectModifiedFiles(projectPath: string): Promise<string[]> {
    try {
      // Use git to detect changes
      const diff = execSync('git diff --name-only', {
        cwd: projectPath,
        encoding: 'utf-8',
        stdio: 'pipe',
      });

      return diff.split('\n').filter((f) => f.trim());
    } catch {
      // Fallback: return empty array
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
