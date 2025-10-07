import { Router } from 'express';
import { storage } from '../storage.js';
import { ApiResponse, ContentEntry } from '../../shared/types.js';

export const apiRouter = Router();

// Public API to get all published content for a model by slug
apiRouter.get('/:modelSlug', (req, res) => {
  const { modelSlug } = req.params;

  const model = storage.getModelBySlug(modelSlug);
  if (!model) {
    const response: ApiResponse<never> = {
      success: false,
      error: `Content model '${modelSlug}' not found`,
    };
    return res.status(404).json(response);
  }

  const entries = storage.getPublishedEntriesByModelSlug(modelSlug);

  const response: ApiResponse<ContentEntry[]> = {
    success: true,
    data: entries,
  };
  res.json(response);
});

// Public API to get single published entry by ID
apiRouter.get('/:modelSlug/:entryId', (req, res) => {
  const { modelSlug, entryId } = req.params;

  const model = storage.getModelBySlug(modelSlug);
  if (!model) {
    const response: ApiResponse<never> = {
      success: false,
      error: `Content model '${modelSlug}' not found`,
    };
    return res.status(404).json(response);
  }

  const entry = storage.getEntry(entryId);
  if (!entry || entry.modelSlug !== modelSlug || entry.status !== 'published') {
    const response: ApiResponse<never> = {
      success: false,
      error: 'Content entry not found',
    };
    return res.status(404).json(response);
  }

  const response: ApiResponse<ContentEntry> = {
    success: true,
    data: entry,
  };
  res.json(response);
});
