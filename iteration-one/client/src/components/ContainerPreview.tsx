import React, { useEffect, useState } from 'react';
import { useContainerStore } from '../store/containerStore';
import type { ContainerStatus } from '@genesis/shared';

interface ContainerPreviewProps {
  projectId: string;
  projectPath?: string;
}

export const ContainerPreview: React.FC<ContainerPreviewProps> = ({
  projectId,
}) => {
  const {
    getContainer,
    dockerAvailable,
    dockerVersion,
    isLoading,
    error,
    checkAvailability,
    startContainer,
    stopContainer,
    restartContainer,
  } = useContainerStore();

  const [showIframe, setShowIframe] = useState(false);
  const container = getContainer(projectId);

  useEffect(() => {
    checkAvailability();
  }, []);

  useEffect(() => {
    // Show iframe with a slight delay after container is running
    if (container?.status === 'running' && container.url) {
      const timer = setTimeout(() => setShowIframe(true), 1000);
      return () => clearTimeout(timer);
    } else {
      setShowIframe(false);
    }
    return undefined;
  }, [container?.status, container?.url]);

  const handleStart = async () => {
    await startContainer(projectId);
  };

  const handleStop = async () => {
    await stopContainer(projectId);
    setShowIframe(false);
  };

  const handleRestart = async () => {
    setShowIframe(false);
    await restartContainer(projectId);
  };

  const getStatusColor = (status?: ContainerStatus): string => {
    switch (status) {
      case 'running':
        return 'badge-success';
      case 'creating':
        return 'badge-warning';
      case 'stopped':
        return 'badge-neutral';
      case 'failed':
        return 'badge-error';
      default:
        return 'badge-ghost';
    }
  };

  const getStatusText = (status?: ContainerStatus): string => {
    switch (status) {
      case 'running':
        return 'Running';
      case 'creating':
        return 'Creating...';
      case 'stopped':
        return 'Stopped';
      case 'failed':
        return 'Failed';
      default:
        return 'Not started';
    }
  };

  if (!dockerAvailable) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-16 w-16 text-base-content/30 mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
          />
        </svg>
        <h3 className="text-lg font-semibold mb-2">Docker Not Available</h3>
        <p className="text-base-content/60 text-center mb-4 max-w-md">
          {error || 'Docker or OrbStack is required to preview your application. Please install and start Docker or OrbStack.'}
        </p>
        <div className="flex gap-2">
          <a
            href="https://orbstack.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
          >
            Get OrbStack
          </a>
          <a
            href="https://www.docker.com/get-started"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
          >
            Get Docker
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-base-300">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Container Preview</h2>
          <div className={`badge ${getStatusColor(container?.status)}`}>
            <div className={`w-2 h-2 rounded-full mr-2 ${
              container?.status === 'running' ? 'bg-success animate-pulse' : 'bg-current'
            }`}></div>
            {getStatusText(container?.status)}
          </div>
          {dockerVersion && (
            <div className="text-xs text-base-content/50">
              Docker {dockerVersion}
            </div>
          )}
        </div>

        {/* Control Buttons */}
        <div className="flex gap-2">
          {!container || container.status === 'stopped' ? (
            <button
              className="btn btn-success btn-sm"
              onClick={handleStart}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="loading loading-spinner loading-xs"></span>
                  Starting...
                </>
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  Start Container
                </>
              )}
            </button>
          ) : (
            <>
              <button
                className="btn btn-sm btn-outline"
                onClick={handleRestart}
                disabled={isLoading || container.status === 'creating'}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Restart
              </button>
              <button
                className="btn btn-sm btn-error btn-outline"
                onClick={handleStop}
                disabled={isLoading || container.status === 'creating'}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
                  />
                </svg>
                Stop
              </button>
            </>
          )}
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 overflow-hidden bg-base-300">
        {error && (
          <div className="alert alert-error m-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="stroke-current shrink-0 h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {container?.status === 'creating' && (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="loading loading-spinner loading-lg text-primary"></div>
            <p className="mt-4 text-lg">Building and starting container...</p>
            <p className="text-sm text-base-content/60 mt-2">This may take a minute</p>
          </div>
        )}

        {container?.status === 'running' && container.url && (
          <div className="flex flex-col h-full">
            {/* URL Bar */}
            <div className="flex items-center gap-2 p-3 bg-base-200 border-b border-base-300">
              <div className="flex-1 flex items-center gap-2 bg-base-100 rounded-lg px-3 py-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-base-content/50"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <span className="text-sm font-mono flex-1">{container.url}</span>
              </div>
              <a
                href={container.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-ghost"
                title="Open in new tab"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
            </div>

            {/* Preview Iframe */}
            <div className="flex-1 relative">
              {!showIframe ? (
                <div className="flex items-center justify-center h-full">
                  <div className="loading loading-spinner loading-lg text-primary"></div>
                  <span className="ml-3">Loading preview...</span>
                </div>
              ) : (
                <iframe
                  src={container.url}
                  className="w-full h-full border-0"
                  title="Container Preview"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                />
              )}
            </div>
          </div>
        )}

        {!container && !error && (
          <div className="flex flex-col items-center justify-center h-full text-base-content/50">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-16 mb-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
              />
            </svg>
            <p className="text-lg mb-2">No container running</p>
            <p className="text-sm">Click "Start Container" to preview your application</p>
          </div>
        )}

        {container?.status === 'stopped' && (
          <div className="flex flex-col items-center justify-center h-full text-base-content/50">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-16 mb-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
              />
            </svg>
            <p className="text-lg mb-2">Container stopped</p>
            <p className="text-sm">Click "Start Container" to restart the preview</p>
          </div>
        )}

        {container?.status === 'failed' && (
          <div className="flex flex-col items-center justify-center h-full text-error">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-16 mb-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-lg mb-2">Container failed to start</p>
            <p className="text-sm text-base-content/60 mb-4">
              {container.error || 'Check the console logs for more details'}
            </p>
            <button className="btn btn-sm btn-primary" onClick={handleRestart}>
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
