import { QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'

// ---------------------------------------------------------------------------
// Determine if an error is a 401 so we can trigger logout globally.
// Our apiFetch() already throws Error(detail) for non-2xx responses.
// For 401s it throws Error('Unauthorized') after the refresh cycle fails.
// ---------------------------------------------------------------------------

function isUnauthorized(error: unknown): boolean {
  if (error instanceof Error) {
    return error.message === 'Unauthorized'
  }
  return false
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Keep data fresh for 60 s before a background refetch on window focus
      staleTime: 60_000,

      // Retry once on any error except 401 (no point retrying an auth failure)
      retry: (failureCount, error) => {
        if (isUnauthorized(error)) return false
        return failureCount < 1
      },

      // Do not refetch while the tab is in the background
      refetchOnWindowFocus: false,
    },

    mutations: {
      onError: (error) => {
        // If a mutation ever hits a hard 401, wipe auth state.
        // The router's auth guard will redirect to /login.
        if (isUnauthorized(error)) {
          useAuthStore.getState().clearAuth()
        }
      },
    },
  },
})
