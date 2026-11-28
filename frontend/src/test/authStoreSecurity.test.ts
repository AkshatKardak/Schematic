import { describe, it, expect, beforeEach } from 'vitest'
import { useAuthStore } from '../stores/authStore'

describe('authStore security & partialize', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.getState().clearAuth()
  })

  it('persists user object but never accessToken to localStorage', () => {
    useAuthStore.getState().setAuth('sensitive-jwt-token-xyz', {
      id: 42,
      name: 'Alice Security',
      email: 'alice@example.com',
    })

    const raw = localStorage.getItem('auth-store')
    expect(raw).toBeTruthy()
    const stored = JSON.parse(raw!)

    // User is stored in state
    expect(stored.state.user).toEqual({
      id: 42,
      name: 'Alice Security',
      email: 'alice@example.com',
    })

    // Access token must NOT be in persisted state
    expect(stored.state.accessToken).toBeUndefined()
    expect(raw).not.toContain('sensitive-jwt-token-xyz')
  })
})
