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
          email,
          otp: fullOtp,
        }),
      })

      const data = await res.json()

      if (data.success && data.token) {
        localStorage.setItem('token', data.token)
        localStorage.setItem('user', JSON.stringify(data.user || {}))
        document.cookie = `token=${data.token}; path=/; max-age=604800`
        window.dispatchEvent(new Event('auth-change'))
        setSuccess(true)

        if (data.isPendingApproval) {
          setIsPendingApproval(true)
        } else {
          const destination = data.redirectTo || (roleParam === 'admin' ? '/admin' : '/manager')
          setTimeout(() => {
            router.push(destination)
          }, 1200)
        }
      } else {
        setError(data.error || 'Invalid verification code. Please check your Gmail and try again.')
      }
    } catch {
      setError('Network error occurred. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  // Resend OTP
  const handleResend = async () => {
    if (!canResend || !email) return
    setResending(true)
    setError('')
    setResendMessage('')

    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (data.success) {
        setResendMessage('A fresh verification code has been sent to your Gmail.')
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
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col justify-between py-8 px-4 sm:px-6 relative overflow-hidden font-sans selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Dynamic Background Glow Elements */}
      <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-emerald-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-teal-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-slate-900/60 rounded-full blur-[180px] pointer-events-none" />

      {/* TOP HEADER */}
      <div className="max-w-lg w-full mx-auto text-center relative z-10 pt-2">
        <Link href="/" className="inline-block group cursor-pointer">
          <span className="font-serif text-3xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-md group-hover:text-emerald-400 transition-colors">
            LuxeStay
          </span>
        </Link>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.25em] mt-1">
          Identity & Security Verification
        </p>
      </div>

      {/* MAIN CARD CONTAINER */}
      <div className="max-w-lg w-full mx-auto my-6 relative z-10">
        <div className="bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 rounded-3xl p-6 sm:p-9 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.8)] space-y-6">
          
          {success ? (
            isPendingApproval ? (
              <div className="text-center py-4 space-y-5 animate-fade-in">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center text-white text-3xl shadow-lg shadow-amber-500/30 mx-auto">
                  ⏳
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-950/80 px-3.5 py-1 rounded-full border border-amber-800/60 inline-block">
                    Awaiting Super Admin Approval
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-2">
                    Email Verified!
                  </h2>
                </div>

                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-200 text-xs text-left space-y-2 leading-relaxed">
                  <p className="font-bold text-amber-300 flex items-center gap-1.5 text-sm">
                    <span className="material-symbols-outlined text-base">notifications_active</span>
                    <span>Admin Notification Sent</span>
                  </p>
                  <p className="text-slate-300">
                    Your manager email has been confirmed. A review notification was dispatched to Platform Administrator (<strong className="text-white">amirayub011@gmail.com</strong>).
                  </p>
                  <p className="text-slate-300">
                    Your hotel and dashboard will be activated when the administrator accepts the registration.
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2.5">
                  <Link
                    href="/auth/login"
                    className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center shadow-lg cursor-pointer"
                  >
                    Go to Login
                  </Link>
                  <Link
                    href="/"
                    className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center cursor-pointer"
                  >
                    Return to Home
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4 animate-fade-in">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-3xl flex items-center justify-center text-white text-4xl shadow-xl shadow-emerald-500/30 mx-auto animate-bounce">
                  ✓
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-white">Security Verified!</h2>
                <p className="text-slate-300 text-sm font-normal">
                  Welcome back. Launching your <strong>{roleLabel} Console</strong> now...
                </p>
                <div className="pt-4 flex justify-center">
                  <div className="w-8 h-8 border-4 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                </div>
              </div>
            )
          ) : (
            <>
              {/* Card Header */}
              <div className="text-center space-y-2.5">
                <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {roleLabel} Security Gate
                </div>
                
                <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  Enter Verification Code
                </h2>
                
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-sm mx-auto">
                  A 6-digit security verification code has been dispatched to:
                </p>
                <div className="pt-0.5">
                  <span className="inline-block font-mono text-xs sm:text-sm font-bold text-emerald-300 bg-slate-950/80 border border-emerald-500/30 px-3.5 py-1 rounded-xl shadow-inner">
                    {email || 'amirayub011@gmail.com'}
                  </span>
                </div>
              </div>

              {/* Error Message Alert */}
              {error && (
                <div className="p-3.5 bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-xl flex items-center gap-2.5 font-medium animate-shake">
                  <span className="material-symbols-outlined text-lg shrink-0 text-rose-400">error</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Resend Success Alert */}
              {resendMessage && (
                <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs rounded-xl flex items-center gap-2.5 font-medium animate-fade-in">
                  <span className="material-symbols-outlined text-lg shrink-0 text-emerald-400">mark_email_read</span>
                  <span>{resendMessage}</span>
                </div>
              )}

              {/* 6-DIGIT OTP INPUT FORM */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
                    6-Digit Security OTP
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
                        className={`w-11 h-14 sm:w-13 sm:h-16 text-center font-mono text-2xl sm:text-3xl font-black rounded-2xl outline-none transition-all duration-200 shadow-inner ${
                          digit
                            ? 'bg-slate-800 border-2 border-emerald-400 text-emerald-300 ring-4 ring-emerald-500/20'
                            : 'bg-slate-950 border-2 border-slate-700 text-white focus:border-emerald-400 focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/20'
                        }`}
                        autoFocus={idx === 0}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.join('').length !== 6}
                  className="w-full bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold py-4 px-6 rounded-2xl text-xs uppercase tracking-[0.15em] transition-all duration-200 shadow-lg shadow-emerald-600/30 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer hover:shadow-xl hover:scale-[1.01] active:scale-[0.99]"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Authenticating Identity...</span>
                    </>
                  ) : (
                    <>
                      <span>Verify & Continue</span>
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>

              {/* Resend Code Action */}
              <div className="text-center pt-2 border-t border-slate-800/80 space-y-2">
                <p className="text-xs text-slate-400">
                  Didn't receive the verification code?
                </p>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={!canResend || resending}
                  className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors disabled:text-slate-500 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {resending ? (
                    <>
                      <div className="w-3 h-3 border-2 border-emerald-400/40 border-t-emerald-400 rounded-full animate-spin" />
                      <span>Dispatching New Code...</span>
                    </>
                  ) : canResend ? (
                    <>
                      <span className="material-symbols-outlined text-sm">refresh</span>
                      <span>Resend Verification Code</span>
                    </>
                  ) : (
                    <span>Resend code in <strong className="text-emerald-400 font-mono">{countdown}s</strong></span>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className="max-w-lg w-full mx-auto text-center relative z-10 text-slate-500 text-xs pb-2">
        &copy; {new Date().getFullYear()} LuxeStay Hospitality Infrastructure. Secure 256-bit Encrypted Session.
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090d16] flex items-center justify-center text-white">
          <div className="w-10 h-10 border-4 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
        </div>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  )
}
