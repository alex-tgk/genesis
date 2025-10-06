import { io, Socket } from 'socket.io-client';

class WebSocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io('/', {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    this.socket.on('connected', (data) => {
      console.log('Received connected event:', data);
    });

    // Forward all events to registered listeners
    const events = [
      'project:created',
      'phase:start',
      'phase:complete',
      'agent:update',
      'file:update',
      'test:results',
      'message:new',
      'project:complete',
      'project:error',
    ];

    events.forEach((event) => {
      this.socket?.on(event, (data) => {
        this.notifyListeners(event, data);
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  subscribeToProject(projectId: string): void {
    if (this.socket) {
      this.socket.emit('subscribe:project', { projectId });
    }
  }

  unsubscribeFromProject(projectId: string): void {
    if (this.socket) {
      this.socket.emit('unsubscribe:project', { projectId });
    }
  }

  on(event: string, callback: (data: any) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: (data: any) => void): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  private notifyListeners(event: string, data: any): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach((callback) => callback(data));
    }
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const websocketService = new WebSocketService();
