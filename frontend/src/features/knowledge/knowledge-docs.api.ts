import { apiClient } from '@/lib/axios';

export interface KnowledgeDocumentDetail {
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

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
};

export async function fetchKnowledgeDocumentDetail(id: number) {
  const { data } = await apiClient.get<ApiEnvelope<KnowledgeDocumentDetail>>(`/knowledge-docs/${id}`);
  return data.data;
}
