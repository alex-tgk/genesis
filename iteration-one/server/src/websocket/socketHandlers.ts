import { Server, Socket } from 'socket.io';
import { sparcWorkflow } from '../services/sparcWorkflow';

export function setupSocketHandlers(io: Server): void {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.emit('connected', { clientId: socket.id });

    socket.on('subscribe:project', ({ projectId }: { projectId: string }) => {
      socket.join(`project:${projectId}`);
      console.log(`Client ${socket.id} subscribed to project ${projectId}`);
    });

    socket.on('unsubscribe:project', ({ projectId }: { projectId: string }) => {
      socket.leave(`project:${projectId}`);
      console.log(`Client ${socket.id} unsubscribed from project ${projectId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  // Emit SPARC workflow events to subscribed clients
  sparcWorkflow.on('phase:start', (data) => {
    io.to(`project:${data.projectId}`).emit('phase:start', data);
  });

  sparcWorkflow.on('phase:complete', (data) => {
    io.to(`project:${data.projectId}`).emit('phase:complete', data);
  });

  sparcWorkflow.on('agent:update', (data) => {
    io.to(`project:${data.projectId}`).emit('agent:update', data);
  });

  sparcWorkflow.on('file:update', (data) => {
    io.to(`project:${data.projectId}`).emit('file:update', data);
  });

  sparcWorkflow.on('test:results', (data) => {
    io.to(`project:${data.projectId}`).emit('test:results', data);
  });

  sparcWorkflow.on('project:complete', (projectId) => {
    io.to(`project:${projectId}`).emit('project:complete', { projectId });
  });

  sparcWorkflow.on('project:error', (data) => {
    io.to(`project:${data.projectId}`).emit('project:error', data);
  });

  sparcWorkflow.on('message:new', (data) => {
    io.to(`project:${data.projectId}`).emit('message:new', data);
  });
}
