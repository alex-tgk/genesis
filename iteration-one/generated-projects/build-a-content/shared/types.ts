export type FieldType = 'text' | 'textarea' | 'markdown' | 'image' | 'reference';

export interface ContentField {
  id: string;
  name: string;
  fieldType: FieldType;
  required: boolean;
  referenceModel?: string; // For reference field type
}

export interface ContentModel {
  id: string;
  name: string;
  slug: string;
  description: string;
  fields: ContentField[];
  createdAt: string;
  updatedAt: string;
}

export type ContentStatus = 'draft' | 'published';

export interface ContentEntry {
  id: string;
  modelId: string;
  modelSlug: string;
  status: ContentStatus;
  data: Record<string, string | string[]>; // field values
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface SearchResult {
  entries: ContentEntry[];
  total: number;
}
