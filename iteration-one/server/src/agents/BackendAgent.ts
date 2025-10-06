import { Agent } from './Agent';

export class BackendAgent extends Agent {
  constructor() {
    super('Backend');
  }

  async execute(_projectId: string, _data: any): Promise<void> {
    this.updateStatus('working', 'Setting up backend structure');
    await this.delay(2000);

    this.updateStatus('working', 'Building API endpoints');
    await this.delay(3000);

    this.updateStatus('working', 'Implementing business logic');
    await this.delay(2500);

    this.completeTask('Build backend API and services');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
