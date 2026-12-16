"use client"

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'

interface NavItem {
  label: string
  href: string
  icon: 'dashboard' | 'building' | 'hotel' | 'bed' | 'food' | 'calendar' | 'frontdesk' | 'settings' | 'expense' | 'chart'
  badgeKey?: 'discounts' | 'receptionists' | 'food'
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/manager', icon: 'dashboard' },
  { label: '2D Building View', href: '/manager/building', icon: 'building' },
  { label: 'Hotel Reservations Details', href: '/manager/history', icon: 'calendar', badgeKey: 'discounts' },
  { label: 'Front Desk Operations', href: '/receptionist', icon: 'frontdesk' },
  { label: 'Staff & Receptionists', href: '/manager/receptionists', icon: 'frontdesk', badgeKey: 'receptionists' },
  { label: 'Expense Tracking', href: '/manager/expenses', icon: 'expense' },
  { label: 'Analytics & Reports', href: '/manager/analytics', icon: 'chart' },
  { label: 'Hotel Profile', href: '/manager/hotel-profile', icon: 'hotel' },
  { label: 'Room Inventory', href: '/manager/rooms', icon: 'bed' },
  { label: 'Dining & Food Menu', href: '/manager/food', icon: 'food', badgeKey: 'food' },
  { label: 'Account Settings', href: '/manager/profile', icon: 'settings' },
]

function renderNavIcon(type: NavItem['icon']) {
  switch (type) {
    case 'dashboard':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      )
    case 'building':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      )
    case 'hotel':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
        </svg>
      )
    case 'bed':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10v10M21 10v10M3 14h18M7 10a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z" />
        </svg>
      )
    case 'food':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      )
    case 'calendar':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      )
    case 'frontdesk':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      )
    case 'expense':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V6m0 12v-2m0 0e1.11 0 2.08-.402 2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    case 'chart':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 19V5m0 14h17M8 15l4-4 3 3 5-7" />
        </svg>
      )
    case 'settings':
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
  }
}

export default function ManagerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [loading, setLoading] = useState(true)
  const [hotelName, setHotelName] = useState('')
  const [managerName, setManagerName] = useState('')
  const [badges, setBadges] = useState({
    discounts: 0,
    receptionists: 0,
    food: 0,
  })

  // Quick Staff Messages Modal State
  const [showMessagesModal, setShowMessagesModal] = useState(false)
  const [staffMessages, setStaffMessages] = useState<any[]>([])
  const [pendingMessagesCount, setPendingMessagesCount] = useState(0)
  const [replyInput, setReplyInput] = useState<{ [id: number]: string }>({})
  const [replyingId, setReplyingId] = useState<number | null>(null)
  const [msgTab, setMsgTab] = useState<'inbox' | 'sent' | 'compose'>('inbox')
  const [receptionistList, setReceptionistList] = useState<any[]>([])
  const [targetRecipient, setTargetRecipient] = useState<string>('')
  const [newMsgSubject, setNewMsgSubject] = useState('')
  const [newMsgContent, setNewMsgContent] = useState('')
  const [sendingNewMsg, setSendingNewMsg] = useState(false)

  const [frontDeskNotice, setFrontDeskNotice] = useState<{
    show: boolean
    type: 'no_receptionist' | 'pending_approval' | 'on_leave'
    title: string
    reason: string
    pendingRecName?: string
  }>({
    show: false,
    type: 'no_receptionist',
    title: '',
    reason: '',
  })

  async function handleNavClick(item: NavItem, e: React.MouseEvent) {
    if (item.badgeKey) {
      setBadges((prev) => ({ ...prev, [item.badgeKey!]: 0 }))
    }

    if (item.href === '/receptionist') {
      e.preventDefault()
      try {
        const res = await fetch('/api/manager/receptionists', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        })
        const data = await res.json()
        if (data.success && Array.isArray(data.data)) {
          const approved = data.data.filter((r: any) => r.receptionistStatus === 'approved')
          const pending = data.data.filter((r: any) => r.receptionistStatus === 'pending')

          if (approved.length > 0) {
            router.push('/receptionist')
          } else if (pending.length > 0) {
            setFrontDeskNotice({
              show: true,
              type: 'pending_approval',
              title: 'Front Desk Access Notice: Receptionist Pending Approval',
              reason: `Your registered receptionist "${pending[0].firstName} ${pending[0].lastName}" (${pending[0].email}) is currently pending your manager approval. Front desk access will be enabled as soon as you approve their application.`,
              pendingRecName: `${pending[0].firstName} ${pending[0].lastName}`,
            })
          } else {
            setFrontDeskNotice({
              show: true,
              type: 'no_receptionist',
              title: 'Front Desk Access Notice: No Registered Receptionist Staff',
              reason: 'No receptionist staff accounts have been registered for your hotel property yet. You can directly add a receptionist account or approve staff applications to enable front desk operations.',
            })
          }
        } else {
          router.push('/receptionist')
        }
      } catch {
        router.push('/receptionist')
      }
    }
  }

    const loadHotelData = async (token: string) => {
    try {
      const [hotelRes, statsRes, msgRes] = await Promise.all([
        fetch('/api/manager/hotel', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/manager/stats', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/manager/messages', { headers: { Authorization: `Bearer ${token}` } }),
      ])

      const hotelData = await hotelRes.json()
      if (hotelData.success && hotelData.hotel?.name) {
        setHotelName(hotelData.hotel.name)
      }
      if (hotelData.user?.firstName) {
        setManagerName(`${hotelData.user.firstName} ${hotelData.user.lastName || ''}`.trim())
      }

      const statsData = await statsRes.json()
      if (statsData.success && statsData.data) {
        setBadges({
          discounts: statsData.data.pendingDiscountsCount || 0,
          receptionists: statsData.data.pendingReceptionistsCount || 0,
          food: statsData.data.pendingFoodOrdersCount || 0,
        })
      }

      const msgData = await msgRes.json()
      if (msgData.success && Array.isArray(msgData.data)) {
        setStaffMessages(msgData.data)
        const pending = msgData.data.filter((m: any) => m.status === 'pending').length
        setPendingMessagesCount(pending)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const loadStaffMessages = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    try {
      const [res, recRes] = await Promise.all([
        fetch('/api/manager/messages', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/manager/receptionists', { headers: { Authorization: `Bearer ${token}` } }),
      ])
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setStaffMessages(data.data)
        setPendingMessagesCount(data.data.filter((m: any) => m.status === 'pending').length)
      }
      const recData = await recRes.json()
      if (recData.success && Array.isArray(recData.receptionists)) {
        setReceptionistList(recData.receptionists)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleReplyStaffMessage = async (messageId: number) => {
    const text = replyInput[messageId]
    if (!text || !text.trim()) return

    const token = localStorage.getItem('token')
    if (!token) return

    setReplyingId(messageId)
    try {
      const res = await fetch('/api/manager/messages', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messageId, reply: text.trim(), status: 'resolved' }),
      })
      const data = await res.json()
      if (data.success) {
        setReplyInput((prev) => ({ ...prev, [messageId]: '' }))
        await loadStaffMessages()
      }
    } catch (e) {
      console.error(e)
    } finally {
      setReplyingId(null)
    }
  }

  const handleSendNewManagerMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMsgSubject.trim() || !newMsgContent.trim()) return

    setSendingNewMsg(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/manager/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: newMsgSubject.trim(),
          message: newMsgContent.trim(),
          recipientEmail: targetRecipient.trim() || null,
          category: 'manager_instruction',
        }),
      })
      const data = await res.json()
      if (data.success) {
        setNewMsgSubject('')
        setNewMsgContent('')
        setTargetRecipient('')
        setMsgTab('sent')
        await loadStaffMessages()
      }
    } catch (e) {
      console.error(e)
    } finally {
      setSendingNewMsg(false)
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      if (payload.role !== 'hotel_manager' && payload.role !== 'admin') {
        router.push('/')
        return
      }
      setHotelName(payload.hotelName || 'LuxeStay Grand Resort & Spa')
      setManagerName(`${payload.firstName || 'Manager'} ${payload.lastName || ''}`.trim())
      loadHotelData(token)
    } catch {
      router.push('/login')
      return
    }
    setLoading(false)

    const handleHotelUpdate = () => {
      const currentToken = localStorage.getItem('token')
      if (currentToken) loadHotelData(currentToken)
    }

    window.addEventListener('hotel-updated', handleHotelUpdate)
    return () => window.removeEventListener('hotel-updated', handleHotelUpdate)
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    document.cookie = 'token=; path=/; max-age=0'
    router.push('/login?logout=true')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100 font-sans">
        <p className="text-slate-600 font-bold text-xs uppercase tracking-widest">Loading Manager Portal...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900 font-sans">
      {/* SIDEBAR */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-slate-900 text-white flex flex-col z-40 border-r border-slate-800 shadow-2xl">
        {/* LOGO & BRAND */}
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center font-black text-white text-lg shadow-md">
            L
          </div>
          <div>
            <h1 className="font-extrabold text-base leading-tight text-white tracking-tight">LuxeStay</h1>
            <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wider">Manager Portal</p>
          </div>
        </div>

        {/* PROPERTY INFO CHIP */}
        <div className="p-4 mx-4 my-3 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1">
          <p className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Managing Property</p>
          <p className="font-extrabold text-sm text-white truncate">{hotelName || 'My Hotel'}</p>
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] text-emerald-300 font-bold">System Online & Active</span>
          </div>
        </div>

        {/* NAVIGATION LINKS WITH LIVE COUNTER BADGES */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/manager' && pathname?.startsWith(item.href))
            const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavClick(item, e)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3 truncate">
                  <span className="shrink-0">{renderNavIcon(item.icon)}</span>
                  <span className="truncate">{item.label}</span>
                </div>

                {badgeCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 shrink-0 shadow-xs">
                    {badgeCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* USER & LOGOUT */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-amber-500 text-white font-black flex items-center justify-center text-sm shadow-sm">
              {managerName?.charAt(0)?.toUpperCase() || 'M'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{managerName || 'Manager'}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold">Hotel Manager</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-300 text-xs font-bold transition-all border border-slate-700 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 ml-64 min-h-screen flex flex-col">
        {/* TOP HEADER BAR */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-8 py-3.5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">Hotel Administration</span>
            <h2 className="text-base font-extrabold text-slate-900 leading-tight truncate max-w-md">
              {hotelName}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {/* SMALL MESSAGE ICON BUTTON */}
            <button
              type="button"
              onClick={() => {
                setShowMessagesModal(true)
                loadStaffMessages()
              }}
              title="Front Desk Inquiries & Messages"
              className="relative w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              {pendingMessagesCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white rounded-full text-[9px] font-black flex items-center justify-center border-2 border-white animate-pulse">
                  {pendingMessagesCount}
                </span>
              )}
            </button>

            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
            >
              <span>Guest Site</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>

            <Link
              href="/manager/profile"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 text-xs font-bold transition-all"
              title="Account Settings"
            >
              ⚙️
            </Link>
          </div>
        </header>

        {/* BODY CHILDREN */}
        <main className="flex-1 p-6 md:p-8">
          {children}
        </main>
      </div>

      {/* FRONT DESK REASON NOTICE MODAL */}
      {frontDeskNotice.show && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 flex items-center justify-center font-bold text-xl">
                  ℹ️
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                    Front Desk Access Notice
                  </span>
                  <h3 className="font-extrabold text-base text-slate-900 mt-1">
                    Front Desk Staff Status
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFrontDeskNotice({ ...frontDeskNotice, show: false })}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <h4 className="font-bold text-slate-900 text-sm">{frontDeskNotice.title}</h4>
              <p className="text-slate-600 leading-relaxed font-medium">
                {frontDeskNotice.reason}
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFrontDeskNotice({ ...frontDeskNotice, show: false })}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Dismiss
              </button>

              <Link
                href="/manager/receptionists"
                onClick={() => setFrontDeskNotice({ ...frontDeskNotice, show: false })}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all"
              >
                {frontDeskNotice.type === 'pending_approval' ? 'Review & Approve Receptionist ➔' : '+ Manage Receptionist Staff ➔'}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* QUICK STAFF MESSAGES SLIDEOVER MODAL */}
      {showMessagesModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-xl w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-900 border border-indigo-200 flex items-center justify-center font-bold text-xl">
                  💬
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200">
                    Front Desk Messages
                  </span>
                  <h3 className="font-extrabold text-lg text-slate-900 mt-0.5">Staff Communication</h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMessagesModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Navigation Tabs Bar */}
            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => setMsgTab('inbox')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  msgTab === 'inbox' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📥 Inbox ({staffMessages.filter((m) => m.senderRole !== 'hotel_manager').length})
              </button>
              <button
                type="button"
                onClick={() => setMsgTab('sent')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  msgTab === 'sent' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📤 Sent ({staffMessages.filter((m) => m.senderRole === 'hotel_manager').length})
              </button>
              <button
                type="button"
                onClick={() => setMsgTab('compose')}
                className={`py-2 px-3 rounded-xl transition-all ${
                  msgTab === 'compose' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-200 text-indigo-900 hover:bg-indigo-50'
                }`}
              >
                ➕ New Message
              </button>
            </div>

            {/* TAB 1 & 2: INBOX OR SENT CHAT MESSAGES */}
            {msgTab !== 'compose' && (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {(() => {
                  const targetList =
                    msgTab === 'inbox'
                      ? staffMessages.filter((m) => m.senderRole !== 'hotel_manager')
                      : staffMessages.filter((m) => m.senderRole === 'hotel_manager')

                  if (targetList.length === 0) {
                    return (
                      <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs italic">
                        {msgTab === 'inbox' ? 'No incoming messages in your inbox.' : 'No sent messages recorded.'}
                      </div>
                    )
                  }

                  return targetList.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs hover:border-indigo-300 transition-all text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center">
                            {msg.senderName ? msg.senderName[0]?.toUpperCase() : 'S'}
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-900 text-xs block">{msg.senderName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                            msg.status === 'resolved' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {msg.status}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
                        <h4 className="font-extrabold text-slate-900 text-xs">{msg.subject}</h4>
                        <p className="text-slate-700 font-medium">{msg.message}</p>
                      </div>

                      {msg.reply && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] space-y-0.5">
                          <span className="font-bold text-emerald-900 text-[10px] block">Response / Reply:</span>
                          <p className="text-emerald-950 font-bold italic">"{msg.reply}"</p>
                        </div>
                      )}

                      {/* Quick Reply Box */}
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Type reply..."
                            value={replyInput[msg.id] || ''}
                            onChange={(e) => setReplyInput({ ...replyInput, [msg.id]: e.target.value })}
                            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:border-indigo-500 font-medium"
                          />
                          <button
                            type="button"
                            disabled={replyingId === msg.id || !replyInput[msg.id]?.trim()}
                            onClick={() => handleReplyStaffMessage(msg.id)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer disabled:opacity-40"
                          >
                            {replyingId === msg.id ? 'Sending...' : 'Reply'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                })()}
              </div>
            )}

            {/* TAB 3: COMPOSE NEW MESSAGE FORM */}
            {msgTab === 'compose' && (
              <form onSubmit={handleSendNewManagerMessage} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 text-xs">
                <h4 className="font-extrabold text-slate-900 text-sm">Compose Direct Message to Staff</h4>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Send Message To *</label>
                  <input
                    type="text"
                    list="receptionist-staff-list"
                    placeholder="Type receptionist name, email, or select from list..."
                    value={targetRecipient}
                    onChange={(e) => setTargetRecipient(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none focus:border-indigo-500 text-slate-900"
                  />
                  <datalist id="receptionist-staff-list">
                    <option value="All Front Desk Receptionists" />
                    {receptionistList.map((rec) => (
                      <option key={rec.id} value={`${rec.firstName} ${rec.lastName} (${rec.email})`} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Subject Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP Guest Arrival / Room Maintenance Priority"
                    value={newMsgSubject}
                    onChange={(e) => setNewMsgSubject(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Message Content *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write message for front desk receptionist staff..."
                    value={newMsgContent}
                    onChange={(e) => setNewMsgContent(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs outline-none font-medium focus:border-indigo-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMsgTab('inbox')}
                    className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingNewMsg}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {sendingNewMsg ? 'Sending...' : 'Send Message ➔'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
