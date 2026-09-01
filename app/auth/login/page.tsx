"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loggedOutNotice, setLoggedOutNotice] = useState(false)

  // 1. PRESERVE SESSION ON MOUNT
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isLogoutRequested = window.location.search.includes('logout=true')
      if (isLogoutRequested) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        document.cookie = 'token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT'
        window.dispatchEvent(new Event('auth-change'))
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
        setLoggedOutNotice(true)
        setTimeout(() => setLoggedOutNotice(false), 4000)
      } else {
        const token = localStorage.getItem('token')
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            if (payload.role === 'hotel_manager') router.push('/manager')
            else if (payload.role === 'admin') router.push('/admin')
            else if (payload.role === 'receptionist') router.push('/receptionist')
            else router.push('/dashboard')
          } catch {}
        }
      }
    }
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()

      if (data.requiresVerification) {
        router.push(`/auth/verify-email?email=${encodeURIComponent(email)}&role=${data.role || 'guest'}`)
        return
      }

      if (data.success && data.token) {
        localStorage.setItem('token', data.token)
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user))
        }
        document.cookie = `token=${data.token}; path=/; max-age=2592000; SameSite=Lax`
        window.dispatchEvent(new Event('auth-change'))

        const userRole = data.user?.role || data.role
        let target = redirect || data.redirectUrl || data.redirectTo
        if (!target) {
          if (userRole === 'admin') target = '/admin'
          else if (userRole === 'hotel_manager') target = '/manager'
          else if (userRole === 'receptionist') target = '/staff/check-in'
          else target = '/dashboard'
        }
        router.push(target)
      } else {
        setError(data.error || data.message || 'Login failed. Please check your credentials.')
      }
    } catch {
      setError('Network error, please try again')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-100 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <Link href="/" className="text-3xl font-bold text-gray-900 tracking-tight font-serif">
            LuxeStay
          </Link>
          <h2 className="mt-3 text-2xl font-bold text-gray-900">Sign in to your account</h2>
          <p className="mt-1 text-xs text-gray-500">
            Enter your credentials to automatically access your account portal
          </p>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md space-y-4">
        {loggedOutNotice && (
          <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
            <span>🔒 Logged out securely. Please sign in to continue.</span>
          </div>
        )}

        {/* MAIN LOGIN CARD */}
        <div className="bg-white py-8 px-6 shadow-sm rounded-3xl border border-gray-200 sm:px-8">
          {error && (
            <div className="mb-4 bg-rose-50 text-rose-700 px-4 py-3 rounded-xl text-xs font-medium border border-rose-200 flex items-center gap-2">
              <span>⚠</span>
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none font-medium"
                placeholder="name@example.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-10 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none font-medium"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 text-xs font-bold p-1 cursor-pointer select-none"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? '👁️' : '🙈'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-md cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In To Account'}
            </button>

            {/* 1-CLICK QUICK DEMO LOGINS */}
            <div className="pt-3 border-t border-gray-100 space-y-2">
              <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">
                Quick 1-Click Demo Logins
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('demo.manager@luxestay.com')
                    setPassword('Password123!')
                  }}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 border border-slate-200 text-[11px] font-bold transition-all text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <span>👔</span>
                  <span className="truncate">Hotel Manager</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@luxestay.com')
                    setPassword('Password123!')
                  }}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 text-[11px] font-bold transition-all text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <span>👑</span>
                  <span className="truncate">System Admin</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmail('demo.receptionist@luxestay.com')
                    setPassword('Password123!')
                  }}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 text-[11px] font-bold transition-all text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <span>🛎️</span>
                  <span className="truncate">Receptionist</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmail('demo.guest@luxestay.com')
                    setPassword('Password123!')
                  }}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 text-[11px] font-bold transition-all text-left flex items-center gap-1.5 cursor-pointer"
                >
                  <span>👤</span>
                  <span className="truncate">Demo Guest</span>
                </button>
              </div>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
            <span>Don't have an account yet? </span>
            <Link href="/signup" className="font-bold text-emerald-700 hover:underline">
              Create an Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-500">Loading sign in...</div>}>
      <LoginFormContent />
    </Suspense>
  )
}