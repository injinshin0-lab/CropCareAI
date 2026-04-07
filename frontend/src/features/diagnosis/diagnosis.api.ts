import { apiClient, BACKEND_ORIGIN } from '@/lib/axios';

export interface Diagnosis {
  id: number;
  userId: number;
  imagePath: string;
  cropName: string;
  predictedDisease: string;
  confidence: number;
  top_k: DiagnosisCandidate[];
  createdAt: string;
}

export interface DiagnosisCandidate {
  label: string;
  confidence: number;
}

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
  };
};

export async function createDiagnosis(payload: { cropName: string; file: File }) {
  const formData = new FormData();
  formData.append('cropName', payload.cropName);
  formData.append('file', payload.file);

  const { data } = await apiClient.post<ApiEnvelope<Diagnosis>>('/diagnoses', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 120000,
  });

  return data.data;
}

export async function fetchDiagnosis(id: number) {
  const { data } = await apiClient.get<ApiEnvelope<Diagnosis>>(`/diagnoses/${id}`);
  return data.data;
}

export async function fetchDiagnosisHistory() {
  const { data } = await apiClient.get<ApiEnvelope<Diagnosis[]>>('/diagnoses/history');
  return data.data;
}

export function resolveDiagnosisImageUrl(imagePath: string) {
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  return `${BACKEND_ORIGIN}${imagePath}`;
}
