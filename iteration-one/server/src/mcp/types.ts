/**
 * Types for MCP orchestration
 */

export interface WorkBreakdown {
  analysis: string;
  tasks: WorkTask[];
  totalEstimatedTime: string;
  parallelizable: boolean;
  estimatedAgents: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface WorkTask {
  id: string;
  description: string;
  files: string[];
  complexity: 'high' | 'medium' | 'low';
  dependencies: string[];
  estimatedLoc: number;
  reasoning: string;
}

export interface CodeReview {
  overallQuality: 'excellent' | 'good' | 'needs-revision' | 'poor';
  summary: string;
  approvedFiles: string[];
  needsRevision: RevisionNeeded[];
  integrationIssues: IntegrationIssue[];
  securityConcerns: SecurityConcern[];
  recommendation: 'approve' | 'revise';
}

export interface RevisionNeeded {
  file: string;
  severity: 'high' | 'medium' | 'low';
  issues: string[];
  suggestedFixes: string[];
}

export interface IntegrationIssue {
  description: string;
  affectedFiles: string[];
  suggestedFix: string;
}

export interface SecurityConcern {
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  affectedFiles: string[];
  suggestedFix: string;
}

export interface ProjectContext {
  projectId: string;
  projectPath: string;
  files: string[];
  fileCount: number;
  structure: any;
  packageJson: any;
  stack: string;
}
