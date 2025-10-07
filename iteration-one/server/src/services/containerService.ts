import Docker from 'dockerode';
import path from 'path';
import fs from 'fs/promises';
import fsSync from 'fs';
import { EventEmitter } from 'events';

export interface ContainerInfo {
  containerId: string;
  projectId: string;
  port: number;
  status: 'creating' | 'running' | 'stopped' | 'failed';
  url?: string;
  error?: string;
}

export interface ContainerOptions {
  projectId: string;
  projectPath: string;
  port?: number;
  env?: Record<string, string>;
}

/**
 * Container service for managing OrbStack/Docker containers
 * Provides live preview of generated projects
 */
export class ContainerService extends EventEmitter {
  private docker: Docker;
  private portRange = { min: 4000, max: 4999 };
  private allocatedPorts = new Map<string, number>(); // projectId -> port
  private containers = new Map<string, ContainerInfo>(); // projectId -> containerInfo

  constructor() {
    super();

    // Try to connect to OrbStack first (macOS), then fallback to Docker
    const socketPath = this.getDockerSocket();

    this.docker = new Docker({
      socketPath,
    });

    console.log(`🐳 Container service initialized using socket: ${socketPath}`);
  }

  /**
   * Get the Docker socket path (OrbStack preferred on macOS)
   */
  private getDockerSocket(): string {
    // macOS with OrbStack
    if (process.platform === 'darwin') {
      const orbstackSocket = `/Users/${process.env.USER}/.orbstack/run/docker.sock`;
      try {
        // Check if OrbStack socket exists
        fsSync.accessSync(orbstackSocket);
        console.log('✅ Using OrbStack');
        return orbstackSocket;
      } catch {
        // Fallback to Docker Desktop on macOS
        console.log('ℹ️ OrbStack not found, using Docker Desktop');
        return '/var/run/docker.sock';
      }
    }

    // Linux/Windows
    return '/var/run/docker.sock';
  }

  /**
   * Check if Docker/OrbStack is available
   */
  async checkAvailability(): Promise<{ available: boolean; version?: string; error?: string }> {
    try {
      const info = await this.docker.version();
      return {
        available: true,
        version: info.Version,
      };
    } catch (error) {
      return {
        available: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Allocate a port for a project
   */
  private allocatePort(): number {
    const usedPorts = new Set(this.allocatedPorts.values());

    for (let port = this.portRange.min; port <= this.portRange.max; port++) {
      if (!usedPorts.has(port)) {
        return port;
      }
    }

    throw new Error('No available ports in range');
  }

  /**
   * Start a container for a project
   */
  async startContainer(options: ContainerOptions): Promise<ContainerInfo> {
    const { projectId, projectPath, env = {} } = options;

    try {
      // Check if container already exists
      const existing = this.containers.get(projectId);
      if (existing && existing.status === 'running') {
        return existing;
      }

      // Validate that project path exists
      try {
        await fs.access(projectPath);
      } catch {
        throw new Error(`Project directory not found: ${projectPath}. Please ensure the project has been generated.`);
      }

      // Allocate port
      const port = options.port || this.allocatePort();
      this.allocatedPorts.set(projectId, port);

      // Create container info
      const containerInfo: ContainerInfo = {
        containerId: '',
        projectId,
        port,
        status: 'creating',
      };

      this.containers.set(projectId, containerInfo);
      this.emit('container:creating', containerInfo);

      // Check if Dockerfile exists
      const dockerfilePath = path.join(projectPath, 'Dockerfile');
      let hasDockerfile = false;

      try {
        await fs.access(dockerfilePath);
        hasDockerfile = true;
        console.log(`✅ Found existing Dockerfile at ${dockerfilePath}`);
      } catch {
        // No Dockerfile, we'll create a generic Node.js one
        console.log(`ℹ️  No Dockerfile found, creating default Node.js Dockerfile at ${dockerfilePath}`);
      }

      // Create Dockerfile if it doesn't exist
      if (!hasDockerfile) {
        await this.createDefaultDockerfile(projectPath);
      }

      // Build image
      const imageName = `genesis-${projectId}:latest`;
      await this.buildImage(projectPath, imageName);

      // Create and start container
      const container = await this.docker.createContainer({
        Image: imageName,
        name: `genesis-${projectId}`,
        ExposedPorts: {
          '3000/tcp': {},
          '5173/tcp': {}, // Vite default port
        },
        HostConfig: {
          PortBindings: {
            '3000/tcp': [{ HostPort: port.toString() }],
            '5173/tcp': [{ HostPort: port.toString() }],
          },
          AutoRemove: true,
        },
        Env: Object.entries(env).map(([key, value]) => `${key}=${value}`),
      });

      await container.start();

      // Update container info
      containerInfo.containerId = container.id;
      containerInfo.status = 'running';
      containerInfo.url = `http://localhost:${port}`;

      this.containers.set(projectId, containerInfo);
      this.emit('container:running', containerInfo);

      console.log(`✅ Container started for project ${projectId} on port ${port}`);

      return containerInfo;
    } catch (error) {
      const containerInfo = this.containers.get(projectId);
      if (containerInfo) {
        containerInfo.status = 'failed';
        containerInfo.error = error instanceof Error ? error.message : 'Unknown error';
        this.emit('container:failed', containerInfo);
      }

      console.error(`❌ Failed to start container for ${projectId}:`, error);
      throw error;
    }
  }

  /**
   * Create a default Dockerfile for Node.js projects
   */
  private async createDefaultDockerfile(projectPath: string): Promise<void> {
    const dockerfile = `FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY pnpm-lock.yaml* ./

# Install pnpm and dependencies
RUN npm install -g pnpm && pnpm install

# Copy source code
COPY . .

# Build if needed
RUN if [ -f "package.json" ] && grep -q "\\"build\\"" package.json; then pnpm build; fi

# Expose port
EXPOSE 3000
EXPOSE 5173

# Start application
CMD ["pnpm", "dev"]
`;

    const dockerfilePath = path.join(projectPath, 'Dockerfile');
    await fs.writeFile(dockerfilePath, dockerfile);
    console.log(`✅ Created default Dockerfile at ${dockerfilePath}`);
  }

  /**
   * Build Docker image from project
   */
  private async buildImage(projectPath: string, imageName: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.docker.buildImage(
        {
          context: projectPath,
          src: ['.'],
        },
        { t: imageName },
        (err, stream) => {
          if (err) {
            reject(err);
            return;
          }

          // Stream build output
          this.docker.modem.followProgress(
            stream!,
            (err, _res) => (err ? reject(err) : resolve()),
            (event) => {
              if (event.stream) {
                console.log(event.stream.trim());
              }
            }
          );
        }
      );
    });
  }

  /**
   * Stop a container
   */
  async stopContainer(projectId: string): Promise<void> {
    const containerInfo = this.containers.get(projectId);
    if (!containerInfo || !containerInfo.containerId) {
      return;
    }

    try {
      const container = this.docker.getContainer(containerInfo.containerId);
      await container.stop();

      containerInfo.status = 'stopped';
      this.emit('container:stopped', containerInfo);

      // Free up port
      this.allocatedPorts.delete(projectId);

      console.log(`✅ Container stopped for project ${projectId}`);
    } catch (error) {
      console.error(`Error stopping container for ${projectId}:`, error);
    }
  }

  /**
   * Get container info for a project
   */
  getContainerInfo(projectId: string): ContainerInfo | undefined {
    return this.containers.get(projectId);
  }

  /**
   * Get all container infos
   */
  getAllContainers(): ContainerInfo[] {
    return Array.from(this.containers.values());
  }

  /**
   * Get container logs
   */
  async getContainerLogs(projectId: string, tail = 100): Promise<string> {
    const containerInfo = this.containers.get(projectId);
    if (!containerInfo || !containerInfo.containerId) {
      return '';
    }

    try {
      const container = this.docker.getContainer(containerInfo.containerId);
      const logs = await container.logs({
        stdout: true,
        stderr: true,
        tail,
      });

      return logs.toString('utf-8');
    } catch (error) {
      console.error(`Error getting logs for ${projectId}:`, error);
      return '';
    }
  }

  /**
   * Stream container logs
   */
  async streamContainerLogs(
    projectId: string,
    callback: (chunk: string) => void
  ): Promise<void> {
    const containerInfo = this.containers.get(projectId);
    if (!containerInfo || !containerInfo.containerId) {
      return;
    }

    try {
      const container = this.docker.getContainer(containerInfo.containerId);
      const stream = await container.logs({
        stdout: true,
        stderr: true,
        follow: true,
        tail: 50,
      });

      stream.on('data', (chunk) => {
        callback(chunk.toString('utf-8'));
      });
    } catch (error) {
      console.error(`Error streaming logs for ${projectId}:`, error);
    }
  }

  /**
   * Restart a container
   */
  async restartContainer(projectId: string): Promise<void> {
    const containerInfo = this.containers.get(projectId);
    if (!containerInfo || !containerInfo.containerId) {
      return;
    }

    try {
      const container = this.docker.getContainer(containerInfo.containerId);
      await container.restart();

      containerInfo.status = 'running';
      this.emit('container:restarted', containerInfo);

      console.log(`✅ Container restarted for project ${projectId}`);
    } catch (error) {
      console.error(`Error restarting container for ${projectId}:`, error);
      throw error;
    }
  }

  /**
   * Remove a container
   */
  async removeContainer(projectId: string): Promise<void> {
    const containerInfo = this.containers.get(projectId);
    if (!containerInfo || !containerInfo.containerId) {
      return;
    }

    try {
      const container = this.docker.getContainer(containerInfo.containerId);

      // Stop if running
      try {
        await container.stop();
      } catch {
        // Already stopped
      }

      // Remove container
      await container.remove();

      // Clean up
      this.containers.delete(projectId);
      this.allocatedPorts.delete(projectId);

      this.emit('container:removed', containerInfo);

      console.log(`✅ Container removed for project ${projectId}`);
    } catch (error) {
      console.error(`Error removing container for ${projectId}:`, error);
      throw error;
    }
  }

  /**
   * Clean up all containers on shutdown
   */
  async cleanup(): Promise<void> {
    const projectIds = Array.from(this.containers.keys());

    for (const projectId of projectIds) {
      try {
        await this.removeContainer(projectId);
      } catch (error) {
        console.error(`Error cleaning up container for ${projectId}:`, error);
      }
    }

    console.log('✅ Container service cleaned up');
  }
}

export const containerService = new ContainerService();
