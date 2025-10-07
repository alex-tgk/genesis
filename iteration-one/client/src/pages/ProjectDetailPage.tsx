import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { projectsApi } from '../services/api';
import SPARCProgressBar from '../components/SPARCProgressBar';
import AgentStatusPanel from '../components/AgentStatusPanel';
import ActivityFeed from '../components/ActivityFeed';
import FileExplorer from '../components/FileExplorer';
import ChatInterface from '../components/ChatInterface';
import { GitHistory } from '../components/GitHistory';
import { ContainerPreview } from '../components/ContainerPreview';
import { ContainerLogs } from '../components/ContainerLogs';
import {
  ArrowLeft,
  Download,
  RefreshCw,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'builder' | 'preview' | 'history' | 'console' | 'files'>(
    'builder'
  );

  const { currentProject, setCurrentProject, isConnected, addMessage } =
    useProjectStore();

  // Initialize WebSocket
  useWebSocket(projectId || null);

  // Load project data
  useEffect(() => {
    const loadProject = async () => {
      if (!projectId) {
        navigate('/');
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const project = await projectsApi.getById(projectId);
        setCurrentProject(project);
      } catch (err) {
        setError('Failed to load project');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    loadProject();
  }, [projectId, setCurrentProject, navigate]);

  const handleSendMessage = async (message: string) => {
    if (!projectId || !currentProject) return;

    setIsSendingMessage(true);

    try {
      // Add user message immediately to UI
      const userMessage = {
        id: `temp-${Date.now()}`,
        role: 'user' as const,
        content: message,
        timestamp: Date.now(),
      };
      addMessage(userMessage);

      // Send to API
      await projectsApi.sendMessage(projectId, message);
    } catch (err) {
      console.error('Failed to send message:', err);
      // Could add error handling UI here
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleDownload = () => {
    if (!projectId) return;
    const downloadUrl = projectsApi.downloadProject(projectId);
    window.open(downloadUrl, '_blank');
  };

  const handleRefresh = async () => {
    if (!projectId) return;

    try {
      const project = await projectsApi.getById(projectId);
      setCurrentProject(project);
    } catch (err) {
      console.error('Failed to refresh project:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary" />
          <p className="mt-4 text-base-content/70">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error || !currentProject) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-error mb-4">{error || 'Project not found'}</p>
          <button onClick={() => navigate('/')} className="btn btn-primary">
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const statusColor =
    currentProject.status === 'completed'
      ? 'text-success'
      : currentProject.status === 'failed'
      ? 'text-error'
      : currentProject.status === 'in_progress'
      ? 'text-primary'
      : 'text-base-content/50';

  const statusBadge =
    currentProject.status === 'completed'
      ? 'badge-success'
      : currentProject.status === 'failed'
      ? 'badge-error'
      : currentProject.status === 'in_progress'
      ? 'badge-primary'
      : 'badge-ghost';

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      {/* Header */}
      <header className="navbar bg-base-200 border-b border-base-300 px-6">
        <div className="flex-1">
          <button
            onClick={() => navigate('/projects')}
            className="btn btn-ghost btn-sm gap-2 mr-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-primary" />
            <div>
              <h1 className="text-lg font-bold">{currentProject.name}</h1>
              <p className="text-xs text-base-content/60">
                {currentProject.description}
              </p>
            </div>
          </div>
        </div>
        <div className="flex-none flex items-center gap-2">
          {/* Connection Status */}
          <div
            className={`flex items-center gap-1 text-xs ${
              isConnected ? 'text-success' : 'text-error'
            }`}
          >
            {isConnected ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>

          {/* Status Badge */}
          <div className={`badge ${statusBadge} gap-1`}>
            <span className={statusColor}>●</span>
            {currentProject.status}
          </div>

          {/* Actions */}
          <button
            onClick={handleRefresh}
            className="btn btn-ghost btn-sm btn-square"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleDownload}
            className="btn btn-ghost btn-sm gap-2"
            disabled={currentProject.files.length === 0}
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
      </header>

      {/* SPARC Progress */}
      <div className="bg-base-200 border-b border-base-300 px-6 py-4">
        <SPARCProgressBar currentPhase={currentProject.currentPhase} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Agents */}
        <div className="w-80 border-r border-base-300 bg-base-200 overflow-y-auto">
          <div className="p-4 border-b border-base-300">
            <h2 className="text-sm font-semibold">Agent Team</h2>
            <p className="text-xs text-base-content/50 mt-0.5">
              {currentProject.agents.length} agents working
            </p>
          </div>
          <div className="p-4">
            <AgentStatusPanel agents={currentProject.agents} />
          </div>
        </div>

        {/* Center Content - Tabs */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="tabs tabs-boxed bg-base-200 border-b border-base-300 p-2">
            <button
              className={`tab ${activeTab === 'builder' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('builder')}
            >
              Builder
            </button>
            <button
              className={`tab ${activeTab === 'preview' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('preview')}
            >
              Preview
            </button>
            <button
              className={`tab ${activeTab === 'history' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              History
            </button>
            <button
              className={`tab ${activeTab === 'console' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('console')}
            >
              Console
            </button>
            <button
              className={`tab ${activeTab === 'files' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('files')}
            >
              Files ({currentProject.files.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'builder' && (
              <div className="flex h-full">
                <div className="flex-1 flex flex-col">
                  {/* Activity/Chat sub-tabs */}
                  <div className="tabs tabs-sm bg-base-100 border-b border-base-300 p-1">
                    <button
                      className="tab tab-active"
                      onClick={() => {}}
                    >
                      Activity
                    </button>
                    <button
                      className="tab"
                      onClick={() => {}}
                    >
                      Chat
                    </button>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <ActivityFeed messages={currentProject.chatHistory} />
                  </div>
                  <div className="border-t border-base-300">
                    <ChatInterface
                      messages={[]}
                      onSendMessage={handleSendMessage}
                      isLoading={isSendingMessage}
                      disabled={currentProject.status === 'completed' || currentProject.status === 'failed'}
                    />
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'preview' && (
              <ContainerPreview
                projectId={projectId || ''}
                projectPath={`/generated-projects/${projectId}`}
              />
            )}
            {activeTab === 'history' && (
              <GitHistory projectId={projectId || ''} />
            )}
            {activeTab === 'console' && (
              <ContainerLogs projectId={projectId || ''} />
            )}
            {activeTab === 'files' && (
              <FileExplorer files={currentProject.files} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
