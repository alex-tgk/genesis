/**
 * Base interface for all AI coding clients
 * All clients use CLI tools, no direct API SDKs
 */

export type ClientType = 'claude' | 'copilot' | 'codex' | 'amazonq';
export type TaskComplexity = 'high' | 'medium' | 'low';

export interface ClientCapability {
  type: 'project_generation' | 'file_modification' | 'code_review' | 'testing' | 'refactoring';
  quality: 'excellent' | 'good' | 'fair';
  speed: 'fast' | 'medium' | 'slow';
}

export interface ClientStatus {
  name: string;
  type: ClientType;
  available: boolean;
  version?: string;
  error?: string;
}

export interface TaskExecutionParams {
  description: string;
  targetDirectory: string;
  files: string[];
  complexity: TaskComplexity;
  context?: string;
}

export interface TaskExecutionResult {
  success: boolean;
  filesModified: string[];
  output: string;
  error?: string;
}

/**
 * Abstract base class for AI clients
 */
export abstract class AIClient {
  abstract readonly name: string;
  abstract readonly type: ClientType;
  abstract readonly capabilities: ClientCapability[];

  /**
   * Check if the client CLI is installed and available
   */
  abstract checkAvailability(): Promise<ClientStatus>;

  /**
   * Execute a task using the AI client
   */
  abstract executeTask(params: TaskExecutionParams): Promise<TaskExecutionResult>;

  /**
   * Get the CLI command path
   */
  protected abstract getCliPath(): string | null;

  /**
   * Build a prompt for the task
   */
  protected buildPrompt(params: TaskExecutionParams): string {
    const lines = [
      `Task: ${params.description}`,
      '',
      'Files to create or modify:',
      ...params.files.map(f => `- ${f}`),
      '',
      'Requirements:',
      '- Implement complete, working code',
      '- Follow best practices and conventions',
      '- Add proper error handling',
      '- Include TypeScript types where applicable',
      '- Write clean, readable code',
    ];

    if (params.context) {
      lines.push('', 'Context:', params.context);
    }

    return lines.join('\n');
  }

  /**
   * Parse file paths from CLI output
   */
  protected parseModifiedFiles(output: string): string[] {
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
}
