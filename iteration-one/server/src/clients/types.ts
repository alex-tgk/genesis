/**
 * Types for AI client abstraction layer
 */

export type ClientType = 'claude' | 'copilot' | 'codex' | 'amazonq';
export type TaskComplexity = 'high' | 'medium' | 'low';
export type ClientSpeed = 'fast' | 'medium' | 'slow';
export type ClientQuality = 'excellent' | 'good' | 'fair';

export interface ClientCapability {
  type: 'project_generation' | 'file_modification' | 'code_review' | 'testing' | 'refactoring';
  quality: ClientQuality;
  speed: ClientSpeed;
}

export interface ClientStatus {
  name: string;
  type: ClientType;
  available: boolean;
  version?: string;
  error?: string;
}

export interface ProjectRequest {
  projectName: string;
  description: string;
  targetDirectory: string;
  techStack?: string[];
  requirements?: string[];
}

export interface IterateRequest {
  projectPath: string;
  prompt: string;
  filesContext?: string[];
}

export interface TaskRequest {
  taskId: string;
  description: string;
  files: string[];
  complexity: TaskComplexity;
  workspaceId: string;
  projectContext: string;
}

export interface GenerationResult {
  success: boolean;
  output?: string;
  files?: string[];
  error?: string;
}

export interface IterationResult {
  success: boolean;
  output?: string;
  filesModified?: string[];
  error?: string;
}

export interface TaskResult {
  taskId: string;
  success: boolean;
  description: string;
  complexity: TaskComplexity;
  filesModified: string[];
  output?: string;
  error?: string;
  executionTime?: number;
}

export interface CostEstimate {
  estimatedTokens: number;
  estimatedCost: number;
  currency: string;
}

/**
 * Base interface all AI clients must implement
 */
export interface AIClient {
  name: string;
  type: ClientType;
  capabilities: ClientCapability[];

  /**
   * Check if client is available and properly configured
   */
  checkAvailability(): Promise<ClientStatus>;

  /**
   * Generate initial project from scratch
   */
  generateProject(request: ProjectRequest): Promise<GenerationResult>;

  /**
   * Apply iterative changes to existing project
   */
  applyChanges(request: IterateRequest): Promise<IterationResult>;

  /**
   * Execute a specific task (for orchestration)
   */
  executeTask(request: TaskRequest): Promise<TaskResult>;

  /**
   * Estimate cost/tokens for a request
   */
  estimateCost(request: ProjectRequest | IterateRequest | TaskRequest): Promise<CostEstimate>;
}

/**
 * Agent instance for concurrent execution
 */
export interface AgentInstance {
  id: string;
  name: string;
  client: AIClient;
  complexity: TaskComplexity;
  taskCount: number;
  workspaceId: string;
  status?: 'idle' | 'working' | 'completed';
}
