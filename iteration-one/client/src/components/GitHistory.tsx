import React, { useEffect, useState } from 'react';
import { useGitStore } from '../store/gitStore';

interface GitHistoryProps {
  projectId: string;
}

export const GitHistory: React.FC<GitHistoryProps> = ({ projectId }) => {
  const {
    commits,
    currentBranch,
    isLoading,
    error,
    fetchHistory,
    fetchBranches,
    rollback,
  } = useGitStore();

  const [rollbackConfirm, setRollbackConfirm] = useState<string | null>(null);

  useEffect(() => {
    if (projectId) {
      fetchHistory(projectId);
      fetchBranches(projectId);
    }
  }, [projectId, fetchHistory, fetchBranches]);

  const handleRollback = async (commitHash: string) => {
    await rollback(projectId, commitHash);
    setRollbackConfirm(null);
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  };

  if (isLoading && commits.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading loading-spinner loading-lg"></div>
        <span className="ml-3 text-base-content/70">Loading git history...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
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
    );
  }

  if (commits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-base-content/50">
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
        <p className="text-lg">No commits yet</p>
        <p className="text-sm">Git history will appear here once you create your project</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-base-300">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Git History</h2>
          <div className="badge badge-primary badge-outline">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3 w-3 mr-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
              />
            </svg>
            {currentBranch}
          </div>
        </div>
        <div className="text-sm text-base-content/60">
          {commits.length} {commits.length === 1 ? 'commit' : 'commits'}
        </div>
      </div>

      {/* Commit List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">
          {commits.map((commit, index) => (
            <div
              key={commit.hash}
              className="card bg-base-200 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="card-body p-4">
                {/* Commit Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <code className="text-xs font-mono bg-base-300 px-2 py-1 rounded">
                        {commit.hash.substring(0, 7)}
                      </code>
                      {index === 0 && (
                        <span className="badge badge-success badge-sm">HEAD</span>
                      )}
                    </div>
                    <p className="font-medium text-base-content mb-1">
                      {commit.message}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-base-content/60">
                      <span>{commit.author}</span>
                      <span>•</span>
                      <span>{formatDate(commit.date)}</span>
                    </div>
                  </div>

                  {/* Rollback Button */}
                  {index > 0 && (
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => setRollbackConfirm(commit.hash)}
                      disabled={isLoading}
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
                          d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                        />
                      </svg>
                      Rollback
                    </button>
                  )}
                </div>

                {/* Prompt Badge */}
                {commit.prompt && (
                  <div className="mt-3 p-3 bg-base-300/50 rounded-lg">
                    <div className="text-xs text-base-content/60 mb-1">Prompt:</div>
                    <p className="text-sm text-base-content/80 italic">"{commit.prompt}"</p>
                  </div>
                )}

                {/* Files Changed */}
                {commit.filesChanged && commit.filesChanged.length > 0 && (
                  <div className="mt-3">
                    <div className="text-xs text-base-content/60 mb-2">
                      {commit.filesChanged.length} file{commit.filesChanged.length !== 1 && 's'} changed
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {commit.filesChanged.slice(0, 5).map((file) => (
                        <code
                          key={file}
                          className="text-xs bg-base-300 px-2 py-1 rounded"
                        >
                          {file}
                        </code>
                      ))}
                      {commit.filesChanged.length > 5 && (
                        <span className="text-xs text-base-content/60 px-2 py-1">
                          +{commit.filesChanged.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rollback Confirmation Modal */}
      {rollbackConfirm && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Confirm Rollback</h3>
            <p className="mb-4">
              Are you sure you want to rollback to commit{' '}
              <code className="bg-base-300 px-2 py-1 rounded">
                {rollbackConfirm.substring(0, 7)}
              </code>
              ?
            </p>
            <div className="alert alert-warning mb-4">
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
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <span className="text-sm">
                This will reset your project to this commit. Any changes after this point will be lost.
              </span>
            </div>
            <div className="modal-action">
              <button
                className="btn btn-ghost"
                onClick={() => setRollbackConfirm(null)}
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                className="btn btn-warning"
                onClick={() => handleRollback(rollbackConfirm)}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Rolling back...
                  </>
                ) : (
                  'Rollback'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
