import * as fs from 'fs-extra';
import * as path from 'path';
import { config } from '../config';

/**
 * Manages isolated workspaces for concurrent agent execution
 */
export class WorkspaceManager {
  private baseWorkspacePath: string;

  constructor(baseWorkspacePath?: string) {
    this.baseWorkspacePath =
      baseWorkspacePath || path.join(config.generatedProjectsPath, '.workspaces');
  }

  /**
   * Create an isolated workspace for an agent
   */
  async createWorkspace(workspaceId: string): Promise<string> {
    const workspacePath = this.getWorkspacePath(workspaceId);

    await fs.ensureDir(workspacePath);

    console.log(`📁 Created workspace: ${workspaceId}`);

    return workspacePath;
  }

  /**
   * Copy project files to workspace for isolated work
   */
  async copyProjectToWorkspace(
    projectPath: string,
    workspaceId: string,
    filesToCopy?: string[]
  ): Promise<void> {
    const workspacePath = this.getWorkspacePath(workspaceId);

    if (filesToCopy && filesToCopy.length > 0) {
      // Copy only specific files
      for (const file of filesToCopy) {
        const srcPath = path.join(projectPath, file);
        const destPath = path.join(workspacePath, file);

        // Ensure parent directory exists
        await fs.ensureDir(path.dirname(destPath));

        // Copy file if it exists
        if (await fs.pathExists(srcPath)) {
          await fs.copy(srcPath, destPath);
        }
      }
    } else {
      // Copy entire project (excluding node_modules, etc.)
      await this.copyDirectory(projectPath, workspacePath);
    }

    console.log(`📋 Copied files to workspace: ${workspaceId}`);
  }

  /**
   * Merge workspace changes back to main project
   */
  async mergeWorkspaceToProject(
    workspaceId: string,
    projectPath: string,
    filesToMerge: string[]
  ): Promise<void> {
    const workspacePath = this.getWorkspacePath(workspaceId);

    for (const file of filesToMerge) {
      const srcPath = path.join(workspacePath, file);
      const destPath = path.join(projectPath, file);

      if (await fs.pathExists(srcPath)) {
        // Ensure parent directory exists
        await fs.ensureDir(path.dirname(destPath));

        // Copy file
        await fs.copy(srcPath, destPath, { overwrite: true });
      }
    }

    console.log(`✅ Merged ${filesToMerge.length} files from workspace: ${workspaceId}`);
  }

  /**
   * Clean up workspace after completion
   */
  async cleanupWorkspace(workspaceId: string): Promise<void> {
    const workspacePath = this.getWorkspacePath(workspaceId);

    if (await fs.pathExists(workspacePath)) {
      await fs.remove(workspacePath);
      console.log(`🧹 Cleaned up workspace: ${workspaceId}`);
    }
  }

  /**
   * Clean up all workspaces for a session
   */
  async cleanupSession(sessionId: string): Promise<void> {
    const sessionWorkspaces = await this.listWorkspaces();

    const toClean = sessionWorkspaces.filter((ws) => ws.startsWith(sessionId));

    for (const workspaceId of toClean) {
      await this.cleanupWorkspace(workspaceId);
    }

    console.log(`🧹 Cleaned up ${toClean.length} workspaces for session: ${sessionId}`);
  }

  /**
   * List all workspaces
   */
  async listWorkspaces(): Promise<string[]> {
    if (!(await fs.pathExists(this.baseWorkspacePath))) {
      return [];
    }

    const entries = await fs.readdir(this.baseWorkspacePath, { withFileTypes: true });

    return entries.filter((e) => e.isDirectory()).map((e) => e.name);
  }

  /**
   * Get full path to workspace
   */
  getWorkspacePath(workspaceId: string): string {
    return path.join(this.baseWorkspacePath, workspaceId);
  }

  /**
   * Check if workspace exists
   */
  async workspaceExists(workspaceId: string): Promise<boolean> {
    const workspacePath = this.getWorkspacePath(workspaceId);
    return await fs.pathExists(workspacePath);
  }

  /**
   * Get workspace file list
   */
  async getWorkspaceFiles(workspaceId: string): Promise<string[]> {
    const workspacePath = this.getWorkspacePath(workspaceId);

    if (!(await fs.pathExists(workspacePath))) {
      return [];
    }

    return await this.listFilesRecursive(workspacePath);
  }

  /**
   * Copy directory recursively (excluding common ignored directories)
   */
  private async copyDirectory(src: string, dest: string): Promise<void> {
    const ignoredDirs = ['node_modules', '.git', 'dist', 'build', '.next', '.cache', 'coverage'];

    await fs.ensureDir(dest);

    const entries = await fs.readdir(src, { withFileTypes: true });

    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);

      if (entry.isDirectory()) {
        // Skip ignored directories
        if (ignoredDirs.includes(entry.name)) {
          continue;
        }

        await this.copyDirectory(srcPath, destPath);
      } else {
        await fs.copy(srcPath, destPath);
      }
    }
  }

  /**
   * List files recursively
   */
  private async listFilesRecursive(dir: string, relativePath = ''): Promise<string[]> {
    const files: string[] = [];
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const relPath = path.join(relativePath, entry.name);

      if (entry.isDirectory()) {
        const subFiles = await this.listFilesRecursive(path.join(dir, entry.name), relPath);
        files.push(...subFiles);
      } else {
        files.push(relPath);
      }
    }

    return files;
  }
}
