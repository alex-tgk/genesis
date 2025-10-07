import { create } from 'zustand';
import type { ContainerInfo, ContainerStatus, ContainerAvailability } from '@genesis/shared';

interface ContainerStore {
  // State
  containers: Map<string, ContainerInfo>;
  containerLogs: Map<string, string[]>;
  dockerAvailable: boolean;
  dockerVersion: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setContainer: (projectId: string, info: ContainerInfo) => void;
  updateContainerStatus: (projectId: string, status: ContainerStatus) => void;
  appendLogs: (projectId: string, logs: string) => void;
  clearLogs: (projectId: string) => void;
  setDockerAvailable: (available: boolean, version?: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  getContainer: (projectId: string) => ContainerInfo | undefined;
  getLogs: (projectId: string) => string[];

  // API calls
  checkAvailability: () => Promise<ContainerAvailability>;
  startContainer: (projectId: string, options?: { port?: number; env?: Record<string, string> }) => Promise<void>;
  stopContainer: (projectId: string) => Promise<void>;
  restartContainer: (projectId: string) => Promise<void>;
  removeContainer: (projectId: string) => Promise<void>;
  fetchLogs: (projectId: string, tail?: number) => Promise<void>;
  reset: () => void;
}

export const useContainerStore = create<ContainerStore>((set, get) => ({
  // Initial state
  containers: new Map(),
  containerLogs: new Map(),
  dockerAvailable: false,
  dockerVersion: null,
  isLoading: false,
  error: null,

  // Setters
  setContainer: (projectId, info) =>
    set((state) => {
      const newContainers = new Map(state.containers);
      newContainers.set(projectId, info);
      return { containers: newContainers };
    }),

  updateContainerStatus: (projectId, status) =>
    set((state) => {
      const container = state.containers.get(projectId);
      if (!container) return state;

      const newContainers = new Map(state.containers);
      newContainers.set(projectId, { ...container, status });
      return { containers: newContainers };
    }),

  appendLogs: (projectId, logs) =>
    set((state) => {
      const currentLogs = state.containerLogs.get(projectId) || [];
      const newLogs = new Map(state.containerLogs);
      // Split logs by newline and add to array
      const logLines = logs.split('\n').filter(line => line.trim());
      newLogs.set(projectId, [...currentLogs, ...logLines]);
      return { containerLogs: newLogs };
    }),

  clearLogs: (projectId) =>
    set((state) => {
      const newLogs = new Map(state.containerLogs);
      newLogs.delete(projectId);
      return { containerLogs: newLogs };
    }),

  setDockerAvailable: (available, version) =>
    set({ dockerAvailable: available, dockerVersion: version || null }),

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  getContainer: (projectId) => get().containers.get(projectId),

  getLogs: (projectId) => get().containerLogs.get(projectId) || [],

  // API calls
  checkAvailability: async () => {
    try {
      const response = await fetch('/api/containers/check');
      if (!response.ok) throw new Error('Failed to check Docker availability');

      const data: ContainerAvailability = await response.json();
      set({
        dockerAvailable: data.available,
        dockerVersion: data.version || null,
        error: data.error || null,
      });
      return data;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      set({
        dockerAvailable: false,
        error: errorMsg,
      });
      return { available: false, error: errorMsg };
    }
  },

  startContainer: async (projectId, options = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/containers/${projectId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      });

      if (!response.ok) throw new Error('Failed to start container');

      const data = await response.json();
      set({ isLoading: false });
      get().setContainer(projectId, data.container);
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false,
      });
    }
  },

  stopContainer: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/containers/${projectId}/stop`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to stop container');

      get().updateContainerStatus(projectId, 'stopped');
      set({ isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false,
      });
    }
  },

  restartContainer: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/containers/${projectId}/restart`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to restart container');

      const data = await response.json();
      get().setContainer(projectId, data.container);
      get().clearLogs(projectId);
      set({ isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false,
      });
    }
  },

  removeContainer: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/containers/${projectId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to remove container');

      set((state) => {
        const newContainers = new Map(state.containers);
        newContainers.delete(projectId);
        const newLogs = new Map(state.containerLogs);
        newLogs.delete(projectId);
        return { containers: newContainers, containerLogs: newLogs, isLoading: false };
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false,
      });
    }
  },

  fetchLogs: async (projectId, tail = 100) => {
    try {
      const response = await fetch(`/api/containers/${projectId}/logs?tail=${tail}`);
      if (!response.ok) throw new Error('Failed to fetch logs');

      const data = await response.json();
      set((state) => {
        const newLogs = new Map(state.containerLogs);
        const logLines = data.logs.split('\n').filter((line: string) => line.trim());
        newLogs.set(projectId, logLines);
        return { containerLogs: newLogs };
      });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  },

  reset: () => set({
    containers: new Map(),
    containerLogs: new Map(),
    dockerAvailable: false,
    dockerVersion: null,
    isLoading: false,
    error: null,
  }),
}));
