import Link from 'next/link'
import { AuthForm } from '@/components/auth/AuthForm'

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold text-stone-900">Sign in</h1>
      <p className="mt-1 text-sm text-stone-500">Use your phone number to sign in to Selorg.</p>
      <div className="mt-6">
        <AuthForm intent="login" />
      </div>
      <p className="mt-6 text-center text-sm text-stone-500">
        New here?{' '}
        <Link href="/register" className="font-medium text-green-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
