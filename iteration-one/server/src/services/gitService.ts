import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs/promises';

export interface GitCommitData {
  message: string;
  prompt: string;
  filesModified: string[];
  timestamp: number;
}

export interface GitCommit {
  hash: string;
  message: string;
  author: string;
  date: Date;
  filesChanged: string[];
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

/**
 * Git service for managing project repositories
 * Handles initialization, commits, history, and rollback
 */
export class GitService {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  /**
   * Initialize git repository for a new project
   */
  async initializeRepo(projectId: string, projectName: string): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);

    try {
      // Check if directory exists
      await fs.access(projectPath);
    } catch {
      // Create directory if it doesn't exist
      await fs.mkdir(projectPath, { recursive: true });
    }

    // Initialize git
    execSync('git init', { cwd: projectPath });

    // Configure user for commits
    execSync('git config user.name "Genesis AI"', { cwd: projectPath });
    execSync('git config user.email "genesis@genesis-ai.dev"', { cwd: projectPath });

    // Create .gitignore
    const gitignoreContent = `node_modules/
.env
.env.local
.env.*.local
dist/
build/
.DS_Store
*.log
.vscode/
.idea/
coverage/
.next/
.nuxt/
.cache/
`;

    await fs.writeFile(
      path.join(projectPath, '.gitignore'),
      gitignoreContent
    );

    // Initial commit
    execSync('git add .gitignore', { cwd: projectPath });
    execSync(
      `git commit -m "Initial project: ${projectName}" --allow-empty`,
      { cwd: projectPath }
    );

    console.log(`✅ Git repository initialized for project: ${projectId}`);
  }

  /**
   * Stage specific files for commit
   */
  async stageFiles(projectId: string, files: string[]): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);

    if (files.length === 0) {
      // Stage all changes
      execSync('git add .', { cwd: projectPath });
    } else {
      // Stage specific files
      for (const file of files) {
        try {
          execSync(`git add "${file}"`, { cwd: projectPath });
        } catch (error) {
          console.warn(`Warning: Could not stage file ${file}:`, error);
        }
      }
    }
  }

  /**
   * Commit staged changes with metadata
   */
  async commit(projectId: string, commitData: GitCommitData): Promise<string> {
    const projectPath = path.join(this.basePath, projectId);

    // Build commit message with metadata
    const fullMessage = `${commitData.message}

Prompt: ${commitData.prompt}
Timestamp: ${new Date(commitData.timestamp).toISOString()}
Files Modified: ${commitData.filesModified.length}

Modified Files:
${commitData.filesModified.map(f => `- ${f}`).join('\n')}
`;

    // Commit with message
    execSync(
      `git commit -m "${commitData.message.replace(/"/g, '\\"')}" -m "${fullMessage.replace(/"/g, '\\"')}"`,
      { cwd: projectPath }
    );

    // Get commit hash
    const hash = execSync('git rev-parse HEAD', { cwd: projectPath })
      .toString()
      .trim();

    console.log(`✅ Committed changes for project ${projectId}: ${hash}`);

    return hash;
  }

  /**
   * Get commit history for a project
   */
  async getHistory(projectId: string, limit = 50): Promise<GitCommit[]> {
    const projectPath = path.join(this.basePath, projectId);

    try {
      // Get commit history with format
      const output = execSync(
        `git log --pretty=format:"%H|%an|%aI|%s" -n ${limit}`,
        { cwd: projectPath }
      )
        .toString()
        .trim();

      if (!output) {
        return [];
      }

      const lines = output.split('\n');
      const commits: GitCommit[] = [];

      for (const line of lines) {
        const [hash, author, dateStr, message] = line.split('|');

        // Get files changed in this commit
        const filesOutput = execSync(
          `git show --pretty="" --name-only ${hash}`,
          { cwd: projectPath }
        )
          .toString()
          .trim();

        const filesChanged = filesOutput ? filesOutput.split('\n') : [];

        // Extract prompt from commit message if available
        let prompt: string | undefined;
        try {
          const fullMessage = execSync(
            `git show -s --format=%B ${hash}`,
            { cwd: projectPath }
          ).toString();

          const promptMatch = fullMessage.match(/Prompt: (.+)/);
          if (promptMatch) {
            prompt = promptMatch[1];
          }
        } catch {
          // Ignore errors reading full message
        }

        commits.push({
          hash,
          author,
          date: new Date(dateStr),
          message,
          filesChanged,
          prompt,
        });
      }

      return commits;
    } catch (error) {
      console.error(`Error getting git history for ${projectId}:`, error);
      return [];
    }
  }

  /**
   * Get current git status
   */
  async getStatus(projectId: string): Promise<GitStatus> {
    const projectPath = path.join(this.basePath, projectId);

    try {
      // Get current branch
      const branch = execSync('git branch --show-current', { cwd: projectPath })
        .toString()
        .trim() || 'main';

      // Get status
      const statusOutput = execSync('git status --porcelain', { cwd: projectPath })
        .toString();

      const staged: string[] = [];
      const unstaged: string[] = [];
      const untracked: string[] = [];

      for (const line of statusOutput.split('\n')) {
        if (!line) continue;

        const status = line.substring(0, 2);
        const file = line.substring(3);

        if (status[0] !== ' ' && status[0] !== '?') {
          staged.push(file);
        }

        if (status[1] !== ' ' && status[1] !== '?') {
          unstaged.push(file);
        }

        if (status[0] === '?' && status[1] === '?') {
          untracked.push(file);
        }
      }

      return {
        branch,
        ahead: 0,
        behind: 0,
        staged,
        unstaged,
        untracked,
      };
    } catch (error) {
      console.error(`Error getting git status for ${projectId}:`, error);
      return {
        branch: 'main',
        ahead: 0,
        behind: 0,
        staged: [],
        unstaged: [],
        untracked: [],
      };
    }
  }

  /**
   * Rollback to a specific commit
   */
  async rollback(projectId: string, commitHash: string): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);

    // Reset to specific commit (hard reset)
    execSync(`git reset --hard ${commitHash}`, { cwd: projectPath });

    console.log(`✅ Rolled back project ${projectId} to commit ${commitHash}`);
  }

  /**
   * Create a new branch
   */
  async createBranch(projectId: string, branchName: string): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);

    execSync(`git checkout -b ${branchName}`, { cwd: projectPath });

    console.log(`✅ Created branch ${branchName} for project ${projectId}`);
  }

  /**
   * Switch to a branch
   */
  async checkoutBranch(projectId: string, branchName: string): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);

    execSync(`git checkout ${branchName}`, { cwd: projectPath });

    console.log(`✅ Switched to branch ${branchName} for project ${projectId}`);
  }

  /**
   * Get list of branches
   */
  async getBranches(projectId: string): Promise<string[]> {
    const projectPath = path.join(this.basePath, projectId);

    try {
      const output = execSync('git branch', { cwd: projectPath })
        .toString()
        .trim();

      return output
        .split('\n')
        .map(line => line.trim().replace(/^\* /, ''))
        .filter(Boolean);
    } catch (error) {
      console.error(`Error getting branches for ${projectId}:`, error);
      return [];
    }
  }

  /**
   * Get diff between two commits or current state
   */
  async getDiff(
    projectId: string,
    fromCommit?: string,
    toCommit?: string
  ): Promise<string> {
    const projectPath = path.join(this.basePath, projectId);

    try {
      let command = 'git diff';

      if (fromCommit && toCommit) {
        command = `git diff ${fromCommit}..${toCommit}`;
      } else if (fromCommit) {
        command = `git diff ${fromCommit}`;
      }

      const diff = execSync(command, { cwd: projectPath }).toString();

      return diff;
    } catch (error) {
      console.error(`Error getting diff for ${projectId}:`, error);
      return '';
    }
  }

  /**
   * Check if a project has a git repository
   */
  async hasRepo(projectId: string): Promise<boolean> {
    const projectPath = path.join(this.basePath, projectId);
    const gitPath = path.join(projectPath, '.git');

    try {
      await fs.access(gitPath);
      return true;
    } catch {
      return false;
    }
  }
}

export const gitService = new GitService(
  process.env.GENERATED_PROJECTS_PATH || path.join(process.cwd(), 'generated-projects')
);
