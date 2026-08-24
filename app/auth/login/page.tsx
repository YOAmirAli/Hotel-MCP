"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

type RoleType = 'guest' | 'hotel_manager' | 'admin'

const ROLES = [
  {
    id: 'guest' as RoleType,
    label: 'Guest',
    icon: 'person',
    badge: 'Guest Portal',
    desc: 'Access your reservations & explore luxury stays',
    demoEmail: 'guest@example.com',
    demoPass: 'Password123!',
  },
  {
    id: 'hotel_manager' as RoleType,
    label: 'Hotel Manager',
    icon: 'apartment',
    badge: 'Property Manager',
    desc: 'Manage hotel suites, floors, dining & live bookings',
    demoEmail: 'manager@grandislamabad.com',
    demoPass: 'manager123',
  },
  {
    id: 'admin' as RoleType,
    label: 'Admin',
    icon: 'shield_person',
    badge: 'Platform Governance',
    desc: 'Platform governance, approvals & oversight',
    demoEmail: 'amirayub011@gmail.com',
    demoPass: '1234567',
  },
]

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect')
  const roleParam = searchParams.get('role') as RoleType | null

  const [activeRole, setActiveRole] = useState<RoleType>(
    roleParam && ['guest', 'hotel_manager', 'admin'].includes(roleParam) ? roleParam : 'guest'
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loggedOutNotice, setLoggedOutNotice] = useState(false)

  // 1. AUTO LOGOUT ON MOUNT
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hadToken = Boolean(localStorage.getItem('token') || localStorage.getItem('user'))
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      document.cookie = 'token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      window.dispatchEvent(new Event('auth-change'))
      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})

      if (hadToken) {
        setLoggedOutNotice(true)
        setTimeout(() => setLoggedOutNotice(false), 4000)
      }
    }
  }, [])

  useEffect(() => {
    if (roleParam && ['guest', 'hotel_manager', 'admin'].includes(roleParam)) {
      setActiveRole(roleParam)
    }
  }, [roleParam])

  const currentRole = ROLES.find((r) => r.id === activeRole) || ROLES[0]

  const handleQuickFill = () => {
    setEmail(currentRole.demoEmail)
    setPassword(currentRole.demoPass)
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, role: activeRole }),
      })
      const data = await res.json()

      if (data.requiresVerification) {
        router.push(`/auth/verify-email?email=${encodeURIComponent(email)}&role=${data.role || activeRole}`)
        return
      }

      if (data.success && data.token) {
        localStorage.setItem('token', data.token)
        document.cookie = `token=${data.token}; path=/; max-age=604800`
        window.dispatchEvent(new Event('auth-change'))

        const target = redirect || data.redirectTo || (activeRole === 'admin' ? '/admin' : activeRole === 'hotel_manager' ? '/manager' : '/dashboard')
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
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <Link href="/" className="text-3xl font-bold text-gray-900 tracking-tight font-serif">
            LuxeStay
          </Link>
          <h2 className="mt-3 text-2xl font-bold text-gray-900">Sign in to your account</h2>
          <p className="mt-1 text-xs text-gray-500">
            {currentRole.desc}
          </p>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md space-y-4">
        {loggedOutNotice && (
          <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
            <span>🔒 Logged out securely. Please choose your role to sign in.</span>
          </div>
        )}

        {/* ROLE SELECTOR TABS */}
        <div className="bg-white p-1.5 rounded-2xl border border-gray-200 shadow-sm grid grid-cols-3 gap-1">
          {ROLES.map((role) => {
            const isSelected = activeRole === role.id
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => {
                  setActiveRole(role.id)
                  setError('')
                }}
                className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <span>{role.label}</span>
              </button>
            )
          })}
        </div>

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
                {activeRole === 'admin' ? 'Administrator Email' : activeRole === 'hotel_manager' ? 'Manager Email' : 'Guest Email'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                placeholder={currentRole.demoEmail}
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleQuickFill}
                  className="text-[10px] text-emerald-700 hover:text-emerald-900 font-bold underline"
                >
                  Fill Demo Password
                </button>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md disabled:opacity-50 mt-2"
            >
              {loading ? 'Authenticating...' : `Sign in as ${currentRole.label}`}
            </button>
          </form>

          {/* SIGNUP LINKS */}
          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>New user?</span>
            <Link
              href={activeRole === 'hotel_manager' ? '/auth/register-hotel' : `/signup?role=${activeRole}`}
              className="font-bold text-emerald-700 hover:text-emerald-900"
            >
              {activeRole === 'hotel_manager' ? 'Register New Hotel' : `Create ${currentRole.label} Account`}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100 flex items-center justify-center">Loading...</div>}>
      <LoginFormContent />
    </Suspense>
  )
}