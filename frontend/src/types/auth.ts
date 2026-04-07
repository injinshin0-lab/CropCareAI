export type UserRole = 'ROLE_USER' | 'ROLE_ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  nickname: string;
  role: UserRole;
}

