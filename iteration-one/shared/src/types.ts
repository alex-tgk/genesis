export type ProjectStatus = 'initializing' | 'in_progress' | 'completed' | 'failed';
export type SPARCPhase = 'specification' | 'pseudocode' | 'architecture' | 'refinement' | 'completion';
export type AgentRole = 'ProjectManager' | 'Architect' | 'Backend' | 'Frontend' | 'QA' | 'DevOps';
export type AgentStatus = 'idle' | 'working' | 'blocked' | 'completed';
export type MessageRole = 'user' | 'genesis' | 'agent';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: number;
  updatedAt: number;
  currentPhase: SPARCPhase;
  agents: Agent[];
  files: ProjectFile[];
  chatHistory: Message[];
  analysis?: ProjectAnalysis;
}

export interface ProjectAnalysis {
  spirit: string;
  goal: string;
  valueProposition: string;
  technicalPreferences: string[];
  deploymentTarget: string;
}

export interface Agent {
  id: string;
  role: AgentRole;
  status: AgentStatus;
  currentTask: string | null;
  completedTasks: string[];
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  agentRole?: AgentRole;
  type?: 'info' | 'success' | 'warning' | 'error';
}

export interface ProjectFile {
  path: string;
  content: string;
  type: string;
  updatedAt: number;
}

export type WSEventType =
  | 'project:created'
  | 'phase:start'
  | 'phase:complete'
  | 'agent:update'
  | 'file:update'
  | 'test:results'
  | 'message:new'
  | 'project:complete'
  | 'project:error';

export interface WSEvent {
  type: WSEventType;
  projectId: string;
  data: any;
}

export interface CreateProjectRequest {
  prompt: string;
}

export interface CreateProjectResponse {
  success: boolean;
  project: Project;
}

export interface ProjectListResponse {
  projects: Project[];
}

export interface SendMessageRequest {
  message: string;
}

export interface SendMessageResponse {
  success: boolean;
  response: Message;
}

export interface TestResults {
  passed: number;
  failed: number;
  details: any;
}

// Git types
export interface GitCommit {
  hash: string;
  message: string;
  author: string;
  date: string | Date;
  filesChanged?: string[];
  prompt?: string;
}

export interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  staged: string[];
  unstaged: string[];
  untracked: string[];
}

export interface GitHistoryResponse {
  history: GitCommit[];
}

export interface GitStatusResponse {
  status: GitStatus;
}

// Container types
export type ContainerStatus = 'creating' | 'running' | 'stopped' | 'failed';

export interface ContainerInfo {
  containerId: string;
  projectId: string;
  port: number;
  status: ContainerStatus;
  url?: string;
  error?: string;
}

export interface ContainerAvailability {
  available: boolean;
  version?: string;
  error?: string;
}

export interface StartContainerRequest {
  port?: number;
  env?: Record<string, string>;
}

export interface StartContainerResponse {
  success: boolean;
  container?: ContainerInfo;
  error?: string;
}

export interface ContainerStatusResponse {
  status?: 'not_started';
  container?: ContainerInfo;
}

export interface ContainerLogsResponse {
  logs: string;
}

export interface ContainersListResponse {
  containers: ContainerInfo[];
}
