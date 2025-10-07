import React, { useEffect, useRef, useState } from 'react';
import { useContainerStore } from '../store/containerStore';

interface ContainerLogsProps {
  projectId: string;
}

export const ContainerLogs: React.FC<ContainerLogsProps> = ({ projectId }) => {
  const { getLogs, fetchLogs, clearLogs, getContainer } = useContainerStore();
  const [autoScroll, setAutoScroll] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const logsEndRef = useRef<HTMLDivElement>(null);
  const logsContainerRef = useRef<HTMLDivElement>(null);

  const logs = getLogs(projectId);
  const container = getContainer(projectId);

  useEffect(() => {
    if (projectId && container?.status === 'running') {
      fetchLogs(projectId);
      // Refresh logs periodically
      const interval = setInterval(() => {
        fetchLogs(projectId);
      }, 2000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [projectId, container?.status]);

  useEffect(() => {
    if (autoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const handleCopyLogs = () => {
    const logsText = logs.join('\n');
    navigator.clipboard.writeText(logsText);
    // Could add a toast notification here
  };

  const handleClearLogs = () => {
    clearLogs(projectId);
  };

  const handleScroll = () => {
    if (!logsContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = logsContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setAutoScroll(isNearBottom);
  };

  const filteredLogs = searchTerm
    ? logs.filter((log) => log.toLowerCase().includes(searchTerm.toLowerCase()))
    : logs;

  const getLogLineClass = (log: string): string => {
    const lower = log.toLowerCase();
    if (lower.includes('error') || lower.includes('err')) {
      return 'text-error';
    }
    if (lower.includes('warn') || lower.includes('warning')) {
      return 'text-warning';
    }
    if (lower.includes('info')) {
      return 'text-info';
    }
    if (lower.includes('success') || lower.includes('ready')) {
      return 'text-success';
    }
    return 'text-base-content/80';
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-base-300">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Container Logs</h2>
          <div className="text-xs text-base-content/60">
            {logs.length} {logs.length === 1 ? 'line' : 'lines'}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="form-control">
            <div className="input-group input-group-sm">
              <input
                type="text"
                placeholder="Search logs..."
                className="input input-bordered input-sm w-40"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  className="btn btn-square btn-sm"
                  onClick={() => setSearchTerm('')}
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
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Auto-scroll toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="toggle toggle-sm toggle-primary"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            <span className="text-xs text-base-content/70">Auto-scroll</span>
          </label>

          {/* Copy button */}
          <button
            className="btn btn-sm btn-ghost"
            onClick={handleCopyLogs}
            disabled={logs.length === 0}
            title="Copy logs"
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
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </button>

          {/* Clear button */}
          <button
            className="btn btn-sm btn-ghost"
            onClick={handleClearLogs}
            disabled={logs.length === 0}
            title="Clear logs"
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
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Logs Display */}
      <div
        ref={logsContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto bg-base-300 p-4 font-mono text-xs"
      >
        {logs.length === 0 ? (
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
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p className="text-base mb-2">No logs yet</p>
            <p className="text-sm">
              {container?.status === 'running'
                ? 'Logs will appear here once your container starts generating output'
                : 'Start a container to see logs'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredLogs.map((log, index) => (
              <div
                key={`${index}-${log.substring(0, 20)}`}
                className={`whitespace-pre-wrap break-all ${getLogLineClass(log)}`}
              >
                <span className="text-base-content/40 mr-2 select-none">
                  {String(index + 1).padStart(4, ' ')}
                </span>
                {searchTerm ? (
                  <span
                    dangerouslySetInnerHTML={{
                      __html: log.replace(
                        new RegExp(searchTerm, 'gi'),
                        (match) => `<mark class="bg-warning text-warning-content">${match}</mark>`
                      ),
                    }}
                  />
                ) : (
                  log
                )}
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        )}

        {searchTerm && filteredLogs.length === 0 && logs.length > 0 && (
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <p className="text-base mb-2">No results found</p>
            <p className="text-sm">Try a different search term</p>
          </div>
        )}
      </div>

      {/* Status Bar */}
      {container && (
        <div className="flex items-center justify-between p-2 bg-base-200 border-t border-base-300 text-xs text-base-content/60">
          <div className="flex items-center gap-3">
            <span>Container: {container.containerId?.substring(0, 12) || 'N/A'}</span>
            {container.port && <span>Port: {container.port}</span>}
          </div>
          {autoScroll && (
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse"></div>
              <span>Live</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
