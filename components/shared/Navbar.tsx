/* eslint-disable react-hooks/set-state-in-effect */
"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userName, setUserName] = useState('')
  const [userRole, setUserRole] = useState('')
  const [userAvatar, setUserAvatar] = useState('')
  const [loading, setLoading] = useState(true)
  const [isScrolled, setIsScrolled] = useState(false)
  const [is2FAEnabled, setIs2FAEnabled] = useState(true)
  const isHome = pathname === '/'

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40)
    }
    window.addEventListener('scroll', handleScroll)
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const checkAuth = () => {
    let token = localStorage.getItem('token')
    if (!token && typeof document !== 'undefined') {
      const match = document.cookie.match(/token=([^;]+)/)
      if (match) {
        token = match[1]
        localStorage.setItem('token', token)
      }
    }

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        setIsLoggedIn(true)
        setUserName(payload.firstName || payload.email?.split('@')[0] || 'User')
        setUserRole(payload.role || 'guest')
        setUserAvatar(payload.avatarUrl || '')

        fetch('/api/auth/two-factor', {
          headers: { Authorization: `Bearer ${token}` }
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.success) setIs2FAEnabled(data.isTwoFactorEnabled)
          })
          .catch(() => {})
      } catch {
        setIsLoggedIn(false)
        setUserName('')
        setUserRole('')
      }
    } else {
      setIsLoggedIn(false)
      setUserName('')
      setUserRole('')
    }
    setLoading(false)
  }

  useEffect(() => {
    checkAuth()

    const handleAuthChange = () => checkAuth()
    window.addEventListener('auth-change', handleAuthChange)
    window.addEventListener('storage', handleAuthChange)

    return () => {
      window.removeEventListener('auth-change', handleAuthChange)
      window.removeEventListener('storage', handleAuthChange)
    }
  }, [pathname])

  const handleLogout = () => {
    localStorage.removeItem('token')
    document.cookie = 'token=; path=/; max-age=0'
    setIsLoggedIn(false)
    setUserName('')
    setUserRole('')
    window.dispatchEvent(new Event('auth-change'))
    router.push('/login')
  }

  const navBg = isHome && !isScrolled
    ? 'bg-gradient-to-b from-black/70 via-black/30 to-transparent'
    : 'bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs'

  const textColor = isHome && !isScrolled ? 'text-white/90' : 'text-slate-700'
  const logoColor = isHome && !isScrolled ? 'text-white' : 'text-emerald-950'
  const linkHover = isHome && !isScrolled ? 'hover:text-white hover:bg-white/10' : 'hover:text-emerald-800 hover:bg-slate-100'
  const navItemClass = `px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 flex items-center gap-1.5 ${textColor} ${linkHover}`

  if (loading) {
    return (
      <nav className={`fixed w-full top-0 z-50 transition-all duration-300 ${navBg}`}>
        <div className="flex justify-between items-center px-4 md:px-8 py-4 max-w-7xl mx-auto">
          <div className={`font-serif text-2xl md:text-3xl font-bold tracking-tight ${logoColor}`}>
            LuxeStay
          </div>
          <div className="w-28 h-9 bg-slate-200/40 rounded-full animate-pulse"></div>
        </div>
      </nav>
    )
  }

  const roleDashboardHref = userRole === 'admin'
    ? '/admin'
    : userRole === 'hotel_manager'
    ? '/manager'
    : userRole === 'receptionist'
    ? '/receptionist'
    : '/dashboard'

  return (
    <nav className={`fixed w-full top-0 z-50 transition-all duration-300 font-sans ${navBg}`}>
      <div className="flex justify-between items-center px-4 md:px-8 py-3.5 max-w-7xl mx-auto">
        {/* BRAND LOGO */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className={`font-serif text-2xl md:text-3xl font-bold tracking-tight italic ${logoColor} transition-colors select-none`}
          >
            LuxeStay
          </Link>

          {/* PRIMARY PUBLIC LINKS */}
          <div className="hidden lg:flex items-center gap-1">
            <Link href="/" className={navItemClass}>
              Home
            </Link>
            <Link href="/rooms" className={navItemClass}>
              Rooms & Suites
            </Link>
            <Link href="/about" className={navItemClass}>
              About
            </Link>
          </div>
        </div>

        {/* RIGHT CONTROLS */}
        <div className="hidden md:flex items-center gap-2 lg:gap-2.5">
          {/* GUEST / NOT LOGGED IN */}
          {!isLoggedIn ? (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${textColor} ${linkHover}`}
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className={`px-5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-xs ${
                  isHome && !isScrolled
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-white'
                    : 'bg-emerald-800 hover:bg-emerald-900 text-white'
                }`}
              >
                Book Stay
              </Link>
            </div>
          ) : (
            <>
              {/* ROLE CONSOLE SHORTCUT */}
              {userRole === 'hotel_manager' && (
                <Link
                  href="/manager"
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span>Manager Console</span>
                </Link>
              )}

              {userRole === 'admin' && (
                <Link
                  href="/admin"
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-all flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span>Admin Panel</span>
                </Link>
              )}

              {userRole === 'receptionist' && (
                <Link
                  href="/receptionist"
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span>Front Desk</span>
                </Link>
              )}

              {/* 2FA TOGGLE PILL */}
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch('/api/auth/two-factor', {
                      method: 'PATCH',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${localStorage.getItem('token')}`,
                      },
                      body: JSON.stringify({ isTwoFactorEnabled: !is2FAEnabled }),
                    })
                    const data = await res.json()
                    if (data.success) {
                      setIs2FAEnabled(data.isTwoFactorEnabled)
                    }
                  } catch {
                    // silent fallback
                  }
                }}
                title="Click to toggle 2-Factor OTP Verification"
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                  is2FAEnabled
                    ? isHome && !isScrolled
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/30'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : isHome && !isScrolled
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 hover:bg-amber-500/30'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>2FA: {is2FAEnabled ? 'ENABLED' : 'OFF'}</span>
              </button>

              {/* DASHBOARD LINK */}
              <Link href={roleDashboardHref} className={navItemClass}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                <span>Dashboard</span>
              </Link>

              {/* MY BOOKINGS LINK */}
              <Link href="/my-bookings" className={navItemClass}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>My Bookings</span>
              </Link>

              {/* PROFILE SETTINGS */}
              <Link href="/profile" className={navItemClass}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Profile</span>
              </Link>

              {/* USER AVATAR & NAME */}
              <div className="flex items-center gap-2 pl-1">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={userName}
                    className="w-7 h-7 rounded-full object-cover border border-emerald-400/80 shadow-xs"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-black shadow-xs">
                    {userName?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <span className={`text-xs font-bold max-w-[90px] truncate ${textColor}`}>
                  {userName}
                </span>
              </div>

              {/* LOGOUT BUTTON */}
              <button
                onClick={handleLogout}
                title="Sign Out"
                className={`p-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isHome && !isScrolled
                    ? 'text-white/80 hover:text-rose-300 hover:bg-white/10'
                    : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden xl:inline">Logout</span>
              </button>
            </>
          )}
        </div>

        {/* MOBILE MENU TOGGLE BUTTON */}
        <div className="flex items-center gap-3 md:hidden">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`p-2 rounded-xl border ${
              isHome && !isScrolled
                ? 'border-white/30 text-white'
                : 'border-slate-200 text-slate-700'
            }`}
          >
            {isMenuOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {isMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200 p-6 flex flex-col gap-4 text-slate-800 shadow-2xl">
          <Link href="/" onClick={() => setIsMenuOpen(false)} className="text-sm font-bold text-slate-800">Home</Link>
          <Link href="/rooms" onClick={() => setIsMenuOpen(false)} className="text-sm font-bold text-slate-800">Rooms & Suites</Link>
          <Link href="/about" onClick={() => setIsMenuOpen(false)} className="text-sm font-bold text-slate-800">About</Link>

          {!isLoggedIn ? (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <Link
                href="/login"
                onClick={() => setIsMenuOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 text-center font-bold text-xs"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                onClick={() => setIsMenuOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-center font-bold text-xs uppercase"
              >
                Book Now
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm">
                  {userName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="font-extrabold text-sm text-slate-900">{userName}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">{userRole}</p>
                </div>
              </div>

              {userRole === 'hotel_manager' && (
                <Link
                  href="/manager"
                  onClick={() => setIsMenuOpen(false)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-50 text-emerald-900 font-bold text-xs flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span>Manager Console</span>
                </Link>
              )}

              <Link
                href={roleDashboardHref}
                onClick={() => setIsMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50 font-bold text-xs flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                <span>Dashboard</span>
              </Link>

              <Link
                href="/my-bookings"
                onClick={() => setIsMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50 font-bold text-xs flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>My Bookings</span>
              </Link>

              <Link
                href="/profile"
                onClick={() => setIsMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50 font-bold text-xs flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Profile Settings</span>
              </Link>

              <button
                onClick={() => {
                  handleLogout()
                  setIsMenuOpen(false)
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-50 text-rose-700 font-bold text-xs flex items-center gap-2 text-left"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
