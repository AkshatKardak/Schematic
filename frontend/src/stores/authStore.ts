import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: number | string
  name: string
  email: string
}

interface AuthState {
  accessToken: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      setAuth: (token, user) => set({ accessToken: token, user }),
      clearAuth: () => set({ accessToken: null, user: null }),
    }),
    {
      name: 'auth-store',
      partialize: (s) => ({ user: s.user }),
    }
  )
)