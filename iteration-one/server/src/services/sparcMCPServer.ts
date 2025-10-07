import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import type { WorkBreakdown, TaskResult } from '@genesis/shared';
import { Project } from '@genesis/shared';
import { config } from '../config';
import { spawn, execSync } from 'child_process';

/**
 * MCP Server exposing SPARC methodology tools
 * Uses Claude Code CLI for orchestration intelligence
 */
export class SPARCMCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'genesis-sparc',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupTools();
    this.setupHandlers();
  }

  private setupTools(): void {
    const tools: Tool[] = [
      {
        name: 'analyze_decompose',
        description: 'Analyze a user request and decompose it into subtasks for parallel execution by multiple AI agents',
        inputSchema: {
          type: 'object',
          properties: {
            project: {
              type: 'object',
              description: 'Current project context including files and structure',
            },
            prompt: {
              type: 'string',
              description: 'User request to analyze and decompose',
            },
          },
          required: ['project', 'prompt'],
        },
      },
      {
        name: 'review_code',
        description: 'Review generated code from multiple agents for quality, consistency, and integration issues',
        inputSchema: {
          type: 'object',
          properties: {
            sessionId: {
              type: 'string',
              description: 'Orchestration session ID',
            },
            results: {
              type: 'array',
              description: 'Array of task results to review',
            },
            breakdown: {
              type: 'object',
              description: 'Original work breakdown',
            },
          },
          required: ['sessionId', 'results', 'breakdown'],
        },
      },
      {
        name: 'get_project_context',
        description: 'Get comprehensive context about a project for analysis',
        inputSchema: {
          type: 'object',
          properties: {
            project: {
              type: 'object',
              description: 'Project object',
            },
          },
          required: ['project'],
        },
      },
    ];

    // Register tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools,
    }));
  }

  private setupHandlers(): void {
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'analyze_decompose':
            return { content: [{ type: 'text', text: await this.handleAnalyzeDecompose(args) }] };

          case 'review_code':
            return { content: [{ type: 'text', text: await this.handleReviewCode(args) }] };

          case 'get_project_context':
            return { content: [{ type: 'text', text: await this.handleGetProjectContext(args) }] };

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        console.error(`❌ Error in MCP tool ${name}:`, error);
        throw error;
      }
    });
  }

  /**
   * Start MCP server with stdio transport
   */
  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.log('✅ SPARC MCP Server running');
  }

  /**
   * Call an MCP tool (for internal use by orchestrator)
   */
  async callTool(toolName: string, args: any): Promise<string> {
    switch (toolName) {
      case 'analyze_decompose':
        return await this.handleAnalyzeDecompose(args);
      case 'review_code':
        return await this.handleReviewCode(args);
      case 'get_project_context':
        return await this.handleGetProjectContext(args);
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  /**
   * Handle analyze_decompose tool call
   * Uses Claude Code CLI to analyze and break down work
   */
  private async handleAnalyzeDecompose(args: any): Promise<string> {
    const { project, prompt } = args;

    const analysisPrompt = this.buildAnalysisPrompt(project, prompt);

    console.log('🧠 Asking Claude Code to analyze and decompose work...');

    // Use Claude Code CLI to get the analysis
    const response = await this.callClaudeCode(analysisPrompt);

    // Validate JSON response
    try {
      const parsed = JSON.parse(response);

      // Validate required fields for work breakdown
      if (!parsed.analysis || !Array.isArray(parsed.tasks)) {
        throw new Error('Invalid response structure: missing analysis or tasks array');
      }

      // Validate each task has required fields
      for (const task of parsed.tasks) {
        if (!task.id || !task.description || !task.complexity) {
          throw new Error('Invalid task structure: missing required fields');
        }
      }

      console.log(`✅ Validated work breakdown: ${parsed.tasks.length} tasks`);
      return response;
    } catch (error) {
      console.error('❌ Failed to parse or validate Claude response:', error);
      throw new Error(`Claude returned invalid JSON response: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Handle review_code tool call
   * Uses Claude Code CLI to review work from all agents
   */
  private async handleReviewCode(args: any): Promise<string> {
    const { sessionId, results, breakdown } = args;

    const reviewPrompt = this.buildReviewPrompt(sessionId, results, breakdown);

    console.log('🔍 Asking Claude Code to review code quality...');

    const response = await this.callClaudeCode(reviewPrompt);

    return response;
  }

  /**
   * Handle get_project_context tool call
   */
  private async handleGetProjectContext(args: any): Promise<string> {
    const { project } = args;

    return JSON.stringify({
      name: project.name,
      description: project.description,
      currentPhase: project.currentPhase,
      fileCount: project.files?.length || 0,
      analysis: project.analysis,
    }, null, 2);
  }

  /**
   * Build analysis prompt for Claude Code
   */
  private buildAnalysisPrompt(project: Project, userPrompt: string): string {
    const projectContext = this.getProjectContextText(project);

    return `You are Genesis, the master orchestrator for a software development project.

PROJECT CONTEXT:
${projectContext}

USER REQUEST:
"${userPrompt}"

YOUR TASK:
Analyze this request and break it down into independent, parallelizable subtasks that can be executed by different AI agents concurrently.

For each subtask, provide:
1. Clear, actionable description
2. Specific files to create or modify
3. Complexity rating:
   - HIGH: Complex logic, architecture decisions, critical features, integration work
   - MEDIUM: Standard components, moderate logic, refactoring, API implementations
   - LOW: Simple fixes, config changes, documentation, styling, minor tweaks
4. Dependencies on other tasks (task IDs)
5. Estimated lines of code

IMPORTANT GUIDELINES:
- Break work into 5-15 subtasks (not too many, not too few)
- Ensure tasks are truly independent where possible
- High complexity tasks will be assigned to Claude Code CLI
- Medium complexity tasks will be assigned to GitHub Copilot CLI
- Low complexity tasks will be assigned to Amazon Q CLI
- Consider the skills of each AI agent when decomposing

OUTPUT FORMAT (JSON only, no markdown):
{
  "analysis": "Brief analysis of the request and decomposition strategy",
  "tasks": [
    {
      "id": "task-1",
      "description": "Create authentication service with JWT support",
      "files": ["src/services/auth.ts", "src/types/user.ts"],
      "complexity": "high",
      "dependencies": [],
      "estimatedLoc": 150
    }
  ],
  "totalEstimatedTime": "15-20 minutes",
  "parallelizable": true
}

Begin analysis:`;
  }

  /**
   * Build review prompt for Claude Code
   */
  private buildReviewPrompt(
    sessionId: string,
    results: TaskResult[],
    breakdown: WorkBreakdown
  ): string {
    const taskSummaries = results
      .map(r => `- ${r.taskDescription} (${r.filesModified.join(', ')}) - ${r.success ? '✅ Success' : '❌ Failed'}`)
      .join('\n');

    return `You are Genesis, the master orchestrator reviewing work from multiple AI agents.

SESSION: ${sessionId}

ORIGINAL REQUEST ANALYSIS:
${breakdown.analysis}

COMPLETED TASKS:
${taskSummaries}

YOUR TASK:
Review all generated code for:
1. Code quality and correctness
2. Consistency across different agents' work
3. Integration issues between components
4. Type safety and error handling
5. Whether the work fulfills the original request

For each file that was modified, assess:
- Quality rating (excellent/good/needs-revision/poor)
- Issues found (if any)
- Suggested fixes (if any)

OUTPUT FORMAT (JSON only, no markdown):
{
  "overallQuality": "good",
  "overallAssessment": "Brief summary of the work quality",
  "approvedFiles": ["src/auth.ts", ...],
  "needsRevision": [
    {
      "file": "src/api.ts",
      "rating": "needs-revision",
      "issues": ["Missing error handling", "Type mismatches with auth service"],
      "suggestedFixes": ["Add try-catch blocks", "Update User interface to match auth.ts"]
    }
  ],
  "integrationIssues": [
    "API routes don't import the new auth service"
  ],
  "recommendation": "approve" | "revise",
  "revisionPriority": "high" | "medium" | "low"
}

Begin review:`;
  }

  /**
   * Get project context as text
   */
  private getProjectContextText(project: Project): string {
    const lines: string[] = [];

    lines.push(`Project Name: ${project.name}`);
    lines.push(`Description: ${project.description}`);
    lines.push(`Current Phase: ${project.currentPhase}`);
    lines.push(`Status: ${project.status}`);

    if (project.analysis) {
      lines.push(`\nTechnical Stack: ${project.analysis.technicalPreferences.join(', ')}`);
      lines.push(`Deployment Target: ${project.analysis.deploymentTarget}`);
    }

    if (project.files && project.files.length > 0) {
      lines.push(`\nExisting Files (${project.files.length}):`);
      project.files.slice(0, 20).forEach(f => {
        lines.push(`  - ${f.path} (${f.type})`);
      });
      if (project.files.length > 20) {
        lines.push(`  ... and ${project.files.length - 20} more files`);
      }
    }

    return lines.join('\n');
  }

  /**
   * Call Claude Code CLI using the existing client
   * This is a lightweight wrapper that just sends a prompt
   */
  private async callClaudeCode(prompt: string, maxRetries = 3): Promise<string> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Attempt ${attempt}/${maxRetries} to call Claude Code CLI...`);

        const result = await this.executeClaudeCode(prompt);

        console.log(`✅ Claude Code CLI responded successfully`);
        return result;
      } catch (error) {
        lastError = error as Error;
        console.warn(`❌ Attempt ${attempt}/${maxRetries} failed:`, error);

        if (attempt < maxRetries) {
          // Exponential backoff
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    console.error('❌ All retry attempts failed');
    throw lastError || new Error('Failed to call Claude Code CLI');
  }

  /**
   * Execute Claude Code CLI (single attempt)
   */
  private async executeClaudeCode(prompt: string): Promise<string> {
    // We'll use the Claude Code CLI in a simple "chat" mode
    // Create a temporary workspace for this operation

    return new Promise((resolve, reject) => {
      const claudePath = this.getClaudePath();
      if (!claudePath) {
        reject(new Error('Claude Code CLI not found'));
        return;
      }

      const process = spawn(claudePath, ['--dangerously-skip-permissions'], {
        cwd: config.generatedProjectsPath,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';

      process.stdout?.on('data', (data: Buffer) => {
        output += data.toString();
      });

      process.stderr?.on('data', (data: Buffer) => {
        errorOutput += data.toString();
      });

      // Send the prompt
      process.stdin?.write(prompt);
      process.stdin?.end();

      // Set timeout (2 minutes for analysis/review)
      const timeoutId = setTimeout(() => {
        if (!process.killed) {
          process.kill('SIGTERM');
          reject(new Error('Claude Code process timed out'));
        }
      }, 2 * 60 * 1000);

      process.on('close', (code: number) => {
        clearTimeout(timeoutId);
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(`Claude Code exited with code ${code}: ${errorOutput}`));
        }
      });

      process.on('error', (error: Error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
    });
  }

  /**
   * Get Claude Code CLI path
   */
  private getClaudePath(): string | null {

    const claudePaths = [
      '/usr/local/bin/claude',
      'claude',
      '/Users/acarroll/.claude/local/claude',
      '/opt/homebrew/bin/claude'
    ];

    for (const path of claudePaths) {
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
