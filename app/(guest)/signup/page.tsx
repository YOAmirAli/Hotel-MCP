"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

type RoleType = 'guest' | 'hotel_manager' | 'receptionist'

interface RoleConfig {
  id: RoleType
  label: string
  shortLabel: string
  icon: string
  badge: string
  description: string
}

interface HotelOption {
  id: number
  name: string
  city?: string
}

const ROLES: RoleConfig[] = [
  {
    id: 'guest',
    label: 'Guest / Traveler',
    shortLabel: 'Guest',
    icon: 'person',
    badge: 'Guest Sanctuary',
    description: 'Create your guest profile to book luxury suites, earn perks, and manage stays.',
  },
  {
    id: 'hotel_manager',
    label: 'Hotel Manager',
    shortLabel: 'Manager',
    icon: 'apartment',
    badge: 'Property Portal',
    description: 'Onboard your luxury hotel, configure room categories, and accept bookings.',
  },
  {
    id: 'receptionist',
    label: 'Front Desk Receptionist',
    shortLabel: 'Receptionist',
    icon: 'desk',
    badge: 'Front Desk Control',
    description: 'Apply for receptionist staff position at a registered hotel (Max 3 per hotel). Requires Manager approval.',
  },
]

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roleParam = searchParams.get('role') as RoleType | null

  const [activeRole, setActiveRole] = useState<RoleType>(
    roleParam && ['guest', 'hotel_manager', 'receptionist'].includes(roleParam) ? roleParam : 'guest'
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [currentSlide, setCurrentSlide] = useState(0)

  // Hotels list for Receptionist selection
  const [hotels, setHotels] = useState<HotelOption[]>([])
  const [loadingHotels, setLoadingHotels] = useState(false)

  // Receptionist approval notification state
  const [receptionistSuccess, setReceptionistSuccess] = useState(false)
  const [receptionistMsg, setReceptionistMsg] = useState('')

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    adminSecurityKey: '',
    hotelId: '',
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

  // Sync role param
  useEffect(() => {
    if (roleParam && ['guest', 'hotel_manager', 'receptionist', 'admin'].includes(roleParam)) {
      setActiveRole(roleParam)
    }
  }, [roleParam])

  // Load active hotels list for Receptionist signup dropdown
  useEffect(() => {
    async function loadHotels() {
      setLoadingHotels(true)
      try {
        const res = await fetch('/api/hotels')
        const data = await res.json()
        if (data.hotels && data.hotels.length > 0) {
          setHotels(data.hotels)
          setForm((prev) => ({ ...prev, hotelId: prev.hotelId || String(data.hotels[0].id) }))
        }
      } catch (err) {
        console.error('Error loading hotels for receptionist signup:', err)
      } finally {
        setLoadingHotels(false)
      }
    }
    loadHotels()
  }, [])

  const currentRoleConfig = ROLES.find((r) => r.id === activeRole) || ROLES[0]

  const slides = [
    {
      image: '/images/beach_seaplane.jpg',
      badgeTitle: 'Join the LuxeStay Sanctuary',
      badgeDesc: 'Curated luxury accommodations, instant reservation confirmations, and 24/7 concierge.',
      headline: 'Begin Your Journey Across Pakistan',
    },
    {
      image: '/images/luxury_resort.jpg',
      badgeTitle: 'Expand Your Hotel Reach',
      badgeDesc: 'Showcase your property to premium travelers with real-time floor and dining management.',
      headline: 'World-Class Hospitality Standards',
    },
  ]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setReceptionistSuccess(false)

    // Validation
    if (!form.firstName.trim()) {
      setError('First name is required')
      setLoading(false)
      return
    }
    if (!form.lastName.trim()) {
      setError('Last name is required')
      setLoading(false)
      return
    }
    if (!form.email.trim()) {
      setError('Email address is required')
      setLoading(false)
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    // 🛎️ RECEPTIONIST SIGNUP FLOW
    if (activeRole === 'receptionist') {
      if (!form.hotelId) {
        setError('Please select your registered hotel property.')
        setLoading(false)
        return
      }

      try {
        const res = await fetch('/api/auth/register-receptionist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim() || undefined,
            password: form.password,
            hotelId: Number(form.hotelId),
          }),
        })

        const data = await res.json()

        if (data.success) {
          setReceptionistSuccess(true)
          setReceptionistMsg(data.message)
        } else {
          setError(data.error || 'Failed to submit receptionist application.')
        }
      } catch (err) {
        console.error('Receptionist signup error:', err)
        setError('Network error. Please try again.')
      } finally {
        setLoading(false)
      }
      return
    }

    // GUEST / MANAGER / ADMIN SIGNUP FLOW
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim() || undefined,
          password: form.password,
          role: activeRole,
        }),
      })

      const data = await res.json()

      // If Manager or Admin, route to Email OTP Verification
      if (data.requiresVerification) {
        router.push(
          `/auth/verify-email?email=${encodeURIComponent(data.email || form.email)}&role=${data.role || activeRole}`
        )
        return
      }

      // If Guest: Instant login
      if (data.success && data.token) {
        localStorage.setItem('token', data.token)
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user))
        }
        document.cookie = `token=${data.token}; path=/; max-age=604800`
        window.dispatchEvent(new Event('auth-change'))
        const redirectParam = searchParams.get('redirect')
        router.push(redirectParam || data.redirectTo || '/dashboard')
      } else {
        setError(data.error || 'Registration failed. Please verify your details.')
      }
    } catch (err) {
      console.error('Signup error:', err)
      setError('Network connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length)
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)

  return (
    <div className="min-h-screen w-full bg-[#0b2427] flex items-center justify-center p-3 sm:p-6 md:p-8 relative overflow-hidden font-sans">
      {/* Background ambient wavy shapes */}
      <div className="absolute inset-0 pointer-events-none opacity-25">
        <svg className="w-full h-full" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="none">
          <path d="M-100 400C300 200 600 700 1100 300C1600 -100 1800 500 2000 300" stroke="#10b981" strokeWidth="2" />
          <path d="M-100 600C400 300 700 800 1200 400C1700 0 1900 600 2100 400" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M-100 200C200 500 500 100 1000 500C1500 900 1700 200 1900 600" stroke="#059669" strokeWidth="1" />
        </svg>
      </div>

      {/* Main Container Card */}
      <div className="w-full max-w-[1180px] bg-white rounded-[28px] md:rounded-[36px] shadow-2xl overflow-hidden p-4 sm:p-6 md:p-8 z-10 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* LEFT FORM SECTION */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between px-2 sm:px-4 md:px-6 py-2">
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

                {/* Top Switcher */}
                <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-full border border-gray-200">
                  <Link
                    href={`/login?role=${activeRole}`}
                    className="px-5 py-2 rounded-full text-xs font-semibold text-gray-600 hover:text-gray-900 transition-all"
                  >
                    Log In
                  </Link>
                  <span className="px-5 py-2 rounded-full text-xs font-bold bg-slate-900 text-white shadow-sm">
                    Sign Up
                  </span>
                </div>
              </div>

              {/* Title & Role Header */}
              <div className="mt-5 sm:mt-6">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                    Create Account
                  </h1>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full">
                    {currentRoleConfig.badge}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 font-medium leading-relaxed">
                  {currentRoleConfig.description}
                </p>
              </div>

              {/* ROLE SELECTION TABS */}
              <div className="mt-4 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-1">
                {ROLES.map((role) => {
                  const isSelected = activeRole === role.id
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => {
                        setActiveRole(role.id)
                        setError('')
                        setReceptionistSuccess(false)
                      }}
                      className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80 scale-[1.02]'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'
                      }`}
                    >
                      <span className={`material-symbols-outlined text-[18px] ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {role.icon}
                      </span>
                      <span className="truncate text-[11px]">{role.shortLabel}</span>
                    </button>
                  )
                })}
              </div>

              {/* Hotel Manager Callout */}
              {activeRole === 'hotel_manager' && (
                <div className="mt-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-emerald-900 block">Adding a New Hotel Property?</span>
                    <span className="text-emerald-700">Use our guided wizard with room suites & dining setup.</span>
                  </div>
                  <Link
                    href="/auth/register-hotel"
                    className="shrink-0 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-[11px] shadow-sm transition-all"
                  >
                    Full Hotel Wizard ➔
                  </Link>
                </div>
              )}

              {/* RECEPTIONIST SUCCESS SCREEN */}
              {receptionistSuccess ? (
                <div className="mt-4 p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-4 animate-fade-in">
                  <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center text-2xl mx-auto shadow-md">
                    📋
                  </div>
                  <h3 className="font-bold text-lg text-slate-900">Application Submitted!</h3>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                    {receptionistMsg}
                  </p>
                  <div className="pt-2 flex flex-col gap-2">
                    <Link
                      href="/login?role=receptionist"
                      className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center shadow-md cursor-pointer"
                    >
                      Go to Receptionist Login →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setReceptionistSuccess(false)}
                      className="text-xs text-slate-500 hover:text-slate-800 font-bold"
                    >
                      Apply for another account
                    </button>
                  </div>
                </div>
              ) : (
                /* MAIN FORM */
                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  {error && (
                    <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200 flex items-center gap-2 font-medium">
                      <span className="material-symbols-outlined text-[18px] text-rose-600 shrink-0">error</span>
                      <span>{error}</span>
                    </div>
                  )}

                  {/* SELECT REGISTERED HOTEL PROPERTY (Shown when Receptionist role is selected) */}
                  {activeRole === 'receptionist' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        Select Registered Hotel Property *
                      </label>
                      {loadingHotels ? (
                        <div className="px-3.5 py-2.5 bg-slate-50 border border-gray-300 rounded-xl text-xs text-gray-500 font-medium">
                          Loading registered hotels...
                        </div>
                      ) : hotels.length === 0 ? (
                        <div className="px-3.5 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                          No registered hotels available. Please ask your manager to register the hotel property first.
                        </div>
                      ) : (
                        <select
                          value={form.hotelId}
                          onChange={(e) => setForm({ ...form, hotelId: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-semibold cursor-pointer transition-all"
                        >
                          {hotels.map((h) => (
                            <option key={h.id} value={h.id}>
                              🏢 {h.name} {h.city ? `(${h.city})` : ''}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {/* First & Last Name */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        First Name *
                      </label>
                      <input
                        type="text"
                        value={form.firstName}
                        onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                        required
                        placeholder="e.g. Tariq"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        value={form.lastName}
                        onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                        required
                        placeholder="e.g. Khan"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                      />
                    </div>
                  </div>

                  {/* Email & Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                        placeholder="name@example.com"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+92 300 1234567"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                      />
                    </div>
                  </div>

                  {/* Password & Confirm */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        Password *
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        required
                        placeholder="Min. 6 chars"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                        Confirm *
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={form.confirmPassword}
                        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                        required
                        placeholder="Repeat password"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                      />
                    </div>
                  </div>

                  {/* Show password toggle */}
                  <div className="flex items-center justify-between text-xs text-gray-500 pt-0.5">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPassword}
                        onChange={(e) => setShowPassword(e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                      />
                      <span>Show passwords</span>
                    </label>
                    {activeRole === 'receptionist' ? (
                      <span className="text-[11px] text-amber-700 font-medium flex items-center gap-1">
                        <span>🔔 Requires Hotel Manager approval</span>
                      </span>
                    ) : activeRole === 'hotel_manager' ? (
                      <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                        <span>🛡️ Email OTP verification required</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || (activeRole === 'receptionist' && hotels.length === 0)}
                    className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-3"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        <span>Submitting Request...</span>
                      </>
                    ) : (
                      <>
                        <span>Create {currentRoleConfig.shortLabel} Account</span>
                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Bottom Login Link */}
              <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Already have an account?</span>
                <Link
                  href={`/login?role=${activeRole}`}
                  className="font-bold text-emerald-700 hover:text-emerald-900 transition-colors"
                >
                  Sign In as {currentRoleConfig.shortLabel}
                </Link>
              </div>
            </div>
          </div>

          {/* RIGHT HERO / IMAGE CAROUSEL SECTION */}
          <div className="hidden lg:block lg:col-span-6 xl:col-span-6 relative rounded-[24px] overflow-hidden min-h-[580px] shadow-inner">
            {slides.map((slide, index) => (
              <Image
                key={index}
                src={slide.image}
                alt={slide.headline}
                fill
                className={`object-cover transition-opacity duration-1000 ${
                  index === currentSlide ? 'opacity-100 scale-105' : 'opacity-0 scale-100 pointer-events-none'
                }`}
              />
            ))}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />

            {/* Slide content overlay */}
            <div className="absolute bottom-8 left-8 right-8 z-20 space-y-3 text-white">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase border border-white/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {slides[currentSlide].badgeTitle}
              </div>

              <h2 className="text-2xl font-serif leading-tight font-normal text-white">
                {slides[currentSlide].headline}
              </h2>

              <p className="text-xs text-white/80 font-light leading-relaxed max-w-md">
                {slides[currentSlide].badgeDesc}
              </p>

              <div className="pt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={prevSlide}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center text-white transition-all cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    onClick={nextSlide}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center text-white transition-all cursor-pointer"
                  >
                    ›
                  </button>
                </div>
                <span className="text-[10px] text-white/50 font-medium tracking-widest uppercase">
                  LuxeStay Pakistan
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* FOOTER */}
      <div className="absolute bottom-3 text-center w-full text-[11px] text-emerald-200/50 font-light pointer-events-none">
        © {new Date().getFullYear()} LuxeStay Hospitality • Multi-Role Governance System
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[#0b2427] flex items-center justify-center text-emerald-200">Loading signup sanctuary...</div>}>
      <SignupForm />
    </Suspense>
  )
}