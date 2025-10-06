import { Agent } from './Agent';
import { Project, ProjectAnalysis } from '@genesis/shared';

export class ProjectManagerAgent extends Agent {
  constructor() {
    super('ProjectManager');
  }

  async execute(_projectId: string, data: { project: Project }): Promise<ProjectAnalysis> {
    const { project } = data;

    this.updateStatus('working', 'Analyzing project requirements');

    // Simulate analysis
    await this.delay(2000);

    const analysis = this.analyzePrompt(project.description);

    // Complete the analysis task
    this.updateStatus('working', 'Creating project plan');
    await this.delay(1000);

    this.completeTask('Analyze project and create specification');

    return analysis;
  }

  private analyzePrompt(prompt: string): ProjectAnalysis {
    // Simple analysis logic - in a real implementation, this would use AI
    const words = prompt.toLowerCase();

    const technicalPreferences: string[] = [];
    if (words.includes('react')) technicalPreferences.push('React');
    if (words.includes('vue')) technicalPreferences.push('Vue');
    if (words.includes('angular')) technicalPreferences.push('Angular');
    if (words.includes('node')) technicalPreferences.push('Node.js');
    if (words.includes('python')) technicalPreferences.push('Python');

    let deploymentTarget = 'web';
    if (words.includes('mobile') || words.includes('ios') || words.includes('android')) {
      deploymentTarget = 'mobile';
    } else if (words.includes('desktop')) {
      deploymentTarget = 'desktop';
    }

    return {
      spirit: this.extractSpirit(prompt),
      goal: this.extractGoal(prompt),
      valueProposition: this.extractValue(prompt),
      technicalPreferences: technicalPreferences.length > 0 ? technicalPreferences : ['TypeScript', 'React', 'Node.js'],
      deploymentTarget,
    };
  }

  private extractSpirit(prompt: string): string {
    return `Build a solution that ${prompt.slice(0, 100)}...`;
  }

  private extractGoal(prompt: string): string {
    const firstSentence = prompt.split('.')[0];
    return firstSentence || prompt.slice(0, 150);
  }

  private extractValue(_prompt: string): string {
    return 'Provide users with an efficient, user-friendly solution to their needs';
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
