// Vitest setup file
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import React from 'react'

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

// Global mock for Clerk components & hooks in tests
vi.mock('@clerk/clerk-react', () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
  SignedIn: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
  SignedOut: ({ children }: { children: React.ReactNode }) => null,
  SignIn: () => React.createElement('div', { 'data-testid': 'clerk-sign-in' }, 'Sign In'),
  SignUp: () => React.createElement('div', { 'data-testid': 'clerk-sign-up' }, 'Sign Up'),
  UserButton: () => React.createElement('div', { 'data-testid': 'clerk-user-button' }, 'User Button'),
  useAuth: () => ({
    isLoaded: true,
    isSignedIn: true,
    userId: 'user_test123',
    sessionId: 'sess_test123',
    getToken: vi.fn().mockResolvedValue('mock-clerk-token'),
  }),
  useUser: () => ({
    isLoaded: true,
    isSignedIn: true,
    user: {
      id: 'user_test123',
      fullName: 'Test Architect',
      primaryEmailAddress: { emailAddress: 'architect@example.com' },
    },
  }),
  useClerk: () => ({
    signOut: vi.fn(),
  }),
}))

afterEach(() => {
  cleanup()
})
