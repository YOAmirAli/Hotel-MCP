"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface BookingHistoryItem {
  id: number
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
  discountRequest?: {
    requestedPercentage: number
    reason: string
    status: 'pending' | 'approved' | 'rejected'
    approvedPercentage?: number
    originalAmount?: number
    discountedAmount?: number
  } | null
  createdAt: string
}

export default function ManagerBookingHistoryPage() {
  const [history, setHistory] = useState<BookingHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Manager Discount Decision Modal State
  const [selectedDiscountBooking, setSelectedDiscountBooking] = useState<BookingHistoryItem | null>(null)
  const [customDiscountPercentage, setCustomDiscountPercentage] = useState<string>('15')
  const [processingDiscount, setProcessingDiscount] = useState(false)

  useEffect(() => {
    fetchHistory()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchHistory() {
    try {
      const res = await fetch('/api/manager/building', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success && data.floors) {
        const historyList: BookingHistoryItem[] = []
        for (const f of data.floors) {
          for (const room of f.rooms) {
            const allRoomBookings = [...(room.bookings || []), ...(room.history || [])]
            for (const b of allRoomBookings) {
              const prefs = b.guest?.preferences && typeof b.guest.preferences === 'object' ? b.guest.preferences : {}
              historyList.push({
                id: b.id,
                guestName: b.guest ? `${b.guest.firstName} ${b.guest.lastName}` : 'Guest',
                guestEmail: b.guest?.email || 'N/A',
                guestPhone: b.guest?.phone || undefined,
                roomNumber: room.roomNumber,
                roomTypeName: room.roomType.name,
                checkIn: b.checkIn,
                checkOut: b.checkOut,
                status: b.status,
                totalAmount: b.totalAmount,
                paymentStatus: b.paymentStatus,
                bookerInfo: prefs.bookerInfo || null,
                checkoutRemarks: prefs.checkoutRemarks || null,
                discountRequest: prefs.discountRequest || null,
                createdAt: b.createdAt || b.checkIn,
              })
            }
          }
        }
        historyList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        setHistory(historyList)
      }
    } catch (e) {
      console.error('Error fetching manager booking history:', e)
      showToast('error', 'Failed to load booking history')
    } finally {
      setLoading(false)
    }
  }

  async function handleProcessDiscount(action: 'approve' | 'reject') {
    if (!selectedDiscountBooking) return
    setProcessingDiscount(true)
    try {
      const res = await fetch('/api/manager/discounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          bookingId: selectedDiscountBooking.id,
          action,
          customPercentage: Number(customDiscountPercentage) || 15,
        }),
      })

      const data = await res.json()

      if (data.success) {
        showToast('success', data.message)
        setSelectedDiscountBooking(null)
        await fetchHistory()
      } else {
        showToast('error', data.error || 'Failed to process discount request')
      }
    } catch {
      showToast('error', 'Error processing discount decision')
    } finally {
      setProcessingDiscount(false)
    }
  }

  const filteredHistory = history.filter((b) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && ['confirmed', 'pending', 'checked_in', 'occupied'].includes(b.status)) ||
      (statusFilter === 'completed' && b.status === 'completed')

    const q = searchQuery.toLowerCase().trim()
    const matchesQuery =
      !q ||
      b.guestName.toLowerCase().includes(q) ||
      b.guestEmail.toLowerCase().includes(q) ||
      b.roomNumber.toLowerCase().includes(q) ||
      (b.checkoutRemarks && b.checkoutRemarks.toLowerCase().includes(q))

    return matchesStatus && matchesQuery
  })

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-gray-200 text-center text-gray-500 font-medium">
        <p>Loading property booking history & audit logs...</p>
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
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            Property Reservation History
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">
            Booking History & Audit Records
          </h1>
          <p className="text-gray-500 text-xs md:text-sm mt-0.5">
            Dedicated audit log of active reservations, past completed stays, booker accounts, and receptionist check-out remarks.
          </p>
        </div>

        <Link
          href="/manager"
          className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-all self-start md:self-center"
        >
          ← Dashboard
        </Link>
      </div>

      {/* FILTER BAR & SEARCH */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-600">Status Filter:</span>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'active' ? 'bg-red-600 text-white shadow-sm' : 'bg-red-50 text-red-800 hover:bg-red-100'
              }`}
            >
              Active / Occupied
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'completed' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              Completed Stays
            </button>
          </div>

          <div className="w-full sm:w-72">
            <input
              type="text"
              placeholder="Search by guest name, room # or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
            />
          </div>
        </div>

        {/* BOOKING HISTORY RECORDS LIST */}
        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center bg-gray-50 rounded-xl border border-gray-200 text-gray-500 text-xs font-medium">
            No booking history records found matching your filters.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((item) => (
              <div key={item.id} className="p-5 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-3 hover:border-emerald-300 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-base text-slate-900">👤 {item.guestName}</span>
                      <span
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          ['confirmed', 'pending', 'checked_in', 'occupied'].includes(item.status)
                            ? 'bg-red-100 text-red-800 border border-rose-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.guestEmail} {item.guestPhone ? `• ${item.guestPhone}` : ''}</p>
                  </div>

                  <div className="flex flex-col sm:items-end gap-1.5 text-left sm:text-right">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Amount</span>
                      <span className="font-black text-emerald-800 text-base">PKR {item.totalAmount.toLocaleString()}</span>
                    </div>
                    <Link
                      href={`/booking/invoice/${item.id}`}
                      target="_blank"
                      className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-all shadow-xs"
                    >
                      <span>📥 Download PDF Invoice</span>
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-bold text-slate-500 text-[10px] uppercase block">Room Unit & Category</span>
                    <span className="font-bold text-slate-900 text-sm">Room #{item.roomNumber}</span>
                    <span className="text-slate-600 block text-[11px] font-medium">{item.roomTypeName}</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-bold text-slate-500 text-[10px] uppercase block">Stay Dates</span>
                    <span className="font-bold text-slate-900">
                      {new Date(item.checkIn).toLocaleDateString()} ➔ {new Date(item.checkOut).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-amber-950">
                    <span className="font-bold text-amber-800 text-[10px] uppercase block">Booked By Account</span>
                    <span className="font-bold text-slate-900">
                      {item.bookerInfo?.name || 'Online Guest / System'}
                    </span>
                    {item.bookerInfo?.roleName && (
                      <span className="text-[10px] ml-1 bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-extrabold">
                        {item.bookerInfo.roleName}
                      </span>
                    )}
                  </div>
                </div>

                {/* DISCOUNT REQUEST / APPROVAL PANEL */}
                {item.discountRequest && (
                  <div className={`p-4 rounded-2xl border text-xs space-y-2 ${
                    item.discountRequest.status === 'pending'
                      ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                      : item.discountRequest.status === 'approved'
                      ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50/90 border-rose-200 text-rose-950'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold uppercase tracking-wider text-[11px]">
                          🏷️ Discount Request ({item.discountRequest.requestedPercentage}% Requested)
                        </span>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          item.discountRequest.status === 'pending'
                            ? 'bg-amber-200 text-amber-900'
                            : item.discountRequest.status === 'approved'
                            ? 'bg-emerald-200 text-emerald-900'
                            : 'bg-rose-200 text-rose-900'
                        }`}>
                          {item.discountRequest.status}
                        </span>
                      </div>

                      {item.discountRequest.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDiscountBooking(item)
                            setCustomDiscountPercentage(String(item.discountRequest?.requestedPercentage || 15))
                          }}
                          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] uppercase tracking-wider rounded-xl shadow-sm transition-all cursor-pointer self-start sm:self-center"
                        >
                          ⚖️ Decide Discount Amount
                        </button>
                      )}
                    </div>

                    <p className="font-medium text-[11px] italic">
                      Reason: "{item.discountRequest.reason}"
                    </p>

                    {item.discountRequest.status === 'approved' && (
                      <p className="font-bold text-[11px] text-emerald-800">
                        ✓ Approved by Manager: {item.discountRequest.approvedPercentage}% OFF (Updated Total: PKR {item.totalAmount.toLocaleString()})
                      </p>
                    )}
                  </div>
                )}

                {/* CHECKOUT REMARKS / AUDIT NOTES */}
                {item.checkoutRemarks && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-950 space-y-0.5">
                    <span className="font-bold uppercase text-[10px] text-rose-800 block">
                      Receptionist Check-Out Remarks & Release Notes:
                    </span>
                    <p className="font-medium italic">"{item.checkoutRemarks}"</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MANAGER DISCOUNT DECISION MODAL */}
      {selectedDiscountBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5 text-slate-900 animate-fade-in">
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
                onClick={() => setSelectedDiscountBooking(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Guest Name:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedDiscountBooking.guestName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Room Unit:</span>
                  <span className="font-bold text-slate-900 text-sm">Room #{selectedDiscountBooking.roomNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Original Total:</span>
                  <span className="font-black text-slate-900">PKR {selectedDiscountBooking.totalAmount.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Requested Discount:</span>
                  <span className="font-black text-amber-800">{selectedDiscountBooking.discountRequest?.requestedPercentage}% OFF</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Guest Reason / Request Note:</span>
                <p className="font-medium text-slate-800 italic mt-0.5">"{selectedDiscountBooking.discountRequest?.reason}"</p>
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
                New Total Preview: <strong>PKR {Math.round(selectedDiscountBooking.totalAmount * (1 - (Number(customDiscountPercentage) || 0) / 100)).toLocaleString()}</strong>
              </p>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedDiscountBooking(null)}
                disabled={processingDiscount}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => handleProcessDiscount('reject')}
                disabled={processingDiscount}
                className="px-4 py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs rounded-xl transition-all"
              >
                ✕ Decline Request
              </button>

              <button
                type="button"
                onClick={() => handleProcessDiscount('approve')}
                disabled={processingDiscount}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all"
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
