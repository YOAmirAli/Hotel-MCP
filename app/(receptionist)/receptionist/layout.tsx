"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import ChatWidget from '@/components/chat/ChatWidget'

export default function ReceptionistLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [is2FAEnabled, setIs2FAEnabled] = useState(true)
  const [toggling2FA, setToggling2FA] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      if (payload.role !== 'receptionist' && payload.role !== 'hotel_manager' && payload.role !== 'admin') {
        router.push('/login')
        return
      }
      setUser(payload)
    } catch {
      router.push('/login')
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    fetch('/api/auth/two-factor', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setIs2FAEnabled(data.isTwoFactorEnabled)
      })
      .catch(() => {})
  }, [])

  async function handleToggle2FA() {
    setToggling2FA(true)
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
        alert(data.error || 'Failed to toggle 2FA')
      }
    } catch {
      alert('Error updating 2FA settings')
    } finally {
      setToggling2FA(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-800">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Loading Front Desk Console...</p>
        </div>
      </div>
    )
  }

  const userEmail = user?.email || 'receptionist@luxestay.com'
  const hotelName = user?.hotelName || 'Grand Islamabad Hotel'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* Top Light Receptionist Header */}
      <header className="h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-40 px-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-serif text-lg font-bold shadow-sm">
            L
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <span>LuxeStay Front Desk Console</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                Front Desk Ops
              </span>
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">🏢 {hotelName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* 🔐 2FA SECURITY TOGGLE SWITCH FOR RECEPTIONIST */}
          <button
            type="button"
            onClick={handleToggle2FA}
            disabled={toggling2FA}
            title="Click to Enable or Disable 2-Factor Email Verification on Login"
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              is2FAEnabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
            }`}
          >
            <span>🔐 Login 2FA: {is2FAEnabled ? 'ENABLED' : 'DISABLED'}</span>
          </button>

          <Link
            href="/profile"
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-300 hover:border-emerald-300 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>👤 Profile Settings</span>
          </Link>

          <button
            onClick={() => {
              localStorage.removeItem('token')
              document.cookie = 'token=; path=/; max-age=0'
              router.push('/login')
            }}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-300 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
        {children}
      </main>

      {/* Live AI Assistant Widget */}
      <ChatWidget />
    </div>
  )
}
