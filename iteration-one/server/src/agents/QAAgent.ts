import { Agent } from './Agent';

export class QAAgent extends Agent {
  constructor() {
    super('QA');
  }

  async execute(_projectId: string, _data: any): Promise<void> {
    this.updateStatus('working', 'Writing unit tests');
    await this.delay(2500);

    this.updateStatus('working', 'Writing integration tests');
    await this.delay(2000);

    this.updateStatus('working', 'Running test suite');
    await this.delay(3000);

    this.completeTask('Write and run all tests');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
