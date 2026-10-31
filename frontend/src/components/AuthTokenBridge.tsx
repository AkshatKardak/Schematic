import { useEffect } from 'react'
import { useAuth, useUser } from '@clerk/clerk-react'
import { setTokenGetter } from '../lib/api'
import { useAuthStore } from '../stores/authStore'

export default function AuthTokenBridge() {
  const { getToken, isSignedIn } = useAuth()
  const { user } = useUser()

  useEffect(() => {
    setTokenGetter(async () => {
      try {
        return await getToken()
      } catch (err) {
        console.warn('Could not fetch Clerk session token:', err)
        return null
      }
    })
  }, [getToken])

  useEffect(() => {
    if (isSignedIn && user) {
      const email = user.primaryEmailAddress?.emailAddress || ''
      const name = user.fullName || user.username || email.split('@')[0] || 'Architect'
      useAuthStore.getState().setAuth('', {
        id: user.id,
        name,
        email,
      })
    } else if (!isSignedIn) {
      useAuthStore.getState().clearAuth()
    }
  }, [isSignedIn, user])

  return null
}
