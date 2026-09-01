"use client"

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function VerifyEmailForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailParam = searchParams.get('email') || ''
  const roleParam = searchParams.get('role') || 'admin'

  const [email, setEmail] = useState(emailParam)
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isPendingApproval, setIsPendingApproval] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [countdown, setCountdown] = useState(60)
  const [canResend, setCanResend] = useState(false)

  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (emailParam) setEmail(emailParam)
  }, [emailParam])

  // Countdown timer for resending
  useEffect(() => {
    if (countdown > 0 && !canResend) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
      return () => clearTimeout(timer)
    } else if (countdown === 0) {
      setCanResend(true)
    }
  }, [countdown, canResend])

  // Handle single digit input
  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return

    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    setError('')

    // Move to next input if digit entered
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  // Handle backspace & arrow keys
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  // Handle paste
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').trim()
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('')
      setOtp(digits)
      inputRefs.current[5]?.focus()
    }
  }

  // Verify OTP
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const fullOtp = otp.join('')

    if (fullOtp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.')
      return
    }

    if (!email) {
      setError('Email address is missing. Please provide your email.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otp: fullOtp,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setSuccess(true)
        if (data.token) {
          localStorage.setItem('token', data.token)
        }

        if (data.isPendingApproval) {
          setIsPendingApproval(true)
        } else {
          setTimeout(() => {
            if (data.role === 'admin') {
              router.push('/admin')
            } else if (data.role === 'hotel_manager') {
              router.push('/manager')
            } else if (data.role === 'receptionist') {
              router.push('/receptionist')
            } else {
              router.push('/dashboard')
            }
          }, 1500)
        }
      } else {
        setError(data.error || 'Invalid verification code. Please check and try again.')
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Resend OTP
  const handleResend = async () => {
    if (!canResend || resending) return
    setResending(true)
    setError('')
    setResendMessage('')

    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role: roleParam }),
      })

      const data = await res.json()

      if (data.success) {
        setResendMessage('A new 6-digit verification code has been sent to your email.')
        setCanResend(false)
        setCountdown(60)
      } else {
        setError(data.error || 'Failed to resend verification code.')
      }
    } catch {
      setError('Failed to resend code. Please check your connection.')
    } finally {
      setResending(false)
    }
  }

  // Auto-submit when all 6 digits are filled
  useEffect(() => {
    if (otp.every((d) => d !== '') && !loading && !success) {
      handleSubmit()
    }
  }, [otp])

  const roleLabel = roleParam === 'admin' ? 'Administrator' : 'Hotel Manager'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between py-10 px-4 sm:px-6 font-sans">
      {/* TOP HEADER */}
      <div className="max-w-md w-full mx-auto text-center pt-2">
        <Link href="/" className="inline-block cursor-pointer">
          <span className="font-serif text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            LuxeStay
          </span>
        </Link>
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">
          Security Verification
        </p>
      </div>

      {/* MAIN CARD CONTAINER */}
      <div className="max-w-md w-full mx-auto my-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          {success ? (
            isPendingApproval ? (
              <div className="text-center py-4 space-y-5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-800 bg-amber-50 px-3.5 py-1 rounded-full border border-amber-200 inline-block">
                    Awaiting Admin Approval
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
                    Email Confirmed
                  </h2>
                </div>

                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-slate-700 text-xs text-left space-y-2 leading-relaxed">
                  <p className="font-bold text-amber-950 text-sm">
                    Admin Review Pending
                  </p>
                  <p>
                    Your email address has been confirmed. Registration details have been submitted for Administrator review.
                  </p>
                  <p>
                    Your account will be activated as soon as the Administrator approves the request.
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2.5">
                  <Link
                    href="/auth/login"
                    className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center shadow-md cursor-pointer"
                  >
                    Go to Login
                  </Link>
                  <Link
                    href="/"
                    className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center cursor-pointer"
                  >
                    Return to Home
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <h2 className="font-serif text-3xl font-extrabold text-slate-900">Verification Complete</h2>
                <p className="text-slate-600 text-sm">
                  Redirecting to your <strong>{roleLabel} Console</strong>...
                </p>
                <div className="pt-4 flex justify-center">
                  <div className="w-8 h-8 border-4 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin" />
                </div>
              </div>
            )
          ) : (
            <>
              {/* Card Header */}
              <div className="text-center space-y-2">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
                  {roleLabel} Verification
                </span>
                
                <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Enter Verification Code
                </h2>
                
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-sm mx-auto">
                  Please enter the 6-digit code sent to your email:
                </p>
                <div className="pt-1">
                  <span className="inline-block font-mono text-xs sm:text-sm font-bold text-slate-900 bg-slate-100 border border-slate-200 px-3.5 py-1 rounded-xl">
                    {email || 'manager@yourhotel.com'}
                  </span>
                </div>
              </div>

              {/* Error Message Alert */}
              {error && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
                  {error}
                </div>
              )}

              {/* Resend Success Alert */}
              {resendMessage && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
                  {resendMessage}
                </div>
              )}

              {/* 6-DIGIT OTP INPUT FORM */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3 text-center">
                    6-Digit Security Code
                  </label>
                  
                  <div className="flex justify-center items-center gap-2 sm:gap-3">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        onPaste={idx === 0 ? handlePaste : undefined}
                        className={`w-11 h-14 sm:w-12 sm:h-14 text-center font-mono text-xl sm:text-2xl font-bold rounded-xl outline-none transition-all ${
                          digit
                            ? 'bg-white border-2 border-emerald-600 text-emerald-950 font-black shadow-xs'
                            : 'bg-slate-50 border border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-500/20'
                        }`}
                        autoFocus={idx === 0}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.join('').length !== 6}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 px-6 rounded-xl text-xs uppercase tracking-wider transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>Verify Code</span>
                  )}
                </button>
              </form>

              {/* Resend Code Action */}
              <div className="text-center pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs text-slate-500">
                  Didn't receive the verification code?
                </p>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={!canResend || resending}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 transition-colors disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                >
                  {resending ? (
                    <span>Resending Code...</span>
                  ) : canResend ? (
                    <span>Resend Code</span>
                  ) : (
                    <span>Resend code in <strong className="font-mono">{countdown}s</strong></span>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className="max-w-md w-full mx-auto text-center text-slate-400 text-xs pb-2">
        &copy; {new Date().getFullYear()} LuxeStay Hospitality System.
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-700">
          <div className="w-8 h-8 border-4 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin" />
        </div>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  )
}
