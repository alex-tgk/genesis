import { Agent as AgentType, AgentRole, AgentStatus } from '@genesis/shared';
import { v4 as uuidv4 } from 'uuid';

export abstract class Agent {
  public id: string;
  public role: AgentRole;
  public status: AgentStatus;
  public currentTask: string | null;
  public completedTasks: string[];

  constructor(role: AgentRole) {
    this.id = uuidv4();
    this.role = role;
    this.status = 'idle';
    this.currentTask = null;
    this.completedTasks = [];
  }

  updateStatus(status: AgentStatus, task: string | null = null): void {
    this.status = status;
    this.currentTask = task;
  }

  completeTask(task: string): void {
    this.completedTasks.push(task);
    this.currentTask = null;
    this.status = 'idle';
  }

  toJSON(): AgentType {
    return {
      id: this.id,
      role: this.role,
      status: this.status,
      currentTask: this.currentTask,
      completedTasks: this.completedTasks,
    };
  }

  abstract execute(projectId: string, data: any): Promise<any>;
}
