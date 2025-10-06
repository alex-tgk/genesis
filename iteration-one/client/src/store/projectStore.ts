import { create } from 'zustand';
import { Project, Agent, ProjectFile, Message } from '@genesis/shared';

interface ProjectStore {
  currentProject: Project | null;
  projects: Project[];
  isConnected: boolean;

  setCurrentProject: (project: Project | null) => void;
  updateProject: (updates: Partial<Project>) => void;
  updateAgent: (agentId: string, updates: Partial<Agent>) => void;
  addMessage: (message: Message) => void;
  addOrUpdateFile: (file: ProjectFile) => void;
  setProjects: (projects: Project[]) => void;
  setConnected: (connected: boolean) => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  currentProject: null,
  projects: [],
  isConnected: false,

  setCurrentProject: (project) => set({ currentProject: project }),

  updateProject: (updates) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, ...updates }
        : null,
    })),

  updateAgent: (agentId, updates) =>
    set((state) => {
      if (!state.currentProject) return state;

      const agents = state.currentProject.agents.map((agent) =>
        agent.id === agentId ? { ...agent, ...updates } : agent
      );

      return {
        currentProject: { ...state.currentProject, agents },
      };
    }),

  addMessage: (message) =>
    set((state) => {
      if (!state.currentProject) return state;

      return {
        currentProject: {
          ...state.currentProject,
          chatHistory: [...state.currentProject.chatHistory, message],
        },
      };
    }),

  addOrUpdateFile: (file) =>
    set((state) => {
      if (!state.currentProject) return state;

      const existingFileIndex = state.currentProject.files.findIndex(
        (f) => f.path === file.path
      );

      const files =
        existingFileIndex >= 0
          ? state.currentProject.files.map((f, i) =>
              i === existingFileIndex ? file : f
            )
          : [...state.currentProject.files, file];

      return {
        currentProject: { ...state.currentProject, files },
      };
    }),

  setProjects: (projects) => set({ projects }),

  setConnected: (connected) => set({ isConnected: connected }),
}));
