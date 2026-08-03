import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  accessToken: string | null;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
  setAuth: (token: string, user: { id: number; name: string; email: string }) => void;
  clearAuth: () => void;
}

export const useAuthStore = persist(create<AuthState>((set) => ({
    accessToken: null,
    user: null,
    setAuth: (token, user) => set({ accessToken: token, user }),
    clearAuth: () => set({ accessToken: null, user: null })
  })), {
    name: 'auth-store',
    getStorage: () => ({ getItem: () => null, setItem: () => {}, removeItem: () => {} })
});