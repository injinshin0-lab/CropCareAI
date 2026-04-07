import { apiClient } from '@/lib/axios';
import type { Diagnosis } from '@/features/diagnosis/diagnosis.api';

export interface KnowledgeDocument {
  id: number;
  cropName: string;
  diseaseName: string;
  title: string;
  content: string;
  sourceType: string;
  sourcePath: string;
  contentSummary: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeImportPreviewPayload {
  title: string;
  rawContent: string;
  sourceType: string;
  sourcePath: string;
  cropName?: string;
  diseaseName?: string;
}

export interface UrlImportPreviewPayload {
  url: string;
  title?: string;
  cropName?: string;
  diseaseName?: string;
}

export interface DuplicateKnowledgeDocument {
  id: number;
  title: string;
  cropName: string;
  diseaseName: string;
  sourcePath: string;
  duplicateReason: string;
  similarityScore: number;
}

export interface KnowledgeImportPreview {
  suggestedDocument: UpsertKnowledgeDocumentPayload;
  duplicateCandidates: DuplicateKnowledgeDocument[];
  warnings: string[];
}

export interface UpsertKnowledgeDocumentPayload {
  cropName: string;
  diseaseName: string;
  title: string;
  content: string;
  sourceType: string;
  sourcePath: string;
  contentSummary: string;
}

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
};

export async function fetchKnowledgeDocuments() {
  const { data } = await apiClient.get<ApiEnvelope<KnowledgeDocument[]>>('/admin/knowledge-docs');
  return data.data;
}

export async function fetchKnowledgeDocument(id: number) {
  const { data } = await apiClient.get<ApiEnvelope<KnowledgeDocument>>(`/admin/knowledge-docs/${id}`);
  return data.data;
}

export async function createKnowledgeDocument(payload: UpsertKnowledgeDocumentPayload) {
  const { data } = await apiClient.post<ApiEnvelope<KnowledgeDocument>>('/admin/knowledge-docs', payload);
  return data.data;
}

export async function previewKnowledgeDocumentImport(payload: KnowledgeImportPreviewPayload) {
  const { data } = await apiClient.post<ApiEnvelope<KnowledgeImportPreview>>('/admin/knowledge-docs/import/preview', payload);
  return data.data;
}

export async function previewKnowledgeDocumentImportFromUrl(payload: UrlImportPreviewPayload) {
  const { data } = await apiClient.post<ApiEnvelope<KnowledgeImportPreview>>('/admin/knowledge-docs/import/from-url', payload);
  return data.data;
}

export async function previewKnowledgeDocumentImportFromPdf(payload: {
  file: File;
  title?: string;
  cropName?: string;
  diseaseName?: string;
}) {
  const formData = new FormData();
  formData.append('file', payload.file);
  if (payload.title) {
    formData.append('title', payload.title);
  }
  if (payload.cropName) {
    formData.append('cropName', payload.cropName);
  }
  if (payload.diseaseName) {
    formData.append('diseaseName', payload.diseaseName);
  }

  const { data } = await apiClient.post<ApiEnvelope<KnowledgeImportPreview>>('/admin/knowledge-docs/import/from-pdf', formData, {
    timeout: 300000,
  });
  return data.data;
}

export async function updateKnowledgeDocument(id: number, payload: UpsertKnowledgeDocumentPayload) {
  const { data } = await apiClient.put<ApiEnvelope<KnowledgeDocument>>(`/admin/knowledge-docs/${id}`, payload);
  return data.data;
}

export async function deleteKnowledgeDocument(id: number) {
  await apiClient.delete(`/admin/knowledge-docs/${id}`);
}

export async function fetchAdminDiagnoses() {
  const { data } = await apiClient.get<ApiEnvelope<Diagnosis[]>>('/admin/diagnoses');
  return data.data;
}
