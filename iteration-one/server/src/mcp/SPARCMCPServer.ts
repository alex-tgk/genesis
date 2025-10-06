import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/index.js';
import * as fs from 'fs-extra';
import * as path from 'path';

/**
 * MCP Server exposing SPARC methodology tools
 * Provides standardized interface for work decomposition and code review
 */
export class SPARCMCPServer {
  private server: Server;
  private anthropic: Anthropic;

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

    this.anthropic = new Anthropic({
      apiKey: config.anthropicApiKey,
    });

    this.setupTools();
    this.setupHandlers();
  }

  /**
   * Register all SPARC methodology tools
   */
  private setupTools(): void {
    const tools: Tool[] = [
      {
        name: 'analyze_decompose',
        description: 'Analyze a user request and decompose it into subtasks for parallel execution by multiple AI agents',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Current project ID',
            },
            projectContext: {
              type: 'string',
              description: 'JSON stringified project context including files, structure, and current state',
            },
            userPrompt: {
              type: 'string',
              description: 'User request to analyze and decompose',
            },
          },
          required: ['projectId', 'projectContext', 'userPrompt'],
        },
      },
      {
        name: 'review_code',
        description: 'Review generated code for quality, consistency, and integration issues',
        inputSchema: {
          type: 'object',
          properties: {
            sessionId: {
              type: 'string',
              description: 'Orchestration session ID',
            },
            originalRequest: {
              type: 'string',
              description: 'Original user request',
            },
            taskResults: {
              type: 'string',
              description: 'JSON stringified array of task results to review',
            },
            fileContents: {
              type: 'string',
              description: 'JSON stringified object mapping file paths to their contents',
            },
          },
          required: ['sessionId', 'originalRequest', 'taskResults', 'fileContents'],
        },
      },
      {
        name: 'get_project_context',
        description: 'Get comprehensive context about a project including files, structure, and history',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            projectPath: {
              type: 'string',
              description: 'Absolute path to project directory',
            },
          },
          required: ['projectId', 'projectPath'],
        },
      },
      {
        name: 'execute_sparc_phase',
        description: 'Execute a specific SPARC phase (Specification, Pseudocode, Architecture, Refinement, Completion)',
        inputSchema: {
          type: 'object',
          properties: {
            projectId: {
              type: 'string',
              description: 'Project ID',
            },
            phase: {
              type: 'string',
              enum: ['specification', 'pseudocode', 'architecture', 'refinement', 'completion'],
              description: 'SPARC phase to execute',
            },
            phaseInput: {
              type: 'string',
              description: 'Input data for the phase (JSON stringified)',
            },
          },
          required: ['projectId', 'phase', 'phaseInput'],
        },
      },
    ];

    // Register tools with server
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools,
    }));
  }

  /**
   * Setup handlers for tool calls
   */
  private setupHandlers(): void {
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        let result: string;

        switch (name) {
          case 'analyze_decompose':
            result = await this.handleAnalyzeDecompose(args as any);
            break;

          case 'review_code':
            result = await this.handleReviewCode(args as any);
            break;

          case 'get_project_context':
            result = await this.handleGetProjectContext(args as any);
            break;

          case 'execute_sparc_phase':
            result = await this.handleExecuteSPARCPhase(args as any);
            break;

          default:
            throw new Error(`Unknown tool: ${name}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: result,
            },
          ],
        };
      } catch (error) {
        console.error(`Error in MCP tool ${name}:`, error);
        throw error;
      }
    });
  }

  /**
   * Start the MCP server
   */
  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.log('✅ SPARC MCP Server running');
  }

  /**
   * Call an MCP tool programmatically (for internal orchestrator use)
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
   * Handler: analyze_decompose
   * Uses Claude to analyze user request and create work breakdown structure
   */
  private async handleAnalyzeDecompose(args: {
    projectId: string;
    projectContext: string;
    userPrompt: string;
  }): Promise<string> {
    const context = JSON.parse(args.projectContext);

    const analysisPrompt = `You are Genesis, the master orchestrator for a software development project.

PROJECT CONTEXT:
Project ID: ${args.projectId}
Current Files: ${context.files?.length || 0} files
Technology Stack: ${context.stack || 'Not specified'}
Current Phase: ${context.currentPhase || 'Unknown'}

PROJECT STRUCTURE:
${JSON.stringify(context.structure || {}, null, 2)}

USER REQUEST:
"${args.userPrompt}"

YOUR TASK:
Analyze this request and break it down into independent, parallelizable subtasks that can be executed by different AI agents concurrently.

For each subtask, provide:
1. **description**: Clear, actionable description (one sentence)
2. **files**: Array of file paths to create or modify
3. **complexity**: Rating based on:
   - **high**: Complex logic, architecture decisions, critical features, requires deep reasoning
   - **medium**: Standard components, moderate logic, refactoring, typical CRUD operations
   - **low**: Simple fixes, config changes, documentation, styling, minor tweaks
4. **dependencies**: Array of task IDs this task depends on (empty if none)
5. **estimatedLoc**: Estimated lines of code (rough estimate)
6. **reasoning**: Brief explanation of complexity rating

IMPORTANT GUIDELINES:
- Maximize parallelization: minimize dependencies where possible
- Group related file changes into single tasks
- Consider file interdependencies when assigning tasks
- High complexity tasks should be substantial (100+ LOC typically)
- Low complexity tasks should be simple and isolated (<50 LOC typically)

OUTPUT FORMAT (valid JSON only, no markdown):
{
  "analysis": "Brief 2-3 sentence analysis of the request and approach",
  "tasks": [
    {
      "id": "task-1",
      "description": "Create authentication service with JWT token validation",
      "files": ["src/services/auth.ts", "src/types/user.ts"],
      "complexity": "high",
      "dependencies": [],
      "estimatedLoc": 150,
      "reasoning": "Requires security best practices and complex token logic"
    }
  ],
  "totalEstimatedTime": "15 minutes",
  "parallelizable": true,
  "estimatedAgents": {
    "high": 2,
    "medium": 3,
    "low": 1
  }
}

Begin analysis:`;

    const message = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      messages: [
        {
          role: 'user',
          content: analysisPrompt,
        },
      ],
    });

    const textContent = message.content.find((block) => block.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    // Extract JSON from response (handle markdown code blocks)
    let responseText = textContent.text.trim();
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/```\n?/g, '').replace(/```\n?$/g, '');
    }

    return responseText;
  }

  /**
   * Handler: review_code
   * Uses Claude to review generated code and identify issues
   */
  private async handleReviewCode(args: {
    sessionId: string;
    originalRequest: string;
    taskResults: string;
    fileContents: string;
  }): Promise<string> {
    const results = JSON.parse(args.taskResults);
    const files = JSON.parse(args.fileContents);

    // Build file contents section
    const fileContentsSummary = Object.entries(files)
      .map(([filePath, content]) => {
        const preview = (content as string).substring(0, 500);
        return `File: ${filePath}\n${preview}${(content as string).length > 500 ? '...' : ''}`;
      })
      .join('\n\n---\n\n');

    const reviewPrompt = `You are Genesis, the master orchestrator reviewing work from multiple AI agents.

SESSION: ${args.sessionId}

ORIGINAL REQUEST:
"${args.originalRequest}"

COMPLETED TASKS:
${results.map((r: any) => `- ${r.description} (${r.complexity}) → Files: ${r.filesModified?.join(', ')}`).join('\n')}

GENERATED CODE PREVIEW:
${fileContentsSummary}

YOUR TASK:
Review all generated code for:
1. **Code Quality**: Correct syntax, best practices, clean code principles
2. **Consistency**: Naming conventions, style, patterns across files
3. **Integration**: Files work together correctly, no type mismatches
4. **Completeness**: All requested functionality is implemented
5. **Security**: No obvious vulnerabilities or bad practices

For each file, assess quality and identify issues.

OUTPUT FORMAT (valid JSON only, no markdown):
{
  "overallQuality": "excellent" | "good" | "needs-revision" | "poor",
  "summary": "2-3 sentence summary of the review",
  "approvedFiles": ["src/auth.ts", ...],
  "needsRevision": [
    {
      "file": "src/api.ts",
      "severity": "high" | "medium" | "low",
      "issues": ["Missing error handling", "Type mismatches in User interface"],
      "suggestedFixes": ["Add try-catch blocks", "Update User interface to match auth service"]
    }
  ],
  "integrationIssues": [
    {
      "description": "Auth service expects email field but User type has username",
      "affectedFiles": ["src/services/auth.ts", "src/types/user.ts"],
      "suggestedFix": "Align User type with auth service expectations"
    }
  ],
  "securityConcerns": [],
  "recommendation": "approve" | "revise"
}

Begin review:`;

    const message = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      messages: [
        {
          role: 'user',
          content: reviewPrompt,
        },
      ],
    });

    const textContent = message.content.find((block) => block.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    // Extract JSON from response
    let responseText = textContent.text.trim();
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/```\n?/g, '').replace(/```\n?$/g, '');
    }

    return responseText;
  }

  /**
   * Handler: get_project_context
   * Gathers comprehensive project information
   */
  private async handleGetProjectContext(args: {
    projectId: string;
    projectPath: string;
  }): Promise<string> {
    try {
      // Read project structure
      const structure = await this.readProjectStructure(args.projectPath);

      // Get file list
      const files = await this.getProjectFiles(args.projectPath);

      // Read package.json if exists
      let packageJson = null;
      const packagePath = path.join(args.projectPath, 'package.json');
      if (await fs.pathExists(packagePath)) {
        packageJson = await fs.readJSON(packagePath);
      }

      const context = {
        projectId: args.projectId,
        projectPath: args.projectPath,
        files,
        fileCount: files.length,
        structure,
        packageJson,
        stack: this.detectStack(packageJson),
      };

      return JSON.stringify(context, null, 2);
    } catch (error) {
      console.error('Error getting project context:', error);
      throw error;
    }
  }

  /**
   * Handler: execute_sparc_phase
   * Execute a SPARC methodology phase
   */
  private async handleExecuteSPARCPhase(args: {
    projectId: string;
    phase: string;
    phaseInput: string;
  }): Promise<string> {
    // This is a placeholder for future implementation
    // Will be connected to the existing SPARC workflow
    return JSON.stringify({
      success: true,
      phase: args.phase,
      message: 'SPARC phase execution placeholder',
    });
  }

  /**
   * Helper: Read project directory structure
   */
  private async readProjectStructure(projectPath: string): Promise<any> {
    const structure: any = {};

    try {
      const entries = await fs.readdir(projectPath, { withFileTypes: true });

      for (const entry of entries) {
        // Skip node_modules, .git, dist, build
        if (['node_modules', '.git', 'dist', 'build', '.next', '.cache'].includes(entry.name)) {
          continue;
        }

        if (entry.isDirectory()) {
          structure[entry.name] = await this.readProjectStructure(
            path.join(projectPath, entry.name)
          );
        } else {
          structure[entry.name] = 'file';
        }
      }
    } catch (error) {
      console.error('Error reading project structure:', error);
    }

    return structure;
  }

  /**
   * Helper: Get flat list of project files
   */
  private async getProjectFiles(projectPath: string, relativePath = ''): Promise<string[]> {
    const files: string[] = [];

    try {
      const entries = await fs.readdir(path.join(projectPath, relativePath), {
        withFileTypes: true,
      });

      for (const entry of entries) {
        // Skip ignored directories
        if (['node_modules', '.git', 'dist', 'build', '.next', '.cache'].includes(entry.name)) {
          continue;
        }

        const relPath = path.join(relativePath, entry.name);

        if (entry.isDirectory()) {
          const subFiles = await this.getProjectFiles(projectPath, relPath);
          files.push(...subFiles);
        } else {
          files.push(relPath);
        }
      }
    } catch (error) {
      console.error('Error getting project files:', error);
    }

    return files;
  }

  /**
   * Helper: Detect technology stack from package.json
   */
  private detectStack(packageJson: any): string {
    if (!packageJson || !packageJson.dependencies) {
      return 'Unknown';
    }

    const deps = Object.keys(packageJson.dependencies);
    const stacks: string[] = [];

    if (deps.includes('react') || deps.includes('next')) {
      stacks.push('React');
    }
    if (deps.includes('vue')) {
      stacks.push('Vue');
    }
    if (deps.includes('express')) {
      stacks.push('Express');
    }
    if (deps.includes('fastify')) {
      stacks.push('Fastify');
    }
    if (deps.includes('typescript')) {
      stacks.push('TypeScript');
    }

    return stacks.length > 0 ? stacks.join(' + ') : 'Node.js';
  }
}
