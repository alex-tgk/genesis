import { create } from 'zustand';
import type { GitCommit, GitStatus } from '@genesis/shared';

interface GitStore {
  // State
  commits: GitCommit[];
  currentBranch: string;
  branches: string[];
  gitStatus: GitStatus | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setCommits: (commits: GitCommit[]) => void;
  addCommit: (commit: GitCommit) => void;
  setGitStatus: (status: GitStatus | null) => void;
  setCurrentBranch: (branch: string) => void;
  setBranches: (branches: string[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // API calls
  fetchHistory: (projectId: string, limit?: number) => Promise<void>;
  fetchStatus: (projectId: string) => Promise<void>;
  fetchBranches: (projectId: string) => Promise<void>;
  rollback: (projectId: string, commitHash: string) => Promise<void>;
  createBranch: (projectId: string, branchName: string) => Promise<void>;
  checkoutBranch: (projectId: string, branchName: string) => Promise<void>;
  reset: () => void;
}

export const useGitStore = create<GitStore>((set, get) => ({
  // Initial state
  commits: [],
  currentBranch: 'main',
  branches: [],
  gitStatus: null,
  isLoading: false,
  error: null,

  // Setters
  setCommits: (commits) => set({ commits }),

  addCommit: (commit) =>
    set((state) => ({
      commits: [commit, ...state.commits],
    })),

  setGitStatus: (status) => set({ gitStatus: status }),

  setCurrentBranch: (branch) => set({ currentBranch: branch }),

  setBranches: (branches) => set({ branches }),

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  // API calls
  fetchHistory: async (projectId: string, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/git/${projectId}/history?limit=${limit}`);
      if (!response.ok) throw new Error('Failed to fetch git history');

      const data = await response.json();
      set({ commits: data.history, isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false
      });
    }
  },

  fetchStatus: async (projectId: string) => {
    try {
      const response = await fetch(`/api/git/${projectId}/status`);
      if (!response.ok) throw new Error('Failed to fetch git status');

      const data = await response.json();
      set({
        gitStatus: data.status,
        currentBranch: data.status.branch
      });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  },

  fetchBranches: async (projectId: string) => {
    try {
      const response = await fetch(`/api/git/${projectId}/branches`);
      if (!response.ok) throw new Error('Failed to fetch branches');

      const data = await response.json();
      set({ branches: data.branches });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  },

  rollback: async (projectId: string, commitHash: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/git/${projectId}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commitHash }),
      });

      if (!response.ok) throw new Error('Failed to rollback');

      // Refresh history and status
      await get().fetchHistory(projectId);
      await get().fetchStatus(projectId);

      set({ isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false
      });
    }
  },

  createBranch: async (projectId: string, branchName: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/git/${projectId}/branch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchName }),
      });

      if (!response.ok) throw new Error('Failed to create branch');

      await get().fetchBranches(projectId);
      set({ isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false
      });
    }
  },

  checkoutBranch: async (projectId: string, branchName: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/git/${projectId}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchName }),
      });

      if (!response.ok) throw new Error('Failed to checkout branch');

      await get().fetchHistory(projectId);
      await get().fetchStatus(projectId);
      set({ currentBranch: branchName, isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false
      });
    }
  },

  reset: () => set({
    commits: [],
    currentBranch: 'main',
    branches: [],
    gitStatus: null,
    isLoading: false,
    error: null,
  }),
}));
