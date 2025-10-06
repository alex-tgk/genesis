import * as fs from 'fs-extra';
import * as path from 'path';
import { config } from '../config';

/**
 * Manages isolated workspaces for concurrent agent execution
 * Each agent instance gets its own workspace to avoid file conflicts
 */
export class WorkspaceManager {
  private basePath: string;

  constructor(basePath: string = config.generatedProjectsPath) {
    this.basePath = basePath;
  }

  /**
   * Create an isolated workspace for an agent instance
   */
  async createWorkspace(
    sessionId: string,
    workspaceId: string,
    projectId: string
  ): Promise<string> {
    const workspacePath = path.join(
      this.basePath,
      '.workspaces',
      sessionId,
      workspaceId
    );

    await fs.ensureDir(workspacePath);

    // Copy project context if it exists
    const projectPath = path.join(this.basePath, projectId);
    if (await fs.pathExists(projectPath)) {
      await fs.copy(projectPath, workspacePath, {
        filter: (src) => {
          // Exclude node_modules and other build artifacts
          const relativePath = path.relative(projectPath, src);
          return !relativePath.includes('node_modules') &&
                 !relativePath.includes('dist') &&
                 !relativePath.includes('build') &&
                 !relativePath.startsWith('.');
        },
      });
      console.log(`📋 Copied project context to workspace ${workspaceId}`);
    } else {
      console.log(`📁 Created empty workspace ${workspaceId}`);
    }

    return workspacePath;
  }

  /**
   * Get workspace path
   */
  getWorkspacePath(sessionId: string, workspaceId: string): string {
    return path.join(
      this.basePath,
      '.workspaces',
      sessionId,
      workspaceId
    );
  }

  /**
   * Read all files from a workspace
   */
  async readWorkspaceFiles(
    sessionId: string,
    workspaceId: string
  ): Promise<Map<string, string>> {
    const workspacePath = this.getWorkspacePath(sessionId, workspaceId);
    const files = new Map<string, string>();

    const readDir = async (dir: string, basePath: string = '') => {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.join(basePath, entry.name);

        if (entry.isDirectory()) {
          await readDir(fullPath, relativePath);
        } else {
          const content = await fs.readFile(fullPath, 'utf-8');
          files.set(relativePath, content);
        }
      }
    };

    if (await fs.pathExists(workspacePath)) {
      await readDir(workspacePath);
    }

    return files;
  }

  /**
   * Merge workspace changes into main project
   */
  async mergeWorkspace(
    sessionId: string,
    workspaceId: string,
    projectId: string,
    filesToMerge: string[]
  ): Promise<void> {
    const workspacePath = this.getWorkspacePath(sessionId, workspaceId);
    const projectPath = path.join(this.basePath, projectId);

    await fs.ensureDir(projectPath);

    for (const file of filesToMerge) {
      const srcPath = path.join(workspacePath, file);
      const destPath = path.join(projectPath, file);

      if (await fs.pathExists(srcPath)) {
        await fs.ensureDir(path.dirname(destPath));
        await fs.copy(srcPath, destPath);
        console.log(`📝 Merged ${file} from workspace ${workspaceId}`);
      }
    }
  }

  /**
   * Clean up workspace after session completes
   */
  async cleanupWorkspace(sessionId: string, workspaceId?: string): Promise<void> {
    const basePath = workspaceId
      ? this.getWorkspacePath(sessionId, workspaceId)
      : path.join(this.basePath, '.workspaces', sessionId);

    if (await fs.pathExists(basePath)) {
      await fs.remove(basePath);
      console.log(`🗑️  Cleaned up workspace ${workspaceId || sessionId}`);
    }
  }

  /**
   * Clean up all workspaces for a session
   */
  async cleanupSession(sessionId: string): Promise<void> {
    const sessionPath = path.join(this.basePath, '.workspaces', sessionId);

    if (await fs.pathExists(sessionPath)) {
      await fs.remove(sessionPath);
      console.log(`🗑️  Cleaned up all workspaces for session ${sessionId}`);
    }
  }

  /**
   * List files changed in a workspace compared to original
   */
  async getChangedFiles(
    sessionId: string,
    workspaceId: string,
    projectId: string
  ): Promise<string[]> {
    const projectPath = path.join(this.basePath, projectId);
    const changedFiles: string[] = [];

    const workspaceFiles = await this.readWorkspaceFiles(sessionId, workspaceId);

    for (const [filePath, workspaceContent] of workspaceFiles) {
      const originalPath = path.join(projectPath, filePath);

      if (await fs.pathExists(originalPath)) {
        const originalContent = await fs.readFile(originalPath, 'utf-8');
        if (originalContent !== workspaceContent) {
          changedFiles.push(filePath);
        }
      } else {
        // New file
        changedFiles.push(filePath);
      }
    }

    return changedFiles;
  }
}
