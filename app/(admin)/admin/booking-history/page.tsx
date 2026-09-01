"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface MasterBookingItem {
  id: number
  hotelId: number
  hotelName: string
  hotelCity: string
  guestName: string
  guestEmail: string
  guestPhone?: string
  roomNumber: string
  roomTypeName: string
  checkIn: string
  checkOut: string
  status: string
  totalAmount: number
  paymentStatus: string
  bookerInfo?: {
    name: string
    email: string
    role: string
    roleName?: string
  }
  checkoutRemarks?: string
  createdAt: string
}

export default function AdminMasterBookingHistoryPage() {
  const [history, setHistory] = useState<MasterBookingItem[]>([])
  const [hotelsList, setHotelsList] = useState<{ id: number; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedHotel, setSelectedHotel] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    fetchAdminHistory()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchAdminHistory() {
    try {
      const res = await fetch('/api/admin/booking-history', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setHistory(data.history || [])
        setHotelsList(data.hotelsList || [])
      }
    } catch (e) {
      console.error('Error fetching admin master history:', e)
      showToast('error', 'Failed to load master booking audit logs')
    } finally {
      setLoading(false)
    }
  }

  const filteredHistory = history.filter((item) => {
    const matchesHotel = selectedHotel === 'all' || item.hotelId === Number(selectedHotel)
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && ['confirmed', 'pending', 'checked_in', 'occupied'].includes(item.status)) ||
      (statusFilter === 'completed' && item.status === 'completed')

    const q = searchQuery.toLowerCase().trim()
    const matchesQuery =
      !q ||
      item.guestName.toLowerCase().includes(q) ||
      item.guestEmail.toLowerCase().includes(q) ||
      item.hotelName.toLowerCase().includes(q) ||
      item.roomNumber.toLowerCase().includes(q) ||
      (item.checkoutRemarks && item.checkoutRemarks.toLowerCase().includes(q))

    return matchesHotel && matchesStatus && matchesQuery
  })

  const totalAuditedSpent = filteredHistory.reduce((sum, i) => sum + i.totalAmount, 0)

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-gray-200 text-center text-gray-500 font-medium">
        <p>Loading master cross-hotel booking history & audit logs...</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl shadow-xl border text-white font-bold text-sm flex items-center gap-2.5 animate-fade-in ${
            toastMessage.type === 'success' ? 'bg-emerald-900 border-emerald-600' : 'bg-rose-900 border-rose-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
            Platform Master Audit
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">
            Master Booking History & Audit Console
          </h1>
          <p className="text-gray-500 text-xs md:text-sm mt-0.5">
            Cross-hotel reservation history audit across all properties in Pakistan.
          </p>
        </div>

        <Link
          href="/admin"
          className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-all self-start md:self-center"
        >
          ← Admin Console
        </Link>
      </div>

      {/* SUMMARY STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Audited Reservations</span>
          <p className="text-2xl md:text-3xl font-black text-slate-900">{filteredHistory.length}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Audited Revenue Volume</span>
          <p className="text-2xl md:text-3xl font-black text-emerald-800">PKR {totalAuditedSpent.toLocaleString()}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Hotels Monitored</span>
          <p className="text-2xl md:text-3xl font-black text-rose-700">{hotelsList.length} Properties</p>
        </div>
      </div>

      {/* FILTER BAR & SEARCH */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-gray-600">Hotel Filter:</span>
            <select
              value={selectedHotel}
              onChange={(e) => setSelectedHotel(e.target.value)}
              className="p-2 bg-gray-50 border border-gray-300 rounded-xl font-bold text-slate-900 outline-none"
            >
              <option value="all">All Hotel Properties ({hotelsList.length})</option>
              {hotelsList.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>

            <span className="font-bold text-gray-600 ml-2">Status:</span>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'active' ? 'bg-red-600 text-white shadow-sm' : 'bg-red-50 text-red-800 hover:bg-red-100'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'completed' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              Completed
            </button>
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Search by hotel, guest or room..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
            />
          </div>
        </div>

        {/* MASTER RECORDS TABLE / CARDS */}
        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center bg-gray-50 rounded-xl border border-gray-200 text-gray-500 text-xs font-medium">
            No master booking records found matching your filters.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((item) => (
              <div key={item.id} className="p-5 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-3 hover:border-slate-400 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 gap-2">
                  <div>
                    <span className="font-black text-lg text-slate-900 block">🏨 {item.hotelName}</span>
                    <span className="text-xs text-slate-500 font-medium">📍 {item.hotelCity} • Suite #{item.roomNumber} ({item.roomTypeName})</span>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Reservation Bill</span>
                    <span className="font-black text-emerald-800 text-base">PKR {item.totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-bold text-slate-500 text-[10px] uppercase block">Guest Information</span>
                    <span className="font-bold text-slate-900 block">👤 {item.guestName}</span>
                    <span className="text-slate-600 block text-[11px]">{item.guestEmail}</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-bold text-slate-500 text-[10px] uppercase block">Stay Dates & Status</span>
                    <span className="font-bold text-slate-900 block">
                      {new Date(item.checkIn).toLocaleDateString()} ➔ {new Date(item.checkOut).toLocaleDateString()}
                    </span>
                    <span
                      className={`inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${
                        ['confirmed', 'pending', 'checked_in', 'occupied'].includes(item.status)
                          ? 'bg-red-100 text-red-900'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-amber-950">
                    <span className="font-bold text-amber-800 text-[10px] uppercase block">Booked By Account</span>
                    <span className="font-bold text-slate-900 block">
                      {item.bookerInfo?.name || 'Online Guest / System'}
                    </span>
                    {item.bookerInfo?.roleName && (
                      <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-extrabold">
                        {item.bookerInfo.roleName}
                      </span>
                    )}
                  </div>
                </div>

                {/* CHECKOUT REMARKS */}
                {item.checkoutRemarks && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-950 space-y-0.5">
                    <span className="font-bold uppercase text-[10px] text-rose-800 block">
                      Check-Out Remarks & Release Notes:
                    </span>
                    <p className="font-medium italic">"{item.checkoutRemarks}"</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
