import Link from 'next/link'
import { AuthForm } from '@/components/auth/AuthForm'

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold text-stone-900">Create your account</h1>
      <p className="mt-1 text-sm text-stone-500">Verifying your phone number creates your Selorg account.</p>
      <div className="mt-6">
        <AuthForm intent="register" />
      </div>
      <p className="mt-6 text-center text-sm text-stone-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-green-700 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
