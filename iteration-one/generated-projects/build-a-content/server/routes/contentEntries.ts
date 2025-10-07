import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '../storage.js';
import { ContentEntry, ApiResponse, SearchResult } from '../../shared/types.js';

export const contentEntryRouter = Router();

// Search entries
contentEntryRouter.get('/search', (req, res) => {
  const query = req.query.q as string;
  const modelId = req.query.modelId as string | undefined;

  if (!query) {
    const response: ApiResponse<SearchResult> = {
      success: false,
      error: 'Search query is required',
    };
    return res.status(400).json(response);
  }

  const entries = storage.searchEntries(query, modelId);
  const result: SearchResult = {
    entries,
    total: entries.length,
  };

  const response: ApiResponse<SearchResult> = {
    success: true,
    data: result,
  };
  res.json(response);
});

// Get all entries or by model
contentEntryRouter.get('/', (req, res) => {
  const modelId = req.query.modelId as string | undefined;
  const entries = modelId
    ? storage.getEntriesByModel(modelId)
    : storage.getAllEntries();

  const response: ApiResponse<ContentEntry[]> = {
    success: true,
    data: entries,
  };
  res.json(response);
});

// Get single entry
contentEntryRouter.get('/:id', (req, res) => {
  const entry = storage.getEntry(req.params.id);
  if (!entry) {
    const response: ApiResponse<ContentEntry> = {
      success: false,
      error: 'Entry not found',
    };
    return res.status(404).json(response);
  }

  const response: ApiResponse<ContentEntry> = {
    success: true,
    data: entry,
  };
  res.json(response);
});

// Create entry
contentEntryRouter.post('/', (req, res) => {
  const { modelId, status, data } = req.body;

  if (!modelId) {
    const response: ApiResponse<ContentEntry> = {
      success: false,
      error: 'Model ID is required',
    };
    return res.status(400).json(response);
  }

  const model = storage.getModel(modelId);
  if (!model) {
    const response: ApiResponse<ContentEntry> = {
      success: false,
      error: 'Model not found',
    };
    return res.status(404).json(response);
  }

  const now = new Date().toISOString();
  const entry: ContentEntry = {
    id: uuidv4(),
    modelId,
    modelSlug: model.slug,
    status: status || 'draft',
    data: data || {},
    createdAt: now,
    updatedAt: now,
    publishedAt: status === 'published' ? now : undefined,
  };

  storage.saveEntry(entry);

  const response: ApiResponse<ContentEntry> = {
    success: true,
    data: entry,
  };
  res.status(201).json(response);
});

// Update entry
contentEntryRouter.put('/:id', (req, res) => {
  const existing = storage.getEntry(req.params.id);
  if (!existing) {
    const response: ApiResponse<ContentEntry> = {
      success: false,
      error: 'Entry not found',
    };
    return res.status(404).json(response);
  }

  const { status, data } = req.body;
  const now = new Date().toISOString();

  const updated: ContentEntry = {
    ...existing,
    status: status || existing.status,
    data: data || existing.data,
    updatedAt: now,
    publishedAt:
      status === 'published' && existing.status !== 'published'
        ? now
        : existing.publishedAt,
  };

  storage.saveEntry(updated);

  const response: ApiResponse<ContentEntry> = {
    success: true,
    data: updated,
  };
  res.json(response);
});

// Delete entry
contentEntryRouter.delete('/:id', (req, res) => {
  const entry = storage.getEntry(req.params.id);
  if (!entry) {
    const response: ApiResponse<never> = {
      success: false,
      error: 'Entry not found',
    };
    return res.status(404).json(response);
  }

  storage.deleteEntry(req.params.id);

  const response: ApiResponse<{ deleted: boolean }> = {
    success: true,
    data: { deleted: true },
  };
  res.json(response);
});
