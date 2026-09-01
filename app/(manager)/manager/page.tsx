"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import HotelBuilding2D from '@/components/manager/HotelBuilding2D'
import ImageUpload from '@/components/ui/ImageUpload'
import { formatPrice } from '@/lib/utils/currency'

interface ManagerStats {
  hotelId?: number
  registrationId?: number
  hotelName: string
  hotelCity?: string
  hotelCountry?: string
  imageUrl?: string
  status: string
  totalRooms: number
  availableRooms: number
  occupiedRooms: number
  maintenanceRooms?: number
  maintenanceRoomsList?: any[]
  totalBookings: number
  pendingBookings: number
  confirmedBookings: number
  totalRevenue: number
  diningRevenue?: number
  totalExpenses?: number
  netOperatingIncome?: number
  occupancyRate: number
  averageDailyRate?: number
  roomTypesCount?: number
  pendingDiscountsCount?: number
  pendingReceptionistsCount?: number
  pendingFoodOrdersCount?: number
}

interface FoodOrder {
  id: number
  guestName: string
  guestEmail: string
  guestPhone?: string
  roomNumber?: string
  items: any
  totalAmount: number
  isFreeOrder: boolean
  orderedByRole: string
  status: string
  instructions?: string
  createdAt?: string
}

export default function ManagerDashboard() {
  const [stats, setStats] = useState<ManagerStats | null>(null)
  const [foodOrders, setFoodOrders] = useState<FoodOrder[]>([])
  const [foodFilter, setFoodFilter] = useState<'all' | 'pending' | 'preparing' | 'delivered'>('all')
  const [loading, setLoading] = useState(true)
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null)
  const [receptionists, setReceptionists] = useState<any[]>([])
  const [processingReceptionistId, setProcessingReceptionistId] = useState<number | null>(null)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)

  // Staff Messages / Receptionist Queries
  const [staffMessages, setStaffMessages] = useState<any[]>([])
  const [replyInput, setReplyInput] = useState<{ [id: number]: string }>({})
  const [replyingId, setReplyingId] = useState<number | null>(null)

  // Direct Add Receptionist Form State
  const [showAddReceptionistModal, setShowAddReceptionistModal] = useState(false)
  const [newRecForm, setNewRecForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: 'Password123!',
  })
  const [addingRec, setAddingRec] = useState(false)
  const [recError, setRecError] = useState('')
  const [recSuccess, setRecSuccess] = useState('')

  // Discount Requests State & Decision Modal
  const [discountRequests, setDiscountRequests] = useState<any[]>([])
  const [selectedDiscountReq, setSelectedDiscountReq] = useState<any | null>(null)
  const [customDiscountPercentage, setCustomDiscountPercentage] = useState('15')
  const [processingDiscount, setProcessingDiscount] = useState(false)

  // Appeal Claim State for Removed Hotels
  const [showAppealModal, setShowAppealModal] = useState(false)
  const [appealReason, setAppealReason] = useState('')
  const [claimFileUrl, setClaimFileUrl] = useState('')
  const [submittingAppeal, setSubmittingAppeal] = useState(false)
  const [appealSuccessMsg, setAppealSuccessMsg] = useState('')
  const [appealErrorMsg, setAppealErrorMsg] = useState('')

  // Reminder State for Pending Approval Reclaim
  const [sendingReminder, setSendingReminder] = useState(false)

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 4000)
  }

  async function handleSendReminder() {
    setSendingReminder(true)
    try {
      const res = await fetch('/api/manager/appeal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          registrationId: stats?.registrationId,
          hotelId: stats?.hotelId,
          isReminder: true,
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Approval reminder re-sent to System Administrator!')
      } else {
        showToast('error', data.error || 'Failed to send reminder.')
      }
    } catch {
      showToast('error', 'Error sending approval reminder.')
    } finally {
      setSendingReminder(false)
    }
  }

  async function handleFileAppealClaim(e?: React.FormEvent) {
    if (e) e.preventDefault()
    setSubmittingAppeal(true)
    setAppealErrorMsg('')
    setAppealSuccessMsg('')

    try {
      const res = await fetch('/api/manager/appeal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          registrationId: stats?.registrationId,
          hotelId: stats?.hotelId,
          appealReason,
          claimFileUrl,
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Appeal claim submitted successfully!')
        setTimeout(() => {
          setShowAppealModal(false)
          fetchStats()
        }, 2000)
      } else {
        setAppealErrorMsg(data.error || 'Failed to submit appeal claim.')
      }
    } catch {
      setAppealErrorMsg('Error submitting appeal claim.')
    } finally {
      setSubmittingAppeal(false)
    }
  }

  useEffect(() => {
    fetchStats()
    fetchFoodOrders()
    fetchReceptionists()
    fetchDiscountRequests()
    fetchStaffMessages()
  }, [])

  async function fetchStaffMessages() {
    try {
      const res = await fetch('/api/manager/messages', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setStaffMessages(data.data)
      }
    } catch (err) {
      console.error('Error fetching staff messages:', err)
    }
  }

  async function handleReplyStaffMessage(messageId: number) {
    const text = replyInput[messageId]
    if (!text || !text.trim()) return

    setReplyingId(messageId)
    try {
      const res = await fetch('/api/manager/messages', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ messageId, reply: text.trim(), status: 'resolved' }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', 'Response dispatched to front desk staff!')
        setReplyInput((prev) => ({ ...prev, [messageId]: '' }))
        await fetchStaffMessages()
      } else {
        showToast('error', data.error || 'Failed to dispatch response')
      }
    } catch {
      showToast('error', 'Error replying to staff query')
    } finally {
      setReplyingId(null)
    }
  }

  async function fetchDiscountRequests() {
    try {
      const res = await fetch('/api/manager/discounts', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.discountRequests)) {
        setDiscountRequests(data.discountRequests)
      }
    } catch (err) {
      console.error('Error fetching discount requests:', err)
    }
  }

  async function handleProcessDiscountDecision(action: 'approve' | 'reject') {
    if (!selectedDiscountReq) return
    setProcessingDiscount(true)
    try {
      const res = await fetch('/api/manager/discounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          bookingId: selectedDiscountReq.bookingId,
          action,
          customPercentage: Number(customDiscountPercentage) || selectedDiscountReq.requestedPercentage || 15,
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Discount decision recorded!')
        setSelectedDiscountReq(null)
        await fetchDiscountRequests()
        await fetchStats()
      } else {
        showToast('error', data.error || 'Failed to process discount request')
      }
    } catch {
      showToast('error', 'Error processing discount action')
    } finally {
      setProcessingDiscount(false)
    }
  }

  async function handleAddReceptionistDirectly(e: React.FormEvent) {
    e.preventDefault()
    setAddingRec(true)
    setRecError('')
    setRecSuccess('')

    try {
      const res = await fetch('/api/manager/receptionists', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(newRecForm),
      })
      const data = await res.json()

      if (data.success) {
        showToast('success', data.message || 'Receptionist staff created and approved!')
        setNewRecForm({ firstName: '', lastName: '', email: '', phone: '', password: 'Password123!' })
        await fetchReceptionists()
        setTimeout(() => setShowAddReceptionistModal(false), 1200)
      } else {
        setRecError(data.error || 'Failed to add receptionist')
      }
    } catch {
      setRecError('Error creating receptionist')
    } finally {
      setAddingRec(false)
    }
  }

  async function fetchReceptionists() {
    try {
      const res = await fetch('/api/manager/receptionists', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.receptionists)) {
        setReceptionists(data.receptionists)
      }
    } catch (err) {
      console.error('Error fetching receptionists:', err)
    }
  }

  async function handleReceptionistAction(receptionistId: number, action: 'approve' | 'reject') {
    setProcessingReceptionistId(receptionistId)
    try {
      const res = await fetch('/api/manager/receptionists', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ receptionistId, action }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Receptionist status updated!')
        await fetchReceptionists()
        await fetchStats()
      } else {
        showToast('error', data.error || 'Failed to update receptionist status')
      }
    } catch {
      showToast('error', 'Error updating receptionist')
    } finally {
      setProcessingReceptionistId(null)
    }
  }

  async function fetchStats() {
    try {
      const res = await fetch('/api/manager/stats', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        setStats(data.data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchFoodOrders() {
    try {
      const res = await fetch('/api/food-orders', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setFoodOrders(data.data)
      }
    } catch (err) {
      console.error('Error loading food orders:', err)
    }
  }

  async function updateOrderStatus(orderId: number, nextStatus: string) {
    setUpdatingOrderId(orderId)
    try {
      const res = await fetch('/api/food-orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ orderId, status: nextStatus }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `Order #${orderId} marked as ${nextStatus.toUpperCase()}!`)
        setFoodOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        )
      }
    } catch (err) {
      console.error('Error updating order:', err)
      showToast('error', 'Failed to update order status')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] bg-white rounded-3xl border border-slate-200 shadow-sm font-sans p-8">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 font-bold text-xs uppercase tracking-widest">
          Loading Manager Executive Controls...
        </p>
      </div>
    )
  }

  const hotelName = stats?.hotelName || 'My Hotel Property'
  const hotelLocation = stats?.hotelCity ? `${stats.hotelCity}, ${stats.hotelCountry || 'Pakistan'}` : 'Islamabad, Pakistan'
  const occupancy = stats?.occupancyRate || 0
  const grossRevenue = stats?.totalRevenue || 0
  const diningRevenue = stats?.diningRevenue || 0
  const totalExpenses = stats?.totalExpenses || 0
  const netIncome = stats?.netOperatingIncome ?? (grossRevenue + diningRevenue - totalExpenses)

  const filteredFoodOrders = foodOrders.filter((order) => {
    if (foodFilter === 'all') return true
    return order.status === foodFilter
  })

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 animate-bounce">
          <div className={`px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2.5 border ${
            toastMessage.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-500'
              : toastMessage.type === 'error'
              ? 'bg-rose-900 text-white border-rose-500'
              : 'bg-slate-900 text-white border-slate-700'
          }`}>
            <span>{toastMessage.type === 'success' ? '✓' : 'ℹ️'}</span>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* PENDING ADMIN APPROVAL BANNER */}
      {stats?.status === 'pending' && (
        <div className="p-6 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-3xl space-y-3 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-200 text-amber-950 flex items-center justify-center text-2xl font-bold shrink-0">
                ⏳
              </div>
              <div>
                <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-200 text-amber-950 border border-amber-300">
                  Pending Admin Approval
                </span>
                <h3 className="text-lg font-extrabold text-amber-950 mt-1">
                  Registration for "{hotelName}" is Under Admin Review
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSendReminder}
              disabled={sendingReminder}
              className="px-4 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 self-start sm:self-center"
            >
              <span>{sendingReminder ? 'Sending...' : '🔔 Reclaim & Resend Reminder to Admin'}</span>
            </button>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed font-medium">
            An approval request has been sent to the System Administrator. As soon as the Admin approves your property, you will receive an automated confirmation email and your hotel will be open for guest reservations.
          </p>
        </div>
      )}

      {/* PROPERTY HERO CARD & EXECUTIVE SHORTCUTS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Property Active
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500 font-bold">📍 {hotelLocation}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {hotelName}
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm max-w-2xl leading-relaxed font-medium">
            Executive Property Management Portal. Review 2D floor plans, inspect live occupancy, process special discounts, manage staff, and audit financial performance.
          </p>
        </div>

        {/* QUICK SHORTCUTS TOOLBAR */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/manager/history"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold uppercase tracking-wider shadow-md transition-all flex items-center gap-1.5"
          >
            <span>📅 Hotel Reservations Details</span>
          </Link>
          <Link
            href="/manager/building"
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all flex items-center gap-1.5"
          >
            <span>🏢 2D Floor Plan</span>
          </Link>
          <Link
            href="/manager/rooms"
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold uppercase tracking-wider transition-all"
          >
            <span>Room Units</span>
          </Link>
          <Link
            href="/manager/expenses"
            className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold uppercase tracking-wider transition-all"
          >
            <span>💵 Expenses</span>
          </Link>
        </div>
      </div>

      {/* EXECUTIVE FINANCIAL INTELLIGENCE SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* GROSS BOOKINGS REVENUE */}
        <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-lg border border-slate-800 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block">
            Gross Bookings Revenue
          </span>
          <p className="text-2xl font-black text-white">PKR {grossRevenue.toLocaleString()}</p>
          <span className="text-[11px] text-slate-400 font-medium block">
            {stats?.totalBookings || 0} Total Guest Reservations
          </span>
        </div>

        {/* DINING & ROOM SERVICE SALES */}
        <div className="bg-white p-5 rounded-3xl shadow-xs border border-slate-200 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-800 block">
            In-Room Dining Sales
          </span>
          <p className="text-2xl font-black text-amber-900">PKR {diningRevenue.toLocaleString()}</p>
          <span className="text-[11px] text-slate-500 font-medium block">
            {foodOrders.length} Room Service Orders
          </span>
        </div>

        {/* OPERATIONAL EXPENSES */}
        <div className="bg-white p-5 rounded-3xl shadow-xs border border-slate-200 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-800 block">
            Operational Expenses
          </span>
          <p className="text-2xl font-black text-rose-900">PKR {totalExpenses.toLocaleString()}</p>
          <span className="text-[11px] text-slate-500 font-medium block">
            Utilities, Payroll & Supplies
          </span>
        </div>

        {/* NET OPERATING INCOME (NOI) */}
        <div className={`p-5 rounded-3xl shadow-lg border space-y-1 ${
          netIncome >= 0
            ? 'bg-emerald-950 text-emerald-100 border-emerald-700'
            : 'bg-rose-950 text-rose-100 border-rose-700'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 block">
              Net Operating Income
            </span>
            <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 uppercase">
              {netIncome >= 0 ? '+ PROFIT' : '- DEFICIT'}
            </span>
          </div>
          <p className="text-2xl font-black text-white">PKR {netIncome.toLocaleString()}</p>
          <span className="text-[11px] text-slate-300 font-medium block">
            {occupancy}% Occupancy • ADR: PKR {(stats?.averageDailyRate || 0).toLocaleString()}
          </span>
        </div>
      </div>

      {/* ROOM OCCUPANCY & UNIT METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">🟢 Vacant Ready</span>
          <p className="text-3xl font-extrabold text-emerald-800">{stats?.availableRooms || 0}</p>
          <span className="text-[11px] text-slate-500 font-medium">Ready for immediate check-in</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-800">🔴 Occupied</span>
          <p className="text-3xl font-extrabold text-rose-800">{stats?.occupiedRooms || 0}</p>
          <span className="text-[11px] text-slate-500 font-medium">{occupancy}% Current Occupancy</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">🟡 Maintenance</span>
          <p className="text-3xl font-extrabold text-amber-800">{stats?.maintenanceRooms || 0}</p>
          <span className="text-[11px] text-slate-500 font-medium">Under service / repair</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Total Units</span>
          <p className="text-3xl font-extrabold text-slate-900">{stats?.totalRooms || 0}</p>
          <span className="text-[11px] text-slate-500 font-medium">{stats?.roomTypesCount || 0} Suite Tiers</span>
        </div>
      </div>

      {/* SPECIAL MANAGER DISCOUNT REQUESTS SECTION */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 flex items-center justify-center font-bold text-xl">
              🏷️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900">Pending Special Discount Requests</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-900 border border-amber-300">
                  {discountRequests.filter((d) => d.discountStatus === 'pending').length} Pending
                </span>
              </div>
              <p className="text-xs text-slate-500">Review guest requests for room rate discounts before approving.</p>
            </div>
          </div>
        </div>

        {discountRequests.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs bg-slate-50 rounded-2xl border border-slate-200">
            No special discount requests currently pending for your property.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {discountRequests.map((req) => (
              <div
                key={req.bookingId}
                className={`p-5 rounded-2xl border transition-all text-xs space-y-3 ${
                  req.discountStatus === 'approved'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : req.discountStatus === 'rejected'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                    : 'bg-amber-50/70 border-amber-300 text-amber-950'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-200 px-2 py-0.5 rounded">
                      Booking #{req.bookingId}
                    </span>
                    <h4 className="font-extrabold text-base text-slate-900 mt-1">{req.guestName}</h4>
                    <p className="text-slate-600">{req.guestEmail}</p>
                    <p className="text-emerald-800 font-bold mt-1">
                      Room #{req.roomNumber} ({req.roomTypeName})
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-black text-amber-900 block">{req.requestedPercentage}% OFF</span>
                    <span className="text-xs text-slate-500 line-through block">PKR {req.totalAmount.toLocaleString()}</span>
                    <span className="text-xs font-black text-emerald-800 block">
                      ➔ PKR {Math.round(req.totalAmount * (1 - req.requestedPercentage / 100)).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-black/5">
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">Guest Request Reason:</span>
                  <span className="text-slate-800 italic font-medium">"{req.discountReason}"</span>
                </div>

                <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase">
                    Status: <strong>{req.discountStatus}</strong>
                  </span>

                  {req.discountStatus === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDiscountReq(req)
                        setCustomDiscountPercentage(String(req.requestedPercentage || 15))
                      }}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold uppercase transition-all shadow-xs cursor-pointer"
                    >
                      ⚖️ Decide Discount Amount
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-emerald-800">
                      ✓ {req.discountStatus === 'approved' ? 'Discount Applied' : 'Declined'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FRONT DESK RECEPTIONISTS SECTION */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xl">
              🛎️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-white">Front Desk Staff</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {receptionists.filter((r) => r.receptionistStatus === 'approved').length} Active Staff
                </span>
              </div>
              <p className="text-xs text-slate-400">Add front desk staff directly or approve applicants for your property.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAddReceptionistModal(true)
              setRecError('')
              setRecSuccess('')
            }}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center gap-1.5 self-start sm:self-center"
          >
            <span>➕ Add Receptionist Directly</span>
          </button>
        </div>

        {receptionists.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs">
            No receptionists added yet. Click "Add Receptionist Directly" to assign front desk staff.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {receptionists.map((rec) => (
              <div
                key={rec.id}
                className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        rec.receptionistStatus === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : rec.receptionistStatus === 'pending'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      ● {rec.receptionistStatus}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(rec.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h4 className="font-bold text-base text-white">{rec.firstName} {rec.lastName}</h4>
                  <p className="text-slate-400 font-mono">{rec.email}</p>
                  {rec.phone && <p className="text-slate-400">📞 {rec.phone}</p>}
                </div>

                <div className="pt-2 border-t border-slate-800 flex gap-2">
                  {rec.receptionistStatus === 'pending' ? (
                    <>
                      <button
                        type="button"
                        disabled={processingReceptionistId === rec.id}
                        onClick={() => handleReceptionistAction(rec.id, 'approve')}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase transition-all shadow-md cursor-pointer"
                      >
                        {processingReceptionistId === rec.id ? 'Approving...' : '✓ Approve'}
                      </button>
                      <button
                        type="button"
                        disabled={processingReceptionistId === rec.id}
                        onClick={() => handleReceptionistAction(rec.id, 'reject')}
                        className="px-3 py-2 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                      >
                        ✕ Reject
                      </button>
                    </>
                  ) : rec.receptionistStatus === 'approved' ? (
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                      <span>✓ Approved Staff Member</span>
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-rose-400">Application Rejected</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FRONT DESK RECEPTIONIST QUERIES & DIRECT MESSAGES */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-900 border border-indigo-200 flex items-center justify-center font-bold text-xl">
              💬
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900">Front Desk Queries & Staff Inquiries</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-900 border border-indigo-200">
                  {staffMessages.filter((m) => m.status === 'pending').length} Pending Action
                </span>
              </div>
              <p className="text-xs text-slate-500">Live incoming questions, maintenance alerts, and shift notes from your front desk receptionists.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchStaffMessages}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
          >
            ↻ Refresh Queries
          </button>
        </div>

        {staffMessages.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
            No inquiries or escalation messages submitted by front desk staff yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {staffMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-5 rounded-2xl border transition-all text-xs space-y-3 ${
                  msg.status === 'resolved'
                    ? 'bg-slate-50 border-slate-200 text-slate-800'
                    : 'bg-indigo-50/50 border-indigo-200 text-indigo-950 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-200">
                      {msg.category}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-900 mt-1">{msg.subject}</h4>
                    <p className="text-[11px] text-slate-500">
                      From: <strong>{msg.senderName}</strong> ({msg.senderEmail}) • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                    msg.status === 'resolved'
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    ● {msg.status}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200/80">
                  <p className="text-slate-800 font-medium leading-relaxed italic">"{msg.message}"</p>
                </div>

                {/* REPLY DISPLAY IF ALREADY REPLIED */}
                {msg.reply && (
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] space-y-0.5">
                    <span className="text-emerald-900 font-bold uppercase text-[10px] block">Your Response Sent:</span>
                    <p className="text-emerald-950 font-medium">"{msg.reply}"</p>
                  </div>
                )}

                {/* REPLY INPUT IF PENDING */}
                {msg.status === 'pending' && (
                  <div className="pt-2 border-t border-black/5 space-y-2">
                    <input
                      type="text"
                      placeholder="Type quick reply / instructions to receptionist..."
                      value={replyInput[msg.id] || ''}
                      onChange={(e) => setReplyInput({ ...replyInput, [msg.id]: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={replyingId === msg.id || !replyInput[msg.id]?.trim()}
                        onClick={() => handleReplyStaffMessage(msg.id)}
                        className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase shadow-xs transition-all cursor-pointer disabled:opacity-40"
                      >
                        {replyingId === msg.id ? 'Sending...' : 'Send Reply ➔'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* IN-ROOM DINING & LIVE FOOD ORDERS TRACKER */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 flex items-center justify-center font-bold text-xl">
              🍽️
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                In-Room Dining & Room Service Orders
              </h2>
              <p className="text-xs text-slate-500">Live incoming room service orders placed by guests.</p>
            </div>
          </div>

          {/* FOOD FILTER TABS */}
          <div className="flex items-center gap-2">
            {(['all', 'pending', 'preparing', 'delivered'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFoodFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  foodFilter === tab
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredFoodOrders.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
            <p className="font-bold text-slate-700">No {foodFilter !== 'all' ? foodFilter : ''} Dining Orders Found</p>
            <p className="text-slate-400 mt-0.5">Orders placed from the guest and hotel dining menu will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFoodOrders.map((order) => {
              const itemsList = Array.isArray(order.items) ? order.items : []

              return (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-emerald-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white shadow-xs"
                >
                  <div className="space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">
                        Order #{order.id}
                      </span>
                      {order.roomNumber && (
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-extrabold">
                          🚪 Room #{order.roomNumber}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          order.status === 'delivered'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : order.status === 'preparing'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : order.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-900 border border-rose-300'
                            : 'bg-blue-100 text-blue-900 border border-blue-300'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p className="text-slate-600">
                      <strong>Guest:</strong> {order.guestName} ({order.guestEmail}) {order.guestPhone ? `· 📞 ${order.guestPhone}` : ''}
                    </p>

                    <div className="text-slate-500 flex flex-wrap gap-2 pt-0.5">
                      <span className="font-bold text-slate-700">Dishes:</span>
                      {itemsList.map((it: any, i: number) => (
                        <span key={i} className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md text-[11px] font-medium">
                          {it.quantity}x {it.name} ({formatPrice(it.price * (it.quantity || 1))})
                        </span>
                      ))}
                    </div>

                    {order.instructions && (
                      <p className="text-[11px] text-amber-900 italic bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                        Instructions: "{order.instructions}"
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col md:items-end gap-2 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Total Bill</span>
                      <p className="text-base sm:text-lg font-black text-slate-900">
                        {order.isFreeOrder ? 'PKR 0 (Free)' : formatPrice(order.totalAmount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'preparing')}
                          className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          Mark Preparing
                        </button>
                      )}
                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'delivered')}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          ✓ Mark Delivered
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 2D BUILDING VISUALIZATION SECTION */}
      <section className="space-y-4">
        <HotelBuilding2D />
      </section>

      {/* ADD RECEPTIONIST MODAL */}
      {showAddReceptionistModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                  Front Desk Staff
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 mt-1">Add Receptionist Directly</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddReceptionistModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {recError && (
              <div className="p-3 bg-rose-100 border border-rose-300 text-rose-900 text-xs rounded-xl font-bold">
                {recError}
              </div>
            )}

            {recSuccess && (
              <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs rounded-xl font-bold">
                {recSuccess}
              </div>
            )}

            <form onSubmit={handleAddReceptionistDirectly} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah"
                    value={newRecForm.firstName}
                    onChange={(e) => setNewRecForm({ ...newRecForm, firstName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jenkins"
                    value={newRecForm.lastName}
                    onChange={(e) => setNewRecForm({ ...newRecForm, lastName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="receptionist@luxestay.com"
                  value={newRecForm.email}
                  onChange={(e) => setNewRecForm({ ...newRecForm, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="+92 300 9988776"
                  value={newRecForm.phone}
                  onChange={(e) => setNewRecForm({ ...newRecForm, phone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Account Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Password for login..."
                  value={newRecForm.password}
                  onChange={(e) => setNewRecForm({ ...newRecForm, password: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddReceptionistModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingRec}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
                >
                  {addingRec ? 'Adding...' : 'Add Receptionist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGER DISCOUNT DECISION MODAL */}
      {selectedDiscountReq && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center justify-center text-2xl font-bold shrink-0">
                  🏷️
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                    Manager Discount Approval
                  </span>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900 mt-1">
                    Review Guest Discount Request
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDiscountReq(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Guest Name:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedDiscountReq.guestName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Room Unit:</span>
                  <span className="font-bold text-slate-900 text-sm">Room #{selectedDiscountReq.roomNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Original Total:</span>
                  <span className="font-black text-slate-900">PKR {selectedDiscountReq.totalAmount.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Requested Discount:</span>
                  <span className="font-black text-amber-800">{selectedDiscountReq.requestedPercentage}% OFF</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Guest Reason / Request Note:</span>
                <p className="font-medium text-slate-800 italic mt-0.5">"{selectedDiscountReq.discountReason}"</p>
              </div>
            </div>

            {/* MANAGER DISCOUNT INPUT */}
            <div className="space-y-2 p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200">
              <label className="block text-xs font-bold text-emerald-950 uppercase tracking-wider">
                Manager Approved Discount Percentage (%) *
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={customDiscountPercentage}
                  onChange={(e) => setCustomDiscountPercentage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm font-extrabold text-slate-900 outline-none shadow-xs"
                  placeholder="e.g. 15, 20, 25"
                />
                <span className="text-sm font-black text-emerald-900 shrink-0">% OFF</span>
              </div>
              <p className="text-[11px] text-emerald-900 font-medium">
                New Total Preview: <strong>PKR {Math.round(selectedDiscountReq.totalAmount * (1 - (Number(customDiscountPercentage) || 0) / 100)).toLocaleString()}</strong>
              </p>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedDiscountReq(null)}
                disabled={processingDiscount}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => handleProcessDiscountDecision('reject')}
                disabled={processingDiscount}
                className="px-4 py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                ✕ Decline Request
              </button>

              <button
                type="button"
                onClick={() => handleProcessDiscountDecision('approve')}
                disabled={processingDiscount}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
              >
                {processingDiscount ? 'Processing...' : '✓ Approve & Apply Discount'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}