"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

type RoleType = 'guest' | 'hotel_manager' | 'admin'

const ROLES = [
  { id: 'guest' as RoleType, label: 'Guest', desc: 'Create your guest profile to book luxury stays' },
  { id: 'hotel_manager' as RoleType, label: 'Hotel Manager', desc: 'Register as hotel manager to manage properties' },
  { id: 'admin' as RoleType, label: 'Admin', desc: 'Platform administrative access' },
]

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roleParam = searchParams.get('role') as RoleType | null

  const [activeRole, setActiveRole] = useState<RoleType>(
    roleParam && ['guest', 'hotel_manager', 'admin'].includes(roleParam) ? roleParam : 'guest'
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    adminSecurityKey: '',
  })

  // 1. AUTO LOGOUT ON MOUNT
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      document.cookie = 'token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      window.dispatchEvent(new Event('auth-change'))
      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (roleParam && ['guest', 'hotel_manager', 'admin'].includes(roleParam)) {
      setActiveRole(roleParam)
    }
  }, [roleParam])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (activeRole === 'admin' && !form.adminSecurityKey.trim()) {
      setError('Admin Security Key is required for administrator accounts.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone || undefined,
          password: form.password,
          role: activeRole,
          adminSecurityKey: activeRole === 'admin' ? form.adminSecurityKey : undefined,
        }),
      })
      const data = await res.json()

      if (data.requiresVerification) {
        router.push(`/auth/verify-email?email=${encodeURIComponent(data.email || form.email)}&role=${data.role || activeRole}`)
        return
      }

      if (data.success) {
        if (data.token) {
          localStorage.setItem('token', data.token)
          document.cookie = `token=${data.token}; path=/; max-age=604800`
          window.dispatchEvent(new Event('auth-change'))
          router.push(data.redirectTo || '/dashboard')
        } else {
          router.push(`/auth/login?role=${activeRole}&registered=true`)
        }
      } else {
        setError(data.error || 'Signup failed')
      }
    } catch {
      setError('Network error, please try again')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm p-8 border border-gray-200 space-y-6">
        <div className="text-center">
          <Link href="/" className="font-serif text-3xl font-bold text-gray-900 block">LuxeStay</Link>
          <h2 className="mt-3 text-2xl font-bold text-gray-900">Create Account</h2>
          <p className="mt-1 text-xs text-gray-500">
            {ROLES.find((r) => r.id === activeRole)?.desc}
          </p>
        </div>

        {/* ROLE TABS */}
        <div className="bg-slate-100 p-1.5 rounded-2xl border border-slate-200 grid grid-cols-3 gap-1">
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
                className={`py-2 px-1 rounded-xl text-xs font-bold transition-all ${
                  isSelected ? 'bg-slate-900 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {role.label}
              </button>
            )
          })}
        </div>

        {activeRole === 'hotel_manager' && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs flex items-center justify-between">
            <span className="text-emerald-900 font-medium">Have a hotel to register?</span>
            <Link href="/auth/register-hotel" className="font-bold text-emerald-800 underline">
              Full Hotel Wizard ➔
            </Link>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 text-rose-700 px-4 py-3 rounded-xl text-xs font-medium border border-rose-200">
            {error}
          </div>
        )}

        <form className="space-y-3" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">First Name *</label>
              <input
                type="text"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Last Name *</label>
              <input
                type="text"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          {activeRole === 'admin' && (
            <div>
              <label className="block text-xs font-bold text-amber-900 mb-1">Admin Security Key *</label>
              <input
                type="password"
                value={form.adminSecurityKey}
                onChange={(e) => setForm({ ...form, adminSecurityKey: e.target.value })}
                placeholder="Enter admin security key"
                className="w-full px-3.5 py-2.5 bg-amber-50 border border-amber-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Password *</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Confirm *</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md disabled:opacity-50 mt-2"
          >
            {loading ? 'Creating account...' : `Register as ${ROLES.find((r) => r.id === activeRole)?.label}`}
          </button>
        </form>

        <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span>Already have an account?</span>
          <Link href={`/auth/login?role=${activeRole}`} className="font-bold text-emerald-700 hover:text-emerald-900">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-900 flex items-center justify-center text-emerald-200">Loading registration...</div>}>
      <RegisterForm />
    </Suspense>
  )
}