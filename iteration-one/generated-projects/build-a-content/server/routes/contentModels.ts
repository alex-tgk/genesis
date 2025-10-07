import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '../storage.js';
import { ContentModel, ApiResponse } from '../../shared/types.js';

export const contentModelRouter = Router();

// Get all content models
contentModelRouter.get('/', (_req, res) => {
  const models = storage.getAllModels();
  const response: ApiResponse<ContentModel[]> = {
    success: true,
    data: models,
  };
  res.json(response);
});

// Get single content model
contentModelRouter.get('/:id', (req, res) => {
  const model = storage.getModel(req.params.id);
  if (!model) {
    const response: ApiResponse<ContentModel> = {
      success: false,
      error: 'Model not found',
    };
    return res.status(404).json(response);
  }

  const response: ApiResponse<ContentModel> = {
    success: true,
    data: model,
  };
  res.json(response);
});

// Create content model
contentModelRouter.post('/', (req, res) => {
  const { name, slug, description, fields } = req.body;

  if (!name || !slug) {
    const response: ApiResponse<ContentModel> = {
      success: false,
      error: 'Name and slug are required',
    };
    return res.status(400).json(response);
  }

  // Check if slug already exists
  const existing = storage.getModelBySlug(slug);
  if (existing) {
    const response: ApiResponse<ContentModel> = {
      success: false,
      error: 'A model with this slug already exists',
    };
    return res.status(400).json(response);
  }

  const now = new Date().toISOString();
  const model: ContentModel = {
    id: uuidv4(),
    name,
    slug,
    description: description || '',
    fields: fields || [],
    createdAt: now,
    updatedAt: now,
  };

  storage.saveModel(model);

  const response: ApiResponse<ContentModel> = {
    success: true,
    data: model,
  };
  res.status(201).json(response);
});

// Update content model
contentModelRouter.put('/:id', (req, res) => {
  const existing = storage.getModel(req.params.id);
  if (!existing) {
    const response: ApiResponse<ContentModel> = {
      success: false,
      error: 'Model not found',
    };
    return res.status(404).json(response);
  }

  const { name, slug, description, fields } = req.body;

  // Check if slug is being changed to one that already exists
  if (slug !== existing.slug) {
    const conflicting = storage.getModelBySlug(slug);
    if (conflicting) {
      const response: ApiResponse<ContentModel> = {
        success: false,
        error: 'A model with this slug already exists',
      };
      return res.status(400).json(response);
    }
  }

  const updated: ContentModel = {
    ...existing,
    name: name || existing.name,
    slug: slug || existing.slug,
    description: description !== undefined ? description : existing.description,
    fields: fields || existing.fields,
    updatedAt: new Date().toISOString(),
  };

  storage.saveModel(updated);

  const response: ApiResponse<ContentModel> = {
    success: true,
    data: updated,
  };
  res.json(response);
});

// Delete content model
contentModelRouter.delete('/:id', (req, res) => {
  const model = storage.getModel(req.params.id);
  if (!model) {
    const response: ApiResponse<never> = {
      success: false,
      error: 'Model not found',
    };
    return res.status(404).json(response);
  }

  // Delete all entries for this model
  const entries = storage.getEntriesByModel(req.params.id);
  entries.forEach(entry => storage.deleteEntry(entry.id));

  storage.deleteModel(req.params.id);

  const response: ApiResponse<{ deleted: boolean }> = {
    success: true,
    data: { deleted: true },
  };
  res.json(response);
});
