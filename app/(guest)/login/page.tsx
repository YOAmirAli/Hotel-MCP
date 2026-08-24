"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

type RoleType = 'guest' | 'hotel_manager' | 'receptionist' | 'admin'

interface RoleConfig {
  id: RoleType
  label: string
  shortLabel: string
  icon: string
  badge: string
  description: string
  demoEmail: string
  demoPass: string
  defaultPlaceholder: string
}

const ROLES: RoleConfig[] = [
  {
    id: 'guest',
    label: 'Guest / Traveler',
    shortLabel: 'Guest',
    icon: 'person',
    badge: 'Guest Sanctuary',
    description: 'Explore luxury properties, reserve handcrafted suites, and track bookings.',
    demoEmail: 'amirayub011@gmail.com',
    demoPass: '1234567',
    defaultPlaceholder: 'amirayub011@gmail.com',
  },
  {
    id: 'hotel_manager',
    label: 'Hotel Manager',
    shortLabel: 'Manager',
    icon: 'apartment',
    badge: 'Property Portal',
    description: 'Manage hotel suites, live room availability, dining menus, and staff requests.',
    demoEmail: 'amirayub011@gmail.com',
    demoPass: '1234567',
    defaultPlaceholder: 'amirayub011@gmail.com',
  },
  {
    id: 'receptionist',
    label: 'Front Desk Receptionist',
    shortLabel: 'Receptionist',
    icon: 'desk',
    badge: 'Front Desk Control',
    description: 'Book walk-in guests, inspect live room grid by floor, and manage arrivals.',
    demoEmail: 'amirayub011@gmail.com',
    demoPass: '1234567',
    defaultPlaceholder: 'amirayub011@gmail.com',
  },
  {
    id: 'admin',
    label: 'Platform Admin',
    shortLabel: 'Admin',
    icon: 'shield_person',
    badge: 'System Governance',
    description: 'Platform oversight, hotel verification approvals, and system-wide management.',
    demoEmail: 'amirayub011@gmail.com',
    demoPass: '123456',
    defaultPlaceholder: 'amirayub011@gmail.com',
  },
]

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roleParam = searchParams.get('role') as RoleType | null

  const [activeRole, setActiveRole] = useState<RoleType>(
    roleParam && ['guest', 'hotel_manager', 'admin'].includes(roleParam) ? roleParam : 'guest'
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loggedOutNotification, setLoggedOutNotification] = useState(false)
  const [currentSlide, setCurrentSlide] = useState(0)

  // 1. AUTO LOGOUT ON MOUNT
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hadSession = Boolean(localStorage.getItem('token') || localStorage.getItem('user'))
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      document.cookie = 'token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      window.dispatchEvent(new Event('auth-change'))

      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})

      if (hadSession) {
        setLoggedOutNotification(true)
        const timer = setTimeout(() => setLoggedOutNotification(false), 4000)
        return () => clearTimeout(timer)
      }
    }
  }, [])

  // Sync role selection
  useEffect(() => {
    if (roleParam && ['guest', 'hotel_manager', 'admin'].includes(roleParam)) {
      setActiveRole(roleParam)
    }
  }, [roleParam])

  const currentRoleConfig = ROLES.find((r) => r.id === activeRole) || ROLES[0]

  const slides = [
    {
      image: '/images/luxury_resort.jpg',
      badgeTitle: 'Indulge in Extraordinary Stays',
      badgeDesc: 'Experience timeless elegance, panoramic vistas, and handcrafted suites across Pakistan.',
      headline: 'Where Heritage Meets Modern Tranquility',
      cta: 'Explore verified sanctuaries',
    },
    {
      image: '/images/beach_seaplane.jpg',
      badgeTitle: 'Enterprise Hospitality Management',
      badgeDesc: 'Empowering hoteliers with seamless room inventory, dining curation, and live guest analytics.',
      headline: 'Elevate Your Property Operations',
      cta: 'Manager & Admin consoles',
    },
  ]

  // Quick-fill credentials helper
  const handleQuickFill = (role: RoleConfig) => {
    setEmail(role.demoEmail)
    setPassword(role.demoPass)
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
        body: JSON.stringify({
          email: email.trim(),
          password,
          role: activeRole,
        }),
      })

      const data = await res.json()

      // Handle Manager / Admin Email Verification requirement
      if (data.requiresVerification) {
        router.push(
          `/auth/verify-email?email=${encodeURIComponent(data.email || email)}&role=${data.role || activeRole}`
        )
        return
      }

      if (data.success && data.token) {
        localStorage.setItem('token', data.token)
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user))
        }
        document.cookie = `token=${data.token}; path=/; max-age=604800`
        window.dispatchEvent(new Event('auth-change'))

        const redirectParam = searchParams.get('redirect')
        const target = redirectParam || data.redirectTo || (activeRole === 'admin' ? '/admin' : activeRole === 'hotel_manager' ? '/manager' : '/dashboard')
        router.push(target)
      } else {
        setError(data.error || data.message || 'Login failed. Please check your credentials.')
      }
    } catch (err) {
      console.error('Login error:', err)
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
        
        {/* LOGOUT TOAST NOTIFICATION */}
        {loggedOutNotification && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-2xl flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-emerald-600">lock_reset</span>
              <span>You have been logged out securely. Please select your role to sign in.</span>
            </div>
            <button
              onClick={() => setLoggedOutNotification(false)}
              className="text-emerald-600 hover:text-emerald-900 text-xs font-bold px-2 py-0.5"
            >
              ✕
            </button>
          </div>
        )}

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
                  <span className="px-5 py-2 rounded-full text-xs font-bold bg-slate-900 text-white shadow-sm">
                    Log In
                  </span>
                  <Link
                    href={`/signup?role=${activeRole}`}
                    className="px-5 py-2 rounded-full text-xs font-semibold text-gray-600 hover:text-gray-900 transition-all"
                  >
                    Sign Up
                  </Link>
                </div>
              </div>

              {/* Title & Role Tabs */}
              <div className="mt-6 sm:mt-8">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                    Welcome Back
                  </h1>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full">
                    {currentRoleConfig.badge}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 font-medium">
                  {currentRoleConfig.description}
                </p>
              </div>

              {/* ROLE SELECTION TABS */}
              <div className="mt-5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-1">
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
                      className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80 scale-[1.02]'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'
                      }`}
                    >
                      <span className={`material-symbols-outlined text-[18px] ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {role.icon}
                      </span>
                      <span className="truncate">{role.shortLabel}</span>
                    </button>
                  )
                })}
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {error && (
                  <div className="p-3.5 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200 flex items-center gap-2 font-medium">
                    <span className="material-symbols-outlined text-[18px] text-rose-600 shrink-0">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Email Input */}
                <div className="relative group">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                    {activeRole === 'admin' ? 'Administrator Email' : activeRole === 'hotel_manager' ? 'Manager Email' : 'Guest Email'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder={currentRoleConfig.defaultPlaceholder}
                    className="w-full px-4 py-3 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                  />
                </div>

                {/* Password Input */}
                <div className="relative group">
                  <div className="flex items-center justify-between mb-1 pl-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => handleQuickFill(currentRoleConfig)}
                      className="text-[10px] text-emerald-700 hover:text-emerald-900 font-bold underline"
                    >
                      Fill Demo Credentials
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full px-4 py-3 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Checkbox & Forgot */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-xs font-medium text-gray-600 group-hover:text-gray-900 transition-colors">
                      Remember this device
                    </span>
                  </label>

                  {activeRole === 'hotel_manager' && (
                    <Link
                      href="/auth/register-hotel"
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
                    >
                      Register New Hotel ➔
                    </Link>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In as {currentRoleConfig.shortLabel}</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Registration CTA */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Don't have an account?</span>
                <Link
                  href={
                    activeRole === 'hotel_manager'
                      ? '/auth/register-hotel'
                      : `/signup?role=${activeRole}`
                  }
                  className="font-bold text-emerald-700 hover:text-emerald-900 transition-colors"
                >
                  {activeRole === 'hotel_manager' ? 'Register Hotel & Manager Account' : `Create ${currentRoleConfig.shortLabel} Account`}
                </Link>
              </div>
            </div>
          </div>

          {/* RIGHT EDITORIAL HERO BANNER */}
          <div className="lg:col-span-6 xl:col-span-6 relative hidden lg:block rounded-[24px] overflow-hidden min-h-[580px] bg-slate-950">
            <Image
              src={slides[currentSlide].image}
              alt="LuxeStay Hospitality"
              fill
              priority
              className="object-cover transition-all duration-700 filter brightness-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/20" />

            {/* Slide Navigation Dots */}
            <div className="absolute top-6 right-6 flex items-center gap-2 z-20">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    currentSlide === idx ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>

            {/* Content overlay */}
            <div className="absolute bottom-8 left-8 right-8 z-20 space-y-4 text-white">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wider uppercase border border-white/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {slides[currentSlide].badgeTitle}
              </div>

              <h2 className="text-3xl font-serif leading-tight font-normal text-white">
                {slides[currentSlide].headline}
              </h2>

              <p className="text-xs text-white/80 font-light leading-relaxed max-w-md">
                {slides[currentSlide].badgeDesc}
              </p>

              <div className="pt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={prevSlide}
                    className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center text-white transition-all"
                  >
                    ‹
                  </button>
                  <button
                    onClick={nextSlide}
                    className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center text-white transition-all"
                  >
                    ›
                  </button>
                </div>
                <span className="text-[11px] text-white/50 font-medium tracking-widest uppercase">
                  LuxeStay Pakistan
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* FOOTER */}
      <div className="absolute bottom-3 text-center w-full text-[11px] text-emerald-200/50 font-light pointer-events-none">
        © 2026 LuxeStay Hospitality • Verified Multi-Role Security
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[#0b2427] flex items-center justify-center text-emerald-200">Loading sanctuary access...</div>}>
      <LoginForm />
    </Suspense>
  )
}