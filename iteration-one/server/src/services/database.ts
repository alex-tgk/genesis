import { Level } from 'level';
import { Project } from '@genesis/shared';
import { config } from '../config';

class Database {
  private db: Level<string, string>;
  private initialized = false;

  constructor() {
    this.db = new Level<string, string>(config.dbPath, { valueEncoding: 'json' });
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await this.db.open();
    this.initialized = true;
    console.log(`Database initialized at ${config.dbPath}`);
  }

  async close(): Promise<void> {
    if (!this.initialized) return;
    await this.db.close();
    this.initialized = false;
  }

  async saveProject(project: Project): Promise<void> {
    const key = `project:${project.id}`;
    await this.db.put(key, JSON.stringify(project));
  }

  async getProject(projectId: string): Promise<Project | null> {
    const key = `project:${projectId}`;
    try {
      const value = await this.db.get(key);
      return JSON.parse(value as string) as Project;
    } catch (error: any) {
      if (error.code === 'LEVEL_NOT_FOUND') {
        return null;
      }
      throw error;
    }
  }

  async getAllProjects(): Promise<Project[]> {
    const projects: Project[] = [];
    for await (const [_key, value] of this.db.iterator({
      gte: 'project:',
      lte: 'project:\xFF',
    })) {
      projects.push(JSON.parse(value as string) as Project);
    }
    return projects.sort((a, b) => b.createdAt - a.createdAt);
  }

  async deleteProject(projectId: string): Promise<void> {
    const key = `project:${projectId}`;
    await this.db.del(key);
  }

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project | null> {
    const project = await this.getProject(projectId);
    if (!project) return null;

    const updatedProject = {
      ...project,
      ...updates,
      updatedAt: Date.now(),
    };

    await this.saveProject(updatedProject);
    return updatedProject;
  }
}

export const database = new Database();
