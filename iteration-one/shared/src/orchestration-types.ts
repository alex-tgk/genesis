/**
 * Types for orchestration and multi-AI coordination
 */

export type TaskComplexity = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'failed';
export type AIClientType = 'claude' | 'copilot' | 'amazonq';

export interface WorkBreakdown {
  analysis: string;
  tasks: Task[];
  totalEstimatedTime: string;
  parallelizable: boolean;
}

export interface Task {
  id: string;
  description: string;
  files: string[];
  complexity: TaskComplexity;
  dependencies: string[];
  estimatedLoc: number;
  status?: TaskStatus;
  assignedTo?: string;
  workspaceId?: string;
}

export interface AgentInstance {
  id: string;
  name: string;
  client: any;
  complexity: TaskComplexity;
  taskCount: number;
  workspaceId: string;
  status?: 'idle' | 'working' | 'completed';
  progress?: number;
}

export interface TaskResult {
  taskId: string;
  taskDescription: string;
  success: boolean;
  filesModified: string[];
  output: string;
  error?: string;
}

export interface MergedResult {
  success: boolean;
  filesModified: string[];
  quality: string;
  sessionId: string;
}

export interface OrchestrationSession {
  id: string;
  projectId: string;
  userPrompt: string;
  breakdown: WorkBreakdown;
  instances: AgentInstance[];
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  startTime: number;
  endTime?: number;
}

export interface ClientStatus {
  name: string;
  type: AIClientType;
  available: boolean;
  version?: string;
  error?: string;
}

export interface ActivityMessage {
  id: string;
  timestamp: number;
  type: 'info' | 'success' | 'warning' | 'error' | 'file_change';
  content: string;
  source?: string;
  filesAffected?: string[];
}

export interface GitCommitData {
  message: string;
  prompt: string;
  sessionId?: string;
  filesModified: string[];
  timestamp: number;
}

export interface GitCommit {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  timestamp: number;
  message: string;
  prompt?: string;
}

export interface RedisTaskData {
  sessionId: string;
  description: string;
  complexity: TaskComplexity;
  files: string;
  dependencies: string;
  status: TaskStatus;
  assignedTo: string | null;
  workspaceId: string | null;
  startTime?: number;
  endTime?: number;
  result?: string;
  error?: string;
}

export interface RedisSessionMeta {
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  status: 'queued' | 'running' | 'completed' | 'failed';
  startTime: number;
  endTime?: number;
}
