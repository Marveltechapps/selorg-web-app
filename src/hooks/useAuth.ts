'use client'

import { useEffect, useState } from 'react'
import { getSession, onAuthChange } from '@/services/auth.service'
import type { AuthUser } from '@/types'

export function useAuth(): { token: string | null; user: AuthUser | null; isAuthed: boolean } {
  // Starts null on both server and first client render to avoid a hydration
  // mismatch, then syncs from localStorage once mounted.
  const [session, setSession] = useState<{ token: string | null; user: AuthUser | null }>({
    token: null,
    user: null,
  })

  useEffect(() => {
    setSession(getSession())
    return onAuthChange(() => setSession(getSession()))
  }, [])

  return { token: session.token, user: session.user, isAuthed: !!session.token }
}
