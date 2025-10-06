import { Agent } from './Agent';

export class ArchitectAgent extends Agent {
  constructor() {
    super('Architect');
  }

  async execute(_projectId: string, _data: any): Promise<void> {
    this.updateStatus('working', 'Designing system architecture');
    await this.delay(3000);

    this.updateStatus('working', 'Creating data models and API contracts');
    await this.delay(2000);

    this.completeTask('Design architecture and data models');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
