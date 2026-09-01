"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

type RoleChoice = 'guest' | 'receptionist'

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [activeRole, setActiveRole] = useState<RoleChoice>('guest')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hotels, setHotels] = useState<any[]>([])
  const [hotelsLoading, setHotelsLoading] = useState(true)
  const [hotelSearchQuery, setHotelSearchQuery] = useState('')

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    hotelId: '',
  })

  // 1. FETCH HOTELS (PRESERVE ACTIVE SESSION)
  useEffect(() => {
    fetchHotels()
  }, [])

  async function fetchHotels() {
    setHotelsLoading(true)
    try {
      // Fetch both approved and pending hotels so receptionists can assign themselves
      const res = await fetch('/api/hotels?all=true')
      const data = await res.json()
      if (Array.isArray(data) && data.length > 0) {
        setHotels(data)
        setForm((prev) => ({ ...prev, hotelId: String(data[0].id) }))
      } else {
        // Fallback to admin hotels endpoint if public API returns empty
        const fallbackRes = await fetch('/api/admin/hotels').catch(() => null)
        if (fallbackRes) {
          const fallbackData = await fallbackRes.json().catch(() => ({}))
          if (fallbackData.success && Array.isArray(fallbackData.data) && fallbackData.data.length > 0) {
            setHotels(fallbackData.data)
            setForm((prev) => ({ ...prev, hotelId: String(fallbackData.data[0].id) }))
          }
        }
      }
    } catch (e) {
      console.error('Error fetching hotels for receptionist signup:', e)
    } finally {
      setHotelsLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (activeRole === 'receptionist' && !form.hotelId) {
      setError('Please select a hotel property for receptionist application')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          role: activeRole,
          hotelId: activeRole === 'receptionist' ? Number(form.hotelId) : undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        setError(data.error || data.message || 'Registration failed. Please try again.')
        return
      }

      if (data.token) {
        localStorage.setItem('token', data.token)
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user))
        }
        document.cookie = `token=${data.token}; path=/; max-age=2592000; SameSite=Lax`
        window.dispatchEvent(new Event('auth-change'))

        const redirectParam = searchParams.get('redirect')
        router.push(redirectParam || '/dashboard')
      } else {
        router.push('/login')
      }
    } catch (err) {
      console.error('Signup error:', err)
      setError('Network connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0b2427] flex items-center justify-center p-3 sm:p-6 md:p-8 relative overflow-hidden font-sans">
      <div className="w-full max-w-[1180px] bg-white rounded-[28px] md:rounded-[36px] shadow-2xl overflow-hidden p-4 sm:p-6 md:p-8 z-10 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* FORM SECTION */}
          <div className="lg:col-span-7 flex flex-col justify-between px-2 sm:px-4 md:px-6 py-2">
            <div>
              {/* Brand Header */}
              <div className="flex items-center justify-between gap-4">
                <Link href="/" className="group">
                  <span className="font-serif text-2xl sm:text-3xl text-gray-900 tracking-tight block font-normal">
                    LuxeStay
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-emerald-700 font-sans tracking-[0.25em] uppercase block -mt-1 font-bold">
                    Luxury Hospitality Portal
                  </span>
                </Link>

                <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-full border border-gray-200">
                  <Link
                    href="/login"
                    className="px-5 py-2 rounded-full text-xs font-semibold text-gray-600 hover:text-gray-900 transition-all"
                  >
                    Log In
                  </Link>
                  <span className="px-5 py-2 rounded-full text-xs font-bold bg-slate-900 text-white shadow-sm">
                    Sign Up
                  </span>
                </div>
              </div>

              {/* STEP 1: ROLE SELECTION CARDS */}
              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Select Account Role:</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveRole('guest')}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      activeRole === 'guest'
                        ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-100 text-emerald-950 font-bold'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 font-medium'
                    }`}
                  >
                    <span className="text-sm block">🧳 Guest / Traveler</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5 font-normal">Reserve luxury suites & dining</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveRole('receptionist')}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      activeRole === 'receptionist'
                        ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-100 text-emerald-950 font-bold'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 font-medium'
                    }`}
                  >
                    <span className="text-sm block">🛎️ Receptionist Staff</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5 font-normal">Manage check-in & front desk</span>
                  </button>
                </div>
              </div>

              {/* FORM FIELDS */}
              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <span>⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* HOTEL SELECTION FOR RECEPTIONIST WITH INSTANT TEXT SEARCH */}
                {activeRole === 'receptionist' && (
                  <div className="space-y-2 p-4 bg-emerald-50/80 rounded-2xl border-2 border-emerald-300 shadow-sm">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-extrabold text-emerald-950 uppercase tracking-wider">
                        Search & Select Assigned Hotel Property *
                      </label>
                      {form.hotelId && (
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                          ✓ Property Selected
                        </span>
                      )}
                    </div>

                    <input
                      type="text"
                      placeholder="🔍 Type hotel name (e.g., 'asad', 'islamabad')..."
                      value={hotelSearchQuery}
                      onChange={(e) => setHotelSearchQuery(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-none shadow-xs"
                    />

                    {hotelsLoading ? (
                      <div className="p-3 bg-white/90 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                        <span>Loading registered hotel properties...</span>
                      </div>
                    ) : (
                      <select
                        value={form.hotelId}
                        onChange={(e) => setForm({ ...form, hotelId: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-emerald-400 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none shadow-xs"
                        required
                      >
                        {hotels
                          .filter((h) =>
                            !hotelSearchQuery.trim() ||
                            h.name.toLowerCase().includes(hotelSearchQuery.toLowerCase()) ||
                            (h.city && h.city.toLowerCase().includes(hotelSearchQuery.toLowerCase()))
                          )
                          .length === 0 ? (
                          <option value="">No hotel matching "{hotelSearchQuery}" found</option>
                        ) : (
                          hotels
                            .filter((h) =>
                              !hotelSearchQuery.trim() ||
                              h.name.toLowerCase().includes(hotelSearchQuery.toLowerCase()) ||
                              (h.city && h.city.toLowerCase().includes(hotelSearchQuery.toLowerCase()))
                            )
                            .map((h) => (
                              <option key={h.id} value={h.id}>
                                🏨 {h.name} ({h.city || 'Islamabad'}) — [Assign Request to Manager]
                              </option>
                            ))
                        )}
                      </select>
                    )}

                    <p className="text-[11px] text-emerald-900 font-semibold leading-relaxed">
                      Note: Your Receptionist account request will be routed directly to the Hotel Manager of the selected property for approval. Account status will remain <strong>PENDING</strong> until approved by the Manager.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="name@example.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="+92 300 1234567"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer mt-2"
                >
                  {loading ? 'Creating Account...' : `Register as ${activeRole === 'guest' ? 'Guest' : 'Receptionist'}`}
                </button>
              </form>

              {/* HOTEL OWNER / MANAGER CALLOUT */}
              <div className="mt-5 p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold text-amber-950 block">Are you a Hotel Owner or Property Manager?</span>
                  <span className="text-amber-800 text-[11px]">Register your hotel property & manager account together.</span>
                </div>
                <Link
                  href="/register-hotel"
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-[11px] uppercase tracking-wider shrink-0 transition-colors"
                >
                  Register Hotel ➔
                </Link>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100 text-center text-xs text-gray-500">
              <span>Already have an account? </span>
              <Link href="/login" className="font-bold text-emerald-700 hover:underline">
                Sign In
              </Link>
            </div>
          </div>

          {/* RIGHT BANNER */}
          <div className="lg:col-span-5 hidden lg:flex flex-col justify-between bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden">
            <div className="space-y-4 z-10">
              <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                Luxury Hospitality Platform
              </span>
              <h3 className="text-3xl font-serif leading-tight">
                Handcrafted Stays & Seamless Property Governance
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Join LuxeStay to manage verified room inventories, guest check-ins, food dining curation, and 2D building analytics.
              </p>
            </div>

            <div className="z-10 pt-8 border-t border-slate-800 text-[11px] text-slate-400">
              <p>✓ Instant Verification & Role-Based Access</p>
              <p>✓ 2D Building Interactive Schematics</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b2427] flex items-center justify-center text-white">Loading signup...</div>}>
      <SignupForm />
    </Suspense>
  )
}