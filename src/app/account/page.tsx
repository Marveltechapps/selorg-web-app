'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getProfile } from '@/services/user.service'
import { logout } from '@/services/auth.service'
import type { AuthUser } from '@/types'

export default function AccountPage() {
  const router = useRouter()
  const { isAuthed } = useAuth()
  const [profile, setProfile] = useState<AuthUser | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthed) return
    getProfile()
      .then(setProfile)
      .catch(() => setError('Could not load your profile.'))
  }, [isAuthed])

  async function handleLogout() {
    await logout()
    router.push('/')
    router.refresh()
  }

  if (!isAuthed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Sign in to view your account</h1>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white hover:bg-green-800">
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Your account</h1>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {profile && (
        <dl className="mt-6 space-y-4 rounded-lg border border-stone-200 p-4 text-sm">
          {profile.name && (
            <div>
              <dt className="text-stone-500">Name</dt>
              <dd className="font-medium text-stone-900">{profile.name}</dd>
            </div>
          )}
          {profile.phoneNumber && (
            <div>
              <dt className="text-stone-500">Phone</dt>
              <dd className="font-medium text-stone-900">{profile.phoneNumber}</dd>
            </div>
          )}
          {profile.email && (
            <div>
              <dt className="text-stone-500">Email</dt>
              <dd className="font-medium text-stone-900">{profile.email}</dd>
            </div>
          )}
        </dl>
      )}

      <div className="mt-6 space-y-2">
        <Link href="/orders" className="block rounded-lg border border-stone-200 px-4 py-3 text-sm font-medium text-stone-700 hover:border-green-600">
          Order history
        </Link>
        <button
          onClick={handleLogout}
          className="w-full rounded-lg border border-red-200 px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
