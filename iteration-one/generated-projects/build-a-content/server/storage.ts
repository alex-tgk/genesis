import { ContentModel, ContentEntry } from '../shared/types.js';

// In-memory storage (in production, use a real database)
class Storage {
  private models: Map<string, ContentModel> = new Map();
  private entries: Map<string, ContentEntry> = new Map();

  // Content Models
  getAllModels(): ContentModel[] {
    return Array.from(this.models.values());
  }

  getModel(id: string): ContentModel | undefined {
    return this.models.get(id);
  }

  getModelBySlug(slug: string): ContentModel | undefined {
    return Array.from(this.models.values()).find(m => m.slug === slug);
  }

  saveModel(model: ContentModel): void {
    this.models.set(model.id, model);
  }

  deleteModel(id: string): boolean {
    return this.models.delete(id);
  }

  // Content Entries
  getAllEntries(): ContentEntry[] {
    return Array.from(this.entries.values());
  }

  getEntry(id: string): ContentEntry | undefined {
    return this.entries.get(id);
  }

  getEntriesByModel(modelId: string): ContentEntry[] {
    return Array.from(this.entries.values()).filter(e => e.modelId === modelId);
  }

  getEntriesByModelSlug(slug: string): ContentEntry[] {
    return Array.from(this.entries.values()).filter(e => e.modelSlug === slug);
  }

  getPublishedEntriesByModelSlug(slug: string): ContentEntry[] {
    return this.getEntriesByModelSlug(slug).filter(e => e.status === 'published');
  }

  saveEntry(entry: ContentEntry): void {
    this.entries.set(entry.id, entry);
  }

  deleteEntry(id: string): boolean {
    return this.entries.delete(id);
  }

  searchEntries(query: string, modelId?: string): ContentEntry[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.entries.values()).filter(entry => {
      if (modelId && entry.modelId !== modelId) {
        return false;
      }

      // Search in all data fields
      return Object.values(entry.data).some(value => {
        if (typeof value === 'string') {
          return value.toLowerCase().includes(lowerQuery);
        }
        if (Array.isArray(value)) {
          return value.some(v => v.toLowerCase().includes(lowerQuery));
        }
        return false;
      });
    });
  }
}

export const storage = new Storage();
