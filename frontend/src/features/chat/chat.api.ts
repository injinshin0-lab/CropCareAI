import { apiClient } from '@/lib/axios';

export interface ChatSession {
  id: number;
  userId: number;
  diagnosisId: number;
  createdAt: string;
}

export interface ReferenceDocument {
  document_id: string;
  title: string;
  snippet: string;
  source: string;
  source_url?: string;
  matched_by?: string;
  relevance_score?: number;
}

export interface ChatMessage {
  id: number;
  sessionId: number;
  role: string;
  content: string;
  reference_docs: ReferenceDocument[];
  createdAt: string;
}

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
};

export async function createChatSession(diagnosisId: number) {
  const { data } = await apiClient.post<ApiEnvelope<ChatSession>>('/chat-sessions', { diagnosisId });
  return data.data;
}

export async function fetchChatMessages(sessionId: number) {
  const { data } = await apiClient.get<ApiEnvelope<ChatMessage[]>>(`/chat-sessions/${sessionId}/messages`);
  return data.data;
}

export async function sendChatMessage(sessionId: number, content: string) {
  const { data } = await apiClient.post<ApiEnvelope<ChatMessage>>(`/chat-sessions/${sessionId}/messages`, { content });
  return data.data;
}
