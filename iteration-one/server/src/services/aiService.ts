import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';

class AIService {
  private client: Anthropic | null = null;

  constructor() {
    if (config.anthropicApiKey) {
      this.client = new Anthropic({
        authToken: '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'
      });
    }
  }

  isAvailable(): boolean {
    return this.client !== null && config.anthropicApiKey.length > 0;
  }

  async generateCode(prompt: string, context?: string): Promise<string> {
    if (!this.isAvailable()) {
      throw new Error('AI service not configured. Please set ANTHROPIC_API_KEY in .env');
    }

    const message = await this.client!.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: context
            ? `${context}\n\n${prompt}`
            : prompt
        }
      ],
    });

    const textContent = message.content.find(block => block.type === 'text');
    return textContent ? (textContent as any).text : '';
  }

  async generateProjectStructure(description: string, technicalPreferences: string[]): Promise<{
    files: Array<{ path: string; content: string; type: string }>;
    packageJson: any;
  }> {
    const prompt = `You are an expert software architect. Generate a complete, production-ready project structure for the following application:

Description: ${description}
Tech Stack: ${technicalPreferences.join(', ')}

Generate:
1. A complete package.json with all necessary dependencies
2. All source files needed for a minimal but working application
3. Proper project structure following best practices

Return your response as a JSON object with this structure:
{
  "packageJson": { ... },
  "files": [
    { "path": "src/index.tsx", "content": "...", "type": "typescript" },
    { "path": "src/App.tsx", "content": "...", "type": "typescript" },
    ...
  ]
}

Important:
- Include ALL necessary files (configuration, source, tests)
- Use real, working code - no placeholders or TODOs
- Include proper TypeScript types
- Add appropriate dependencies to package.json
- Make it runnable with npm/pnpm install && npm start
- Return ONLY the JSON, no markdown formatting`;

    const response = await this.generateCode(prompt);

    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = response.match(/\`\`\`json\n([\s\S]*?)\n\`\`\`/) ||
                      response.match(/\`\`\`\n([\s\S]*?)\n\`\`\`/) ||
                      [null, response];

    const jsonStr = jsonMatch[1] || response;
    return JSON.parse(jsonStr.trim());
  }

  async generateFileContent(filePath: string, purpose: string, projectContext: string): Promise<string> {
    const prompt = `Generate the complete content for the file: ${filePath}

Purpose: ${purpose}
Project Context: ${projectContext}

Return ONLY the file content, no explanations or markdown formatting.`;

    return await this.generateCode(prompt);
  }
}

export const aiService = new AIService();
