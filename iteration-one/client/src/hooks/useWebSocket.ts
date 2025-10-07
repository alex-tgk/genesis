import { useEffect } from 'react';
import { websocketService } from '../services/websocket';
import { useProjectStore } from '../store/projectStore';
import { useGitStore } from '../store/gitStore';
import { useContainerStore } from '../store/containerStore';
import { SPARCPhase, Agent, ProjectFile, GitCommit, ContainerInfo } from '@genesis/shared';

export function useWebSocket(projectId: string | null) {
  const {
    updateProject,
    updateAgent,
    addMessage,
    addOrUpdateFile,
    setConnected,
  } = useProjectStore();

  const { addCommit, setGitStatus } = useGitStore();
  const { setContainer, updateContainerStatus, appendLogs } = useContainerStore();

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

    // Git event handlers
    const handleGitInitialized = (data: { projectId: string }) => {
      if (data.projectId === projectId) {
        console.log('Git initialized for project');
      }
    };

    const handleGitCommitted = (data: { projectId: string; commit: GitCommit }) => {
      if (data.projectId === projectId) {
        addCommit(data.commit);
      }
    };

    const handleGitRollback = (data: { projectId: string; commitHash: string }) => {
      if (data.projectId === projectId) {
        console.log('Project rolled back to:', data.commitHash);
        // Could show a notification here
      }
    };

    // Container event handlers
    const handleContainerCreating = (data: { projectId: string; info: ContainerInfo }) => {
      if (data.projectId === projectId) {
        setContainer(projectId, data.info);
      }
    };

    const handleContainerRunning = (data: { projectId: string; info: ContainerInfo }) => {
      if (data.projectId === projectId) {
        setContainer(projectId, data.info);
      }
    };

    const handleContainerStopped = (data: { projectId: string }) => {
      if (data.projectId === projectId) {
        updateContainerStatus(projectId, 'stopped');
      }
    };

    const handleContainerFailed = (data: { projectId: string; error: string }) => {
      if (data.projectId === projectId) {
        updateContainerStatus(projectId, 'failed');
        console.error('Container failed:', data.error);
      }
    };

    const handleContainerLogs = (data: { projectId: string; logs: string }) => {
      if (data.projectId === projectId) {
        appendLogs(projectId, data.logs);
      }
    };

    // Register all event handlers
    websocketService.on('phase:start', handlePhaseStart);
    websocketService.on('phase:complete', handlePhaseComplete);
    websocketService.on('agent:update', handleAgentUpdate);
    websocketService.on('file:update', handleFileUpdate);
    websocketService.on('test:results', handleTestResults);
    websocketService.on('message:new', handleMessageNew);
    websocketService.on('project:complete', handleProjectComplete);
    websocketService.on('project:error', handleProjectError);

    // Git events
    websocketService.on('git:initialized', handleGitInitialized);
    websocketService.on('git:committed', handleGitCommitted);
    websocketService.on('git:rollback', handleGitRollback);

    // Container events
    websocketService.on('container:creating', handleContainerCreating);
    websocketService.on('container:running', handleContainerRunning);
    websocketService.on('container:stopped', handleContainerStopped);
    websocketService.on('container:failed', handleContainerFailed);
    websocketService.on('container:logs', handleContainerLogs);

    return () => {
      websocketService.unsubscribeFromProject(projectId);

      // Remove all event handlers
      websocketService.off('phase:start', handlePhaseStart);
      websocketService.off('phase:complete', handlePhaseComplete);
      websocketService.off('agent:update', handleAgentUpdate);
      websocketService.off('file:update', handleFileUpdate);
      websocketService.off('test:results', handleTestResults);
      websocketService.off('message:new', handleMessageNew);
      websocketService.off('project:complete', handleProjectComplete);
      websocketService.off('project:error', handleProjectError);

      // Remove git event handlers
      websocketService.off('git:initialized', handleGitInitialized);
      websocketService.off('git:committed', handleGitCommitted);
      websocketService.off('git:rollback', handleGitRollback);

      // Remove container event handlers
      websocketService.off('container:creating', handleContainerCreating);
      websocketService.off('container:running', handleContainerRunning);
      websocketService.off('container:stopped', handleContainerStopped);
      websocketService.off('container:failed', handleContainerFailed);
      websocketService.off('container:logs', handleContainerLogs);
    };
  }, [projectId, updateProject, updateAgent, addMessage, addOrUpdateFile, addCommit, setGitStatus, setContainer, updateContainerStatus, appendLogs]);
}
