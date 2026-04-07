import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/types/auth';

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  hasHydrated: boolean;
  isFetchingProfile: boolean;
  setAuth: (payload: { accessToken: string; user: AuthUser }) => void;
  updateUser: (user: AuthUser) => void;
  setFetchingProfile: (value: boolean) => void;
  setHasHydrated: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      hasHydrated: false,
      isFetchingProfile: false,
      setAuth: ({ accessToken, user }) => set({ accessToken, user }),
      updateUser: (user) => set({ user }),
      setFetchingProfile: (value) => set({ isFetchingProfile: value }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
      logout: () => set({ accessToken: null, user: null, isFetchingProfile: false }),
    }),
    {
      name: 'cropcare-auth',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
