'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { sendOtp, verifyOtp, resendOtp } from '@/services/auth.service'
import { ApiError } from '@/services/api'

export function AuthForm({ intent }: { intent: 'login' | 'register' }) {
  const router = useRouter()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      const result = await sendOtp(phoneNumber.trim())
      setSessionId(result.sessionId)
      setStep('otp')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send the OTP. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await verifyOtp(sessionId, otp.trim())
      router.push('/account')
      router.refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'That code did not work. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResend() {
    setError(null)
    try {
      await resendOtp(sessionId)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not resend the OTP.')
    }
  }

  if (step === 'otp') {
    return (
      <form onSubmit={handleVerifyOtp} className="space-y-4">
        <p className="text-sm text-stone-600">
          Enter the code sent to <span className="font-medium text-stone-900">{phoneNumber}</span>.
        </p>
        <div>
          <label htmlFor="otp" className="mb-1 block text-sm font-medium text-stone-700">
            OTP
          </label>
          <input
            id="otp"
            inputMode="numeric"
            autoFocus
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 tracking-widest focus:border-green-600 focus:outline-none"
            required
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-green-700 py-2.5 font-medium text-white transition hover:bg-green-800 disabled:opacity-60"
        >
          {isSubmitting ? 'Verifying…' : 'Verify & continue'}
        </button>
        <button type="button" onClick={handleResend} className="text-sm text-green-700 hover:underline">
          Resend code
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleSendOtp} className="space-y-4">
      <div>
        <label htmlFor="phoneNumber" className="mb-1 block text-sm font-medium text-stone-700">
          Phone number
        </label>
        <input
          id="phoneNumber"
          type="tel"
          autoFocus
          placeholder="+91 98765 43210"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-green-600 focus:outline-none"
          required
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-lg bg-green-700 py-2.5 font-medium text-white transition hover:bg-green-800 disabled:opacity-60"
      >
        {isSubmitting ? 'Sending…' : 'Send OTP'}
      </button>
      <p className="text-center text-xs text-stone-500">
        {intent === 'login'
          ? "New to Selorg? We'll create your account automatically."
          : 'Already have an account? Just sign in with the same number.'}
      </p>
    </form>
  )
}
