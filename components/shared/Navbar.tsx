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
  const [loading, setLoading] = useState(true)
  const [isScrolled, setIsScrolled] = useState(false)
  const [is2FAEnabled, setIs2FAEnabled] = useState(true)
  const isHome = pathname === '/'

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const checkAuth = () => {
    const token = localStorage.getItem('token')
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        setIsLoggedIn(true)
        setUserName(payload.firstName || payload.email?.split('@')[0] || 'User')
        setUserRole(payload.role || 'guest')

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
    ? 'bg-transparent'
    : 'bg-white/95 backdrop-blur-md border-b border-gray-200/50 shadow-sm'

  const textColor = isHome && !isScrolled ? 'text-white' : 'text-gray-700'
  const logoColor = isHome && !isScrolled ? 'text-white' : 'text-emerald-900'
  const linkHover = isHome && !isScrolled ? 'hover:text-amber-200' : 'hover:text-emerald-600'

  if (loading) {
    return (
      <nav className={`fixed w-full top-0 z-50 transition-all duration-300 ${navBg}`}>
        <div className="flex justify-between items-center px-4 md:px-10 py-5 max-w-7xl mx-auto">
          <div className={`font-display-lg text-2xl md:text-3xl tracking-wide ${logoColor}`}>
            LuxeStay
          </div>
          <div className="w-24 h-10 bg-gray-200 rounded-full animate-pulse"></div>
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
    <nav className={`fixed w-full top-0 z-50 transition-all duration-500 ${navBg}`}>
      <div className="flex justify-between items-center px-4 md:px-10 py-5 max-w-7xl mx-auto">
        <Link href={roleDashboardHref} className={`font-display-lg text-2xl md:text-4xl tracking-wide italic ${logoColor} transition-colors duration-300`}>
          LuxeStay
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link href="/" className={`text-sm font-medium tracking-wide ${textColor} ${linkHover} transition-colors`}>
            Home
          </Link>
          <Link href="/rooms" className={`text-sm font-medium tracking-wide ${textColor} ${linkHover} transition-colors`}>
            Rooms & Suites
          </Link>
          <Link href={roleDashboardHref} className={`text-sm font-medium tracking-wide ${textColor} ${linkHover} transition-colors`}>
            {userRole === 'hotel_manager' ? 'My Hotel' : 'Hotels'}
          </Link>
          <Link href="/about" className={`text-sm font-medium tracking-wide ${textColor} ${linkHover} transition-colors`}>
            About
          </Link>

          {isLoggedIn && userRole === 'admin' && (
            <Link href="/admin" className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
              Admin
            </Link>
          )}
          {isLoggedIn && userRole === 'hotel_manager' && (
            <Link href="/manager" className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
              Manager
            </Link>
          )}

          {!isLoggedIn ? (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className={`text-sm font-medium tracking-wide transition-colors ${textColor} ${linkHover}`}
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className={`text-sm font-medium tracking-wide px-6 py-2 rounded-full border transition-all ${
                  isHome && !isScrolled
                    ? 'border-white/40 text-white hover:bg-white/10'
                    : 'border-emerald-800/30 text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                Book Now
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-5">
              {(userRole === 'guest' || userRole === 'receptionist') && (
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
                        alert(data.message)
                      } else {
                        alert(data.error || 'Failed to update 2FA')
                      }
                    } catch {
                      alert('Failed updating 2FA')
                    }
                  }}
                  title="Click to Enable or Disable 2-Factor OTP Verification on Login"
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                    is2FAEnabled
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  🔐 2FA: {is2FAEnabled ? 'ENABLED' : 'DISABLED'}
                </button>
              )}
              <Link href={roleDashboardHref} className={`text-sm font-medium ${textColor} ${linkHover} transition-colors flex items-center gap-1.5`}>
                <span className="material-symbols-outlined text-[18px]">space_dashboard</span>
                Dashboard
              </Link>
              <Link href="/my-bookings" className={`text-sm font-medium ${textColor} ${linkHover} transition-colors flex items-center gap-1.5`}>
                <span className="material-symbols-outlined text-[18px]">calendar_month</span>
                My Bookings
              </Link>
              <span className={`text-sm font-medium ${textColor} flex items-center gap-1.5`}>
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-xs font-bold">
                  {userName?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                {userName}
              </span>
              <button
                onClick={handleLogout}
                className={`text-sm font-medium ${textColor} ${linkHover} transition-colors flex items-center gap-1.5`}
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Logout
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 md:hidden">
          <button
            className={`material-symbols-outlined ${textColor}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? "close" : "menu"}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 p-6 flex flex-col gap-5">
          <Link href="/" onClick={() => setIsMenuOpen(false)} className="text-gray-700 font-medium">Home</Link>
          <Link href="/rooms" onClick={() => setIsMenuOpen(false)} className="text-gray-700 font-medium">Rooms & Suites</Link>
          <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} className="text-gray-700 font-medium">Hotels</Link>
          <Link href="/about" onClick={() => setIsMenuOpen(false)} className="text-gray-700 font-medium">About</Link>
          {!isLoggedIn ? (
            <>
              <Link href="/login" onClick={() => setIsMenuOpen(false)} className="text-gray-600">Login</Link>
              <Link href="/signup" onClick={() => setIsMenuOpen(false)} className="text-emerald-700 font-medium">Book Now</Link>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 py-2 px-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/60">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold">
                  {userName?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <div>
                  <p className="font-bold text-slate-900 text-sm">{userName}</p>
                  <p className="text-[11px] text-emerald-700 font-semibold">Signed In</p>
                </div>
              </div>
              {userRole === 'admin' && (
                <Link href="/admin" onClick={() => setIsMenuOpen(false)} className="text-emerald-700 font-semibold flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px] text-emerald-700">admin_panel_settings</span>
                  </span>
                  Admin Console
                </Link>
              )}
              {userRole === 'hotel_manager' && (
                <Link href="/manager" onClick={() => setIsMenuOpen(false)} className="text-emerald-700 font-semibold flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px] text-emerald-700">apartment</span>
                  </span>
                  Manager Portal
                </Link>
              )}
              <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} className="text-gray-800 font-semibold flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px] text-emerald-700">space_dashboard</span>
                </span>
                Dashboard
              </Link>
              <Link href="/my-bookings" onClick={() => setIsMenuOpen(false)} className="text-gray-800 font-semibold flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px] text-sky-700">calendar_month</span>
                </span>
                My Bookings
              </Link>
              <button onClick={() => { handleLogout(); setIsMenuOpen(false) }} className="text-red-600 font-semibold flex items-center gap-2.5 text-left">
                <span className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px] text-rose-700">logout</span>
                </span>
                Logout
              </button>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
