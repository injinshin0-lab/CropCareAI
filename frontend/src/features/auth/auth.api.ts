import { apiClient } from '@/lib/axios';
import type { AuthUser } from '@/types/auth';

interface LoginRequest {
  email: string;
  password: string;
}

interface SignupRequest extends LoginRequest {
  nickname: string;
}

interface AuthResponse {
  success: boolean;
  data: {
    accessToken: string;
    user: AuthUser;
  };
}

export async function login(payload: LoginRequest) {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
  return data.data;
}

export async function signup(payload: SignupRequest) {
  const { data } = await apiClient.post<AuthResponse>('/auth/signup', payload);
  return data.data;
}

export async function fetchMe() {
  const { data } = await apiClient.get<{ success: boolean; data: AuthUser }>('/auth/me');
  return data.data;
}

