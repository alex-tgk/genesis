import { useEffect } from 'react';
import { websocketService } from '../services/websocket';
import { useProjectStore } from '../store/projectStore';
import { SPARCPhase, Agent, ProjectFile } from '@genesis/shared';

export function useWebSocket(projectId: string | null) {
  const {
    updateProject,
    updateAgent,
    addMessage,
    addOrUpdateFile,
    setConnected,
  } = useProjectStore();

  useEffect(() => {
    websocketService.connect();

    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);

    websocketService.on('connect', handleConnect);
    websocketService.on('disconnect', handleDisconnect);

    if (websocketService.isConnected()) {
      setConnected(true);
    }

    return () => {
      websocketService.off('connect', handleConnect);
      websocketService.off('disconnect', handleDisconnect);
    };
  }, [setConnected]);

  useEffect(() => {
    if (!projectId) return;

    websocketService.subscribeToProject(projectId);

    const handlePhaseStart = (data: { projectId: string; phase: SPARCPhase }) => {
      if (data.projectId === projectId) {
        updateProject({ currentPhase: data.phase });
      }
    };

    const handlePhaseComplete = (data: { projectId: string; phase: SPARCPhase }) => {
      if (data.projectId === projectId) {
        // Phase complete handled by phase:start for next phase
      }
    };

    const handleAgentUpdate = (data: { projectId: string; agent: Agent }) => {
      if (data.projectId === projectId) {
        updateAgent(data.agent.id, data.agent);
      }
    };

    const handleFileUpdate = (data: { projectId: string; file: ProjectFile }) => {
      if (data.projectId === projectId) {
        addOrUpdateFile(data.file);
      }
    };

    const handleTestResults = (data: any) => {
      if (data.projectId === projectId) {
        console.log('Test results:', data);
      }
    };

    const handleMessageNew = (data: any) => {
      if (data.projectId === projectId && data.message) {
        addMessage(data.message);
      }
    };

    const handleProjectComplete = (data: { projectId: string }) => {
      if (data.projectId === projectId) {
        updateProject({ status: 'completed' });
      }
    };

    const handleProjectError = (data: { projectId: string; error: string }) => {
      if (data.projectId === projectId) {
        updateProject({ status: 'failed' });
        console.error('Project error:', data.error);
      }
    };

    websocketService.on('phase:start', handlePhaseStart);
    websocketService.on('phase:complete', handlePhaseComplete);
    websocketService.on('agent:update', handleAgentUpdate);
    websocketService.on('file:update', handleFileUpdate);
    websocketService.on('test:results', handleTestResults);
    websocketService.on('message:new', handleMessageNew);
    websocketService.on('project:complete', handleProjectComplete);
    websocketService.on('project:error', handleProjectError);

    return () => {
      websocketService.unsubscribeFromProject(projectId);
      websocketService.off('phase:start', handlePhaseStart);
      websocketService.off('phase:complete', handlePhaseComplete);
      websocketService.off('agent:update', handleAgentUpdate);
      websocketService.off('file:update', handleFileUpdate);
      websocketService.off('test:results', handleTestResults);
      websocketService.off('message:new', handleMessageNew);
      websocketService.off('project:complete', handleProjectComplete);
      websocketService.off('project:error', handleProjectError);
    };
  }, [projectId, updateProject, updateAgent, addMessage, addOrUpdateFile]);
}
