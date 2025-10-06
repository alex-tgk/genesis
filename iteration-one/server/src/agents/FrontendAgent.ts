import { Agent } from './Agent';

export class FrontendAgent extends Agent {
  constructor() {
    super('Frontend');
  }

  async execute(_projectId: string, _data: any): Promise<void> {
    this.updateStatus('working', 'Setting up component structure');
    await this.delay(2000);

    this.updateStatus('working', 'Building UI components');
    await this.delay(3500);

    this.updateStatus('working', 'Implementing user interactions');
    await this.delay(2000);

    this.completeTask('Build frontend interface');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
