"use client"

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { DEMO_PASSWORD } from '@/lib/demo-accounts'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loggedOutNotification, setLoggedOutNotification] = useState(false)
  const [currentSlide, setCurrentSlide] = useState(0)

  // 1. AUTO REDIRECT IF ALREADY LOGGED IN (ONLY LOGOUT IF ?logout=true)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isLogoutRequested = searchParams.get('logout') === 'true'
      if (isLogoutRequested) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        document.cookie = 'token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT'
        window.dispatchEvent(new Event('auth-change'))
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
        setLoggedOutNotification(true)
        const timer = setTimeout(() => setLoggedOutNotification(false), 4000)
        return () => clearTimeout(timer)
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
  }, [router, searchParams])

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
        }),
      })

      const data = await res.json()

      // Handle 2-Factor Verification Requirement (Optional per user setting)
      if (data.requiresVerification) {
        router.push(
          `/auth/verify-email?email=${encodeURIComponent(data.email || email)}&role=${data.role || 'guest'}`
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
        const userRole = data.user?.role || data.role

        let target = redirectParam || data.redirectUrl || data.redirectTo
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
              <span>You have been logged out securely. Please sign in to continue.</span>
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
                    href="/signup"
                    className="px-5 py-2 rounded-full text-xs font-semibold text-gray-600 hover:text-gray-900 transition-all"
                  >
                    Sign Up
                  </Link>
                </div>
              </div>

              {/* Title & Description */}
              <div className="mt-8 sm:mt-10">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
                  Welcome Back
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-gray-500 font-medium">
                  Enter your account credentials to access your portal.
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div className="p-3.5 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200 flex items-center gap-2 font-medium">
                    <span className="material-symbols-outlined text-[18px] text-rose-600 shrink-0">error</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Email Input */}
                <div className="relative group">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1 pl-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@example.com"
                    className="w-full px-4 py-3 bg-slate-50 border border-gray-300 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 rounded-xl outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 transition-all"
                  />
                </div>

                {/* Password Input */}
                <div className="relative group">
                  <div className="flex items-center justify-between mb-1 pl-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600">
                      Password
                    </label>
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

                {/* Remember Me & Options */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs text-gray-600 font-medium">Keep me signed in</span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 group cursor-pointer mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In To Portal</span>
                      <span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </>
                  )}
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
                        setPassword(DEMO_PASSWORD)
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
                        setPassword(DEMO_PASSWORD)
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
                        setPassword(DEMO_PASSWORD)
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
                        setPassword(DEMO_PASSWORD)
                      }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 text-[11px] font-bold transition-all text-left flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>👤</span>
                      <span className="truncate">Demo Guest</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Bottom Register Hotel Link */}
            <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <span>Hotel owner looking to list your property?</span>
              <Link href="/register-hotel" className="font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1">
                <span>Register Hotel Property</span>
                <span className="material-symbols-outlined text-sm">open_in_new</span>
              </Link>
            </div>
          </div>

          {/* RIGHT CAROUSEL SHOWCASE */}
          <div className="lg:col-span-6 xl:col-span-6 hidden lg:block">
            <div className="h-full min-h-[540px] w-full rounded-[24px] md:rounded-[28px] overflow-hidden relative shadow-inner bg-slate-900 flex flex-col justify-between p-8 text-white group">
              {/* Background Image Slides */}
              {slides.map((slide, idx) => (
                <div
                  key={idx}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                    idx === currentSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.image}
                    alt="LuxeStay Property"
                    className="w-full h-full object-cover brightness-[0.7] transform group-hover:scale-105 transition-transform duration-1000"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
                </div>
              ))}

              {/* Slide Content Header */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                    LuxeStay Hospitality Network
                  </span>
                </div>

                <div className="flex gap-1.5">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentSlide(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === currentSlide ? 'w-6 bg-emerald-400' : 'w-2 bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Slide Content Footer */}
              <div className="relative z-10 space-y-4 max-w-md">
                <span className="inline-block px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-emerald-300 border border-white/10">
                  {slides[currentSlide].badgeTitle}
                </span>
                <h3 className="text-2xl lg:text-3xl font-bold font-serif leading-tight">
                  {slides[currentSlide].headline}
                </h3>
                <p className="text-xs sm:text-sm text-gray-300 font-light leading-relaxed">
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
      </div>

      {/* FOOTER */}
      <div className="absolute bottom-3 text-center w-full text-[11px] text-emerald-200/50 font-light pointer-events-none">
        © 2026 LuxeStay Hospitality • Unified Multi-Role Access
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