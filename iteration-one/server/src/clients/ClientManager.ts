import { ClaudeCodeClient } from './ClaudeCodeClient';
import { CopilotClient } from './CopilotClient';
import { QClient } from './QClient';
import {
  AIClient,
  ClientType,
  ClientStatus,
  TaskComplexity,
  AgentInstance,
} from './types';

/**
 * Manages all AI clients and their availability
 */
export class ClientManager {
  private clients: Map<ClientType, AIClient>;
  private availabilityCache: Map<ClientType, ClientStatus>;
  private cacheExpiry: number = 60000; // 1 minute
  private lastCheck: number = 0;

  constructor() {
    this.clients = new Map<ClientType, AIClient>();
    this.clients.set('claude', new ClaudeCodeClient());
    this.clients.set('copilot', new CopilotClient());
    this.clients.set('amazonq', new QClient());

    this.availabilityCache = new Map();
  }

  /**
   * Initialize and check all clients
   */
  async initialize(): Promise<ClientStatus[]> {
    console.log('🔍 Checking AI client availability...');

    const statuses: ClientStatus[] = [];

    for (const [type, client] of this.clients.entries()) {
      const status = await client.checkAvailability();
      this.availabilityCache.set(type, status);
      statuses.push(status);

      if (status.available) {
        console.log(`  ✅ ${status.name} ${status.version || ''}`);
      } else {
        console.log(`  ⚠️  ${status.name} - ${status.error}`);
      }
    }

    this.lastCheck = Date.now();

    return statuses;
  }

  /**
   * Get all client statuses (cached)
   */
  async getClientStatuses(forceRefresh = false): Promise<ClientStatus[]> {
    const now = Date.now();

    if (forceRefresh || now - this.lastCheck > this.cacheExpiry) {
      return await this.initialize();
    }

    return Array.from(this.availabilityCache.values());
  }

  /**
   * Get available clients
   */
  getAvailableClients(): AIClient[] {
    const available: AIClient[] = [];

    for (const [type, client] of this.clients.entries()) {
      const status = this.availabilityCache.get(type);
      if (status?.available) {
        available.push(client);
      }
    }

    return available;
  }

  /**
   * Get client by type
   */
  getClient(type: ClientType): AIClient | undefined {
    return this.clients.get(type);
  }

  /**
   * Select best client for a task based on complexity
   */
  selectClientForComplexity(complexity: TaskComplexity): AIClient | null {
    const available = this.getAvailableClients();

    if (available.length === 0) {
      return null;
    }

    // Prefer specific clients for complexity levels
    if (complexity === 'high') {
      // Claude Code is best for complex tasks
      const claude = available.find((c) => c.type === 'claude');
      if (claude) return claude;
    } else if (complexity === 'medium') {
      // Copilot is great for medium complexity
      const copilot = available.find((c) => c.type === 'copilot');
      if (copilot) return copilot;
    } else if (complexity === 'low') {
      // Amazon Q is good for simple tasks
      const q = available.find((c) => c.type === 'amazonq');
      if (q) return q;
    }

    // Fallback to first available
    return available[0];
  }

  /**
   * Get optimal client distribution for task complexities
   */
  getClientDistribution(tasks: { complexity: TaskComplexity }[]): {
    high: number;
    medium: number;
    low: number;
  } {
    const counts = {
      high: tasks.filter((t) => t.complexity === 'high').length,
      medium: tasks.filter((t) => t.complexity === 'medium').length,
      low: tasks.filter((t) => t.complexity === 'low').length,
    };

    const available = this.getAvailableClients();
    const hasClient = {
      claude: available.some((c) => c.type === 'claude'),
      copilot: available.some((c) => c.type === 'copilot'),
      amazonq: available.some((c) => c.type === 'amazonq'),
    };

    return {
      high: hasClient.claude ? Math.min(counts.high, 3) : 0,
      medium: hasClient.copilot ? Math.min(counts.medium, 3) : 0,
      low: hasClient.amazonq ? Math.min(counts.low, 2) : 0,
    };
  }

  /**
   * Create agent instances based on task distribution
   */
  createAgentInstances(distribution: {
    high: number;
    medium: number;
    low: number;
  }): AgentInstance[] {
    const instances: AgentInstance[] = [];

    // Create Claude instances for high complexity
    const claudeClient = this.getClient('claude');
    if (claudeClient && distribution.high > 0) {
      for (let i = 0; i < distribution.high; i++) {
        instances.push({
          id: `claude-${i}`,
          name: `Claude Code ${i + 1}`,
          client: claudeClient,
          complexity: 'high',
          taskCount: 0,
          workspaceId: `workspace-claude-${i}`,
          status: 'idle',
        });
      }
    }

    // Create Copilot instances for medium complexity
    const copilotClient = this.getClient('copilot');
    if (copilotClient && distribution.medium > 0) {
      for (let i = 0; i < distribution.medium; i++) {
        instances.push({
          id: `copilot-${i}`,
          name: `Copilot ${i + 1}`,
          client: copilotClient,
          complexity: 'medium',
          taskCount: 0,
          workspaceId: `workspace-copilot-${i}`,
          status: 'idle',
        });
      }
    }

    // Create Amazon Q instances for low complexity
    const qClient = this.getClient('amazonq');
    if (qClient && distribution.low > 0) {
      for (let i = 0; i < distribution.low; i++) {
        instances.push({
          id: `amazonq-${i}`,
          name: `Amazon Q ${i + 1}`,
          client: qClient,
          complexity: 'low',
          taskCount: 0,
          workspaceId: `workspace-q-${i}`,
          status: 'idle',
        });
      }
    }

    return instances;
  }

  /**
   * Get count of available clients
   */
  getAvailableCount(): number {
    return this.getAvailableClients().length;
  }

  /**
   * Check if any clients are available
   */
  hasAvailableClients(): boolean {
    return this.getAvailableCount() > 0;
  }
}
