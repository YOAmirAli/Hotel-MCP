"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import HotelBuilding2D from '@/components/manager/HotelBuilding2D'
import { formatPrice } from '@/lib/utils/currency'

interface ManagerStats {
  hotelId?: number
  hotelName: string
  hotelCity?: string
  hotelCountry?: string
  imageUrl?: string
  status: string
  totalRooms: number
  availableRooms: number
  occupiedRooms: number
  totalBookings: number
  pendingBookings: number
  confirmedBookings: number
  totalRevenue: number
  occupancyRate: number
  roomTypesCount?: number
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
}

export default function ManagerDashboard() {
  const [stats, setStats] = useState<ManagerStats | null>(null)
  const [foodOrders, setFoodOrders] = useState<FoodOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null)
  const [receptionists, setReceptionists] = useState<any[]>([])
  const [processingReceptionistId, setProcessingReceptionistId] = useState<number | null>(null)

  // Direct Add Receptionist Form State
  const [showAddReceptionistModal, setShowAddReceptionistModal] = useState(false)
  const [newRecForm, setNewRecForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  })
  const [addingRec, setAddingRec] = useState(false)
  const [recError, setRecError] = useState('')
  const [recSuccess, setRecSuccess] = useState('')

  useEffect(() => {
    fetchStats()
    fetchFoodOrders()
    fetchReceptionists()
  }, [])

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
        setRecSuccess(data.message || 'Receptionist added successfully!')
        setNewRecForm({ firstName: '', lastName: '', email: '', phone: '', password: '' })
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
        await fetchReceptionists()
      } else {
        alert(data.error || 'Failed to update receptionist status')
      }
    } catch {
      alert('Error updating receptionist')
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
      console.error(error)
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
        setFoodOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        )
      }
    } catch (err) {
      console.error('Error updating order:', err)
    } finally {
      setUpdatingOrderId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white rounded-[2.5rem] border border-slate-200 shadow-sm">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-emerald-600 rounded-full animate-spin mb-3" />
        <p className="text-slate-500 font-medium text-xs">Loading Manager Dashboard & Property Controls...</p>
      </div>
    )
  }

  const hotelName = stats?.hotelName || 'My Hotel Property'
  const hotelLocation = stats?.hotelCity ? `${stats.hotelCity}, ${stats.hotelCountry || 'Pakistan'}` : 'Location Set'
  const occupancy = stats?.occupancyRate || 0

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* PROPERTY HERO CARD */}
      <div className="bg-white rounded-[2.5rem] p-6 md:p-8 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Property Active
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500 font-semibold">📍 {hotelLocation}</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold font-serif-title text-slate-900 leading-tight">
            {hotelName}
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Welcome to your Property Management Dashboard. Inspect real-time 2D floor plans, update room statuses, manage incoming in-room dining orders, and configure hotel services.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/manager/hotel-profile"
            className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all flex items-center gap-2"
          >
            <span>Edit Hotel & Services</span>
            <span>➔</span>
          </Link>
          <Link
            href="/manager/rooms"
            className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5"
          >
            <span>Room Inventory</span>
          </Link>
        </div>
      </div>

      {/* RECEPTIONIST STAFF MANAGEMENT SECTION (MAX 3 PER HOTEL) */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-[2.5rem] p-6 md:p-8 border border-slate-700 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xl">
              🛎️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-white">Front Desk Receptionists</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {receptionists.filter((r) => r.receptionistStatus === 'approved').length} / 3 Max Limit
                </span>
              </div>
              <p className="text-xs text-slate-400">Add front desk receptionists directly or approve self-registered applicants (Max 3 per hotel).</p>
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
                className="bg-slate-950/80 p-5 rounded-2xl border border-slate-700/80 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1">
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
                  <p className="text-xs text-slate-400 font-mono">{rec.email}</p>
                  {rec.phone && <p className="text-xs text-slate-400">📞 {rec.phone}</p>}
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
                        {processingReceptionistId === rec.id ? 'Approving...' : '✅ Approve'}
                      </button>
                      <button
                        type="button"
                        disabled={processingReceptionistId === rec.id}
                        onClick={() => handleReceptionistAction(rec.id, 'reject')}
                        className="px-3 py-2 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                      >
                        ❌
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

      {/* ADD RECEPTIONIST MODAL */}
      {showAddReceptionistModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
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
                    placeholder="e.g. Tariq"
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
                    placeholder="e.g. Khan"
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
                  placeholder="receptionist@hotel.com"
                  value={newRecForm.email}
                  onChange={(e) => setNewRecForm({ ...newRecForm, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="+92 300 1234567"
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

      {/* KPI METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* VACANT UNITS */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">🟢 Vacant / Available</span>
          <p className="text-3xl font-extrabold text-emerald-700 mt-1">{stats?.availableRooms || 0}</p>
          <span className="text-xs text-slate-500">Ready for booking</span>
        </div>

        {/* OCCUPIED UNITS */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">🔴 Occupied</span>
          <p className="text-3xl font-extrabold text-rose-700 mt-1">{stats?.occupiedRooms || 0}</p>
          <span className="text-xs text-slate-500">{occupancy}% Current Occupancy</span>
        </div>

        {/* MAINTENANCE UNITS */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">🟡 Maintenance</span>
          <p className="text-3xl font-extrabold text-amber-700 mt-1">{(stats as any)?.maintenanceRooms || 0}</p>
          <span className="text-xs text-slate-500 font-medium">Under repair/service</span>
        </div>

        {/* TOTAL ROOMS */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Total Rooms</span>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats?.totalRooms || 0}</p>
          <span className="text-xs text-slate-500 font-medium">{stats?.roomTypesCount || 0} Suite Tiers</span>
        </div>
      </div>

      {/* ROOMS IN MAINTENANCE & NOTES CARD */}
      {(stats as any)?.maintenanceRoomsList && (stats as any).maintenanceRoomsList.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-[2.5rem] p-6 md:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-amber-200 pb-3">
            <h3 className="font-extrabold text-base text-amber-900 flex items-center gap-2">
              <span>🔧 Rooms Currently Under Maintenance</span>
            </h3>
            <span className="px-3 py-1 bg-amber-200 text-amber-900 rounded-full text-xs font-bold">
              {(stats as any).maintenanceRoomsList.length} Units Affected
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {(stats as any).maintenanceRoomsList.map((mRoom: any) => (
              <div key={mRoom.id} className="bg-white p-4 rounded-2xl border border-amber-200 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-amber-900 text-sm">Room #{mRoom.roomNumber}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                    Floor {mRoom.floor}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700">{mRoom.roomTypeName}</p>
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 font-medium italic">
                  💬 "{mRoom.maintenanceNotes}"
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PLATFORM ADMIN SUPPORT & EMERGENCY CARD */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Platform Administration & Support
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-serif-title text-white">
            Need Administrator Assistance or System Help?
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed font-light">
            Contact the platform administration directly regarding account settings, room category extensions, or emergency support.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs pt-1 text-slate-300">
            <span>✉️ <strong className="text-emerald-300">amirayub011@gmail.com</strong></span>
            <span>💬 WhatsApp: <strong className="text-emerald-300">+92 346 5723593</strong></span>
            <span>📍 Diplomatic Enclave, Islamabad</span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="https://wa.me/923465723593?text=Hello%20LuxeStay%20Admin%2C%20I%20am%20a%20Hotel%20Manager%20requesting%20assistance."
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <span>💬 Chat on WhatsApp</span>
          </a>
          <a
            href="mailto:amirayub011@gmail.com?subject=Hotel%20Manager%20Inquiry"
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all border border-slate-700 text-center"
          >
            <span>✉️ Email Admin</span>
          </a>
        </div>
      </div>

      {/* IN-ROOM FOOD ORDERS TRACKER */}
      <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-600">restaurant</span>
              <h2 className="text-lg sm:text-xl font-bold font-serif-title text-slate-900">
                In-Room Dining & Live Food Orders
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live incoming room service orders. Free executive orders and standard guest requests.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchFoodOrders}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all self-start sm:self-center"
          >
            ↻ Refresh Orders
          </button>
        </div>

        {foodOrders.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200/60 text-slate-500 text-xs">
            <span className="material-symbols-outlined text-3xl text-slate-400 mb-1">room_service</span>
            <p className="font-semibold text-slate-700">No In-Room Dining Orders Placed Yet</p>
            <p className="text-slate-400 mt-1">Orders placed from the guest and hotel dining menu will appear here in real-time.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {foodOrders.slice(0, 10).map((order) => {
              const itemsList = Array.isArray(order.items) ? order.items : []

              return (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white shadow-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        Order #{order.id}
                      </span>
                      {order.roomNumber && (
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          🚪 Room #{order.roomNumber}
                        </span>
                      )}
                      {order.isFreeOrder ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                          👑 Executive Privilege (100% Free)
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          Guest Order
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          order.status === 'delivered'
                            ? 'bg-emerald-500 text-white'
                            : order.status === 'preparing'
                            ? 'bg-amber-500 text-white'
                            : order.status === 'cancelled'
                            ? 'bg-rose-500 text-white'
                            : 'bg-blue-500 text-white'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      <strong>Guest:</strong> {order.guestName} ({order.guestEmail}) {order.guestPhone ? `· 📞 ${order.guestPhone}` : ''}
                    </p>

                    <div className="text-xs text-slate-500 flex flex-wrap gap-2 pt-0.5">
                      <span className="font-semibold text-slate-700">Dishes:</span>
                      {itemsList.map((it: any, i: number) => (
                        <span key={i} className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md text-[11px]">
                          {it.quantity}x {it.name} ({formatPrice(it.price * (it.quantity || 1))})
                        </span>
                      ))}
                    </div>

                    {order.instructions && (
                      <p className="text-[11px] text-amber-800 italic bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/50">
                        Note: "{order.instructions}"
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col md:items-end gap-2 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Total Bill</span>
                      <p className="font-serif-title text-base sm:text-lg font-bold text-slate-900">
                        {order.isFreeOrder ? 'PKR 0 (Free)' : formatPrice(order.totalAmount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'preparing')}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                        >
                          Mark Preparing
                        </button>
                      )}
                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'delivered')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                        >
                          ✓ Mark Delivered
                        </button>
                      )}
                      {order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'cancelled')}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 rounded-xl text-xs font-medium transition-all"
                        >
                          Cancel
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
    </div>
  )
}