import axios from 'axios';
import {
  Project,
  Message,
  ProjectFile,
  CreateProjectRequest,
  CreateProjectResponse,
  ProjectListResponse,
  SendMessageRequest,
  SendMessageResponse,
} from '@genesis/shared';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const projectsApi = {
  create: async (prompt: string): Promise<Project> => {
    const response = await api.post<CreateProjectResponse>('/projects', {
      prompt,
    } as CreateProjectRequest);
    return response.data.project;
  },

  getAll: async (): Promise<Project[]> => {
    const response = await api.get<ProjectListResponse>('/projects');
    return response.data.projects;
  },

  getById: async (id: string): Promise<Project> => {
    const response = await api.get<{ project: Project }>(`/projects/${id}`);
    return response.data.project;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/projects/${id}`);
  },

  sendMessage: async (projectId: string, message: string): Promise<Message> => {
    const response = await api.post<SendMessageResponse>(
      `/projects/${projectId}/messages`,
      { message } as SendMessageRequest
    );
    return response.data.response;
  },

  getFiles: async (projectId: string): Promise<ProjectFile[]> => {
    const response = await api.get<{ files: ProjectFile[] }>(
      `/projects/${projectId}/files`
    );
    return response.data.files;
  },

  downloadProject: (projectId: string): string => {
    return `${API_BASE_URL}/projects/${projectId}/download`;
  },
};

export default api;
