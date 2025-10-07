import { ContentModel, ContentEntry, ApiResponse, SearchResult } from '@shared/types';

const API_BASE = '/api';

async function handleResponse<T>(response: Response): Promise<T> {
  const data: ApiResponse<T> = await response.json();
  if (!data.success) {
    throw new Error(data.error || 'Request failed');
  }
  return data.data as T;
}

// Content Models API
export const modelsApi = {
  getAll: async (): Promise<ContentModel[]> => {
    const response = await fetch(`${API_BASE}/models`);
    return handleResponse<ContentModel[]>(response);
  },

  getById: async (id: string): Promise<ContentModel> => {
    const response = await fetch(`${API_BASE}/models/${id}`);
    return handleResponse<ContentModel>(response);
  },

  create: async (model: Omit<ContentModel, 'id' | 'createdAt' | 'updatedAt'>): Promise<ContentModel> => {
    const response = await fetch(`${API_BASE}/models`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(model),
    });
    return handleResponse<ContentModel>(response);
  },

  update: async (id: string, model: Partial<ContentModel>): Promise<ContentModel> => {
    const response = await fetch(`${API_BASE}/models/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(model),
    });
    return handleResponse<ContentModel>(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/models/${id}`, {
      method: 'DELETE',
    });
    await handleResponse<{ deleted: boolean }>(response);
  },
};

// Content Entries API
export const entriesApi = {
  getAll: async (modelId?: string): Promise<ContentEntry[]> => {
    const url = modelId
      ? `${API_BASE}/entries?modelId=${modelId}`
      : `${API_BASE}/entries`;
    const response = await fetch(url);
    return handleResponse<ContentEntry[]>(response);
  },

  getById: async (id: string): Promise<ContentEntry> => {
    const response = await fetch(`${API_BASE}/entries/${id}`);
    return handleResponse<ContentEntry>(response);
  },

  create: async (entry: Omit<ContentEntry, 'id' | 'modelSlug' | 'createdAt' | 'updatedAt' | 'publishedAt'>): Promise<ContentEntry> => {
    const response = await fetch(`${API_BASE}/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    return handleResponse<ContentEntry>(response);
  },

  update: async (id: string, entry: Partial<ContentEntry>): Promise<ContentEntry> => {
    const response = await fetch(`${API_BASE}/entries/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    return handleResponse<ContentEntry>(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/entries/${id}`, {
      method: 'DELETE',
    });
    await handleResponse<{ deleted: boolean }>(response);
  },

  search: async (query: string, modelId?: string): Promise<SearchResult> => {
    const url = modelId
      ? `${API_BASE}/entries/search?q=${encodeURIComponent(query)}&modelId=${modelId}`
      : `${API_BASE}/entries/search?q=${encodeURIComponent(query)}`;
    const response = await fetch(url);
    return handleResponse<SearchResult>(response);
  },
};
