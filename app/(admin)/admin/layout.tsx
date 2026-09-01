"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import ChatWidget from '@/components/chat/ChatWidget'

const navItems = [
  { label: 'Dashboard', href: '/admin', icon: 'dashboard' },
  { label: 'Master Booking History', href: '/admin/booking-history', icon: 'assignment_turned_in' },
  { label: 'Registrations', href: '/admin/registrations', icon: 'assignment_turned_in' },
  { label: 'Hotels', href: '/admin/hotels', icon: 'hotel' },
  { label: 'Users', href: '/admin/users', icon: 'group' },
  { label: 'Expense PDF Reports', href: '/manager/expenses', icon: 'assignment_turned_in' },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [adminEmail, setAdminEmail] = useState('amirayub011@gmail.com')
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false)
  const [toggling2FA, setToggling2FA] = useState(false)

  const [lastReadTime, setLastReadTime] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return Number(localStorage.getItem('admin_notif_read_time') || '0')
    }
    return 0
  })

  // Fetch 2FA status
  const fetch2FAStatus = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      if (!token) return
      const res = await fetch('/api/auth/two-factor', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setIsTwoFactorEnabled(Boolean(data.isTwoFactorEnabled))
      }
    } catch {
      // ignore
    }
  }

  // Toggle 2FA status
  const handleToggle2FA = async () => {
    setToggling2FA(true)
    try {
      const token = localStorage.getItem('token')
      const targetState = !isTwoFactorEnabled
      const res = await fetch('/api/auth/two-factor', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isTwoFactorEnabled: targetState }),
      })
      const data = await res.json()
      if (data.success) {
        setIsTwoFactorEnabled(targetState)
      } else {
        alert(data.error || 'Failed to update 2FA setting')
      }
    } catch {
      alert('Network error')
    } finally {
      setToggling2FA(false)
    }
  }

  // Fetch live notifications
  const fetchNotifications = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const res = await fetch('/api/admin/notifications?email=amirayub011@gmail.com', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      const data = await res.json()
      if (data.success && data.notifications) {
        setNotifications(data.notifications)
        const unread = data.notifications.filter(
          (n: any) => new Date(n.timestamp).getTime() > lastReadTime
        ).length
        setUnreadCount(unread)
      }
    } catch {
      // ignore
    }
  }

  const handleToggleNotifications = () => {
    const nextState = !showNotifications
    setShowNotifications(nextState)
    if (nextState) {
      const now = Date.now()
      setLastReadTime(now)
      setUnreadCount(0)
      if (typeof window !== 'undefined') {
        localStorage.setItem('admin_notif_read_time', String(now))
      }
    }
  }

  useEffect(() => {
    fetchNotifications()
    fetch2FAStatus()
    const interval = setInterval(fetchNotifications, 8000)
    return () => clearInterval(interval)
  }, [lastReadTime])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      if (payload.role !== 'admin') {
        router.push('/')
      } else if (payload.email) {
        setAdminEmail(payload.email)
      }
    } catch {
      router.push('/login')
    }
    const timer = setTimeout(() => setLoading(false), 100)
    return () => clearTimeout(timer)
  }, [router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-white">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-400 text-sm font-medium tracking-wide">Initializing Admin Portal...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/50 to-emerald-50/30 bg-attachment text-slate-900 font-sans">
      {/* Dark Obsidian Glass Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 dark-glass-sidebar flex flex-col py-6 z-40 text-slate-200 overflow-hidden">
        {/* Background Decorations */}
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-gradient-to-br from-emerald-500/15 via-teal-400/5 to-transparent rounded-full blur-3xl pointer-events-none animate-float-elegant"></div>
        <div className="absolute -bottom-16 -left-8 w-40 h-40 bg-gradient-to-tr from-amber-500/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute inset-0 bg-pattern-dots opacity-[0.07] pointer-events-none"></div>
        
        {/* Brand Logo & Header */}
        <div className="px-6 mb-8 flex items-center justify-between relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-400 to-teal-500 text-white flex items-center justify-center text-lg font-black shadow-[0_10px_25px_-8px_rgba(16,185,129,0.5)] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-white/30 via-transparent to-transparent translate-x-[-100%] hover:translate-x-[100%] transition-transform duration-1000"></div>
                <span className="relative z-10 font-serif-title">L</span>
              </div>
              <span className="font-serif-title text-2xl font-black tracking-tight text-white flex items-baseline gap-0.5">
                Luxe<span className="text-gradient-emerald italic">Stay</span>
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-black flex items-center gap-1.5 pl-1">
              <span className="w-1 h-1 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]"></span>
              Admin Suite v2.0
            </p>
          </div>
          <span className="relative flex h-3.5 w-3.5 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-gradient-to-br from-emerald-400 to-emerald-500 shadow-[0_0_12px_#34d399]"></span>
          </span>
        </div>

        {/* Navigation Section */}
        <div className="px-5 mb-3 relative z-10">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">
              Navigation
            </p>
            <span className="text-[10px] text-slate-600 font-bold">{navItems.length} Items</span>
          </div>
          <div className="h-px w-full bg-gradient-to-r from-slate-700/60 via-slate-600/40 to-transparent mt-2"></div>
        </div>
        <nav className="flex-1 px-4 space-y-2 relative z-10 overflow-y-auto scrollbar-thin pr-1 pb-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all duration-300 relative text-xs font-bold tracking-wide overflow-hidden ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500/25 via-emerald-500/15 to-teal-500/10 text-white border border-emerald-500/30 shadow-[0_4px_20px_-4px_rgba(16,185,129,0.3)]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent'
                }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-7 bg-gradient-to-b from-emerald-400 to-teal-400 rounded-r-full shadow-[0_0_12px_#34d399]"></div>
                )}
                <span
                  className={`material-symbols-filled text-xl transition-all duration-300 group-hover:scale-110 ${
                    isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="flex-1 truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Sidebar Footer User Info & Logout */}
        <div className="px-5 pt-4 border-t border-slate-800/80 space-y-3 relative z-10">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-md">
              {adminEmail.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-white truncate flex items-center gap-1.5">
                Administrator
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Super
                </span>
              </p>
              <p className="text-[11px] text-slate-400 truncate font-medium">{adminEmail}</p>
            </div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem('token')
              document.cookie = 'token=; path=/; max-age=0'
              router.push('/login')
            }}
            className="group flex items-center justify-center gap-2.5 w-full py-3 text-slate-400 hover:text-rose-300 hover:bg-gradient-to-r hover:from-rose-500/15 hover:via-rose-500/10 hover:to-transparent rounded-2xl transition-all duration-300 border border-transparent hover:border-rose-500/20 text-xs font-bold uppercase tracking-wider relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-rose-500/0 via-rose-500/10 to-rose-500/0 opacity-0 group-hover:opacity-100 translate-x-[-100%] group-hover:translate-x-[100%] transition-all duration-700"></div>
            <span className="material-symbols-filled text-lg relative z-10 group-hover:scale-110 group-hover:-translate-x-0.5 transition-all duration-300">logout</span>
            <span className="relative z-10">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 ml-64 min-h-screen flex flex-col relative">
        {/* Top Header Bar */}
        <header className="h-16 border-b border-slate-200/60 bg-white/80 backdrop-blur-md sticky top-0 z-30 px-8 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span className="font-serif-title font-bold text-xl text-slate-900">Admin</span>
          </div>

          <div className="flex items-center gap-3 relative">
            {/* 2FA Toggle Button */}
            <button
              type="button"
              onClick={handleToggle2FA}
              disabled={toggling2FA}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
                isTwoFactorEnabled
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
              }`}
              title="Click to enable or disable 2-Step OTP Verification on login"
            >
              <span>{isTwoFactorEnabled ? '🔒 2FA Enabled' : '🔓 2FA Disabled'}</span>
            </button>

            <Link
              href="/profile"
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-200"
            >
              <span>👤 Profile Settings</span>
            </Link>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={handleToggleNotifications}
                className="relative p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer flex items-center justify-center border border-slate-200/80"
                title="Platform Notifications"
              >
                <span className="material-symbols-outlined text-xl">notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 border-2 border-white animate-bounce shadow-md">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Floating Drawer */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200/90 py-4 px-4 z-50 animate-fade-in space-y-3 max-h-[480px] overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-emerald-600">notifications_active</span>
                      <h4 className="font-bold text-slate-900 text-sm">System Notifications</h4>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {notifications.length} Total
                    </span>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 space-y-1">
                      <span className="material-symbols-outlined text-3xl text-slate-300">drafts</span>
                      <p className="text-xs">No notifications yet</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((n) => {
                        const isHotelReg = n.type === 'hotel_registration'

                        return (
                          <div
                            key={n.id}
                            className="p-3.5 bg-slate-50 hover:bg-slate-100/90 rounded-2xl border border-slate-200/80 transition-all text-left space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100/80 border border-emerald-300/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                <span>🏨</span>
                                <span>PROPERTY REGISTRATION</span>
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            <div>
                              <h5 className="text-xs font-black text-slate-900 leading-snug">
                                {n.data?.hotelName ? `New Property Pending Review: ${n.data.hotelName}` : n.title}
                              </h5>

                              {n.data ? (
                                <div className="mt-1.5 p-2 bg-white rounded-xl border border-slate-200 text-[11px] text-slate-700 space-y-1">
                                  <p><strong className="text-slate-900">Manager:</strong> {n.data.managerName || 'Manager'} ({n.data.managerEmail})</p>
                                  <p><strong className="text-slate-900">Property Details:</strong> {n.data.city || 'Karachi'} • {n.data.totalFloors || 3} Floors • Max {n.data.totalRoomsCapacity || 25} Rooms</p>
                                </div>
                              ) : (
                                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{n.description}</p>
                              )}
                            </div>

                            {n.code && (
                              <div className="p-1.5 bg-emerald-950 text-emerald-300 font-mono text-center text-xs font-black rounded-lg">
                                OTP: {n.code}
                              </div>
                            )}

                            {isHotelReg && (
                              <div className="pt-1">
                                <Link
                                  href="/admin/registrations"
                                  onClick={() => setShowNotifications(false)}
                                  className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all shadow-xs"
                                >
                                  <span>Review & Approve</span>
                                  <span>→</span>
                                </Link>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[11px]">
                    <Link
                      href="/admin/registrations"
                      onClick={() => setShowNotifications(false)}
                      className="text-emerald-600 hover:underline font-bold"
                    >
                      View All Registrations →
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setUnreadCount(0)
                        setShowNotifications(false)
                      }}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Pill */}
            <div className="flex items-center gap-2.5 py-1 px-3 rounded-2xl bg-slate-100/90 border border-slate-200/80 text-slate-800 text-xs font-bold shadow-sm">
              <div className="w-7 h-7 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xs font-black">
                {adminEmail.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span>Admin</span>
                <span className="text-[10px] text-slate-500 font-normal">{adminEmail}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8 max-w-[1500px] w-full mx-auto w-full">
          {children}
        </main>
      </div>

      {/* Chat Widget – visible on all admin pages */}
      <ChatWidget />
    </div>
  )
}