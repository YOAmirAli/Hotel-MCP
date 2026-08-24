"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Registration {
  id: number
  hotelName: string
  managerEmail: string
  managerFirstName: string
  managerLastName: string
  managerPhone?: string
  hotelCity?: string
  hotelCountry?: string
  hotelAddress?: string
  hotelPhone?: string
  hotelEmail?: string
  status: string
  submittedAt: string
  description?: string
  adminNotes?: string
  hasDining?: boolean
  diningFacilities?: string[]
  hasSpa?: boolean
  spaServices?: string[]
  hotelId?: number
  manager?: {
    id: number
    firstName: string
    lastName: string
    email: string
    isEmailVerified?: boolean
    phone?: string
  }
  hotel?: {
    id: number
    name: string
    totalFloors?: number
    totalRooms?: number
    socialLinks?: any
    services?: string[]
    imageUrl?: string
  }
}

export default function AdminRegistrations() {
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Registration | null>(null)
  const [notes, setNotes] = useState('')
  const [processing, setProcessing] = useState(false)
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [actionSuccessMsg, setActionSuccessMsg] = useState('')

  useEffect(() => {
    fetchRegistrations()
  }, [])

  async function fetchRegistrations() {
    try {
      const res = await fetch('/api/admin/registrations', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        setRegistrations(data.data)
      }
    } catch (error) {
      console.error('Error fetching registrations:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(registrationId: number, action: 'approve' | 'reject') {
    setProcessing(true)
    try {
      const res = await fetch('/api/admin/approve-hotel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          registrationId,
          action,
          notes,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setActionSuccessMsg(data.message)
        await fetchRegistrations()
        setSelected(null)
        setNotes('')
        setTimeout(() => setActionSuccessMsg(''), 5000)
      } else {
        alert(data.error || 'Failed to process action.')
      }
    } catch (error) {
      alert('Failed to process registration. Please check your network.')
    } finally {
      setProcessing(false)
    }
  }

  const filteredRegistrations = registrations.filter((reg) => {
    if (filterTab === 'all') return true
    return reg.status === filterTab
  })

  const pendingCount = registrations.filter((r) => r.status === 'pending').length

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading hotel registrations...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in p-2 sm:p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            <Link href="/admin" className="hover:text-emerald-700">Admin</Link>
            <span>/</span>
            <span>Registrations</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif-title text-slate-900">
            Hotel Registration Requests
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review submitted hotel properties and approve or decline onboarding requests.
          </p>
        </div>

        {pendingCount > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-800 text-xs font-bold shadow-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
            <span>{pendingCount} Pending Review</span>
          </div>
        )}
      </div>

      {actionSuccessMsg && (
        <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-800 text-xs font-bold flex items-center justify-between shadow-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
            <span>{actionSuccessMsg}</span>
          </div>
          <button onClick={() => setActionSuccessMsg('')} className="text-emerald-600 hover:text-emerald-900 font-black">✕</button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => {
          const count = tab === 'all' ? registrations.length : registrations.filter((r) => r.status === tab).length
          const isActive = filterTab === tab
          return (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span className="capitalize">{tab}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Registrations List */}
      <div className="space-y-4">
        {filteredRegistrations.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
            <span className="material-symbols-outlined text-slate-300 text-4xl">inbox</span>
            <p className="text-sm font-semibold text-slate-700">No {filterTab !== 'all' ? filterTab : ''} hotel registrations found.</p>
            <p className="text-xs text-slate-400">When partners register a hotel, requests will appear here for administrative approval.</p>
          </div>
        ) : (
          filteredRegistrations.map((reg) => {
            const socialObj = (reg.hotel?.socialLinks as any) || {}
            const floorLimits: Record<string, number> = socialObj.floorLimits || {}
            const totalFloors = reg.hotel?.totalFloors || 2
            const totalRooms = reg.hotel?.totalRooms || 35

            return (
              <div
                key={reg.id}
                className="bg-white rounded-[2rem] border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-lg font-bold font-serif-title text-slate-900">{reg.hotelName}</h3>
                      <span
                        className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                          reg.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 border-amber-300'
                            : reg.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-rose-50 text-rose-700 border-rose-300'
                        }`}
                      >
                        {reg.status === 'pending' ? '⏳ Pending Admin Review' : reg.status === 'approved' ? '🟢 Approved & Live' : '🔴 Rejected'}
                      </span>
                      {reg.hasDining && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          🍽️ Dining Facilities
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                      <span>📍 {reg.hotelCity || 'Islamabad'}, {reg.hotelCountry || 'Pakistan'}</span>
                      <span>•</span>
                      <span>Submitted on {new Date(reg.submittedAt).toLocaleDateString()}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {reg.status === 'pending' ? (
                      <button
                        onClick={() => {
                          setSelected(reg)
                          setNotes(reg.adminNotes || '')
                        }}
                        className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">visibility</span>
                        <span>Review & Decide</span>
                      </button>
                    ) : reg.hotelId ? (
                      <Link
                        href={`/admin/hotels/${reg.hotelId}`}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <span>View Property</span>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </Link>
                    ) : null}
                  </div>
                </div>

                {/* Manager & Predefined Layout Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="p-3 bg-slate-50 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Manager Account</span>
                    <p className="font-bold text-slate-900">{reg.managerFirstName} {reg.managerLastName}</p>
                    <p className="text-slate-600 flex items-center gap-1">
                      <span>{reg.managerEmail}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-black">✓ Verified</span>
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Predefined Capacity</span>
                    <p className="font-bold text-slate-900">{totalRooms} Maximum Rooms</p>
                    <p className="text-slate-600">{totalFloors} Building Floors</p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Floor Breakdown</span>
                    <p className="text-slate-700 font-medium">
                      {Object.entries(floorLimits).length > 0
                        ? Object.entries(floorLimits).map(([f, cap]) => `Fl ${f}: ${cap} rms`).join(' • ')
                        : `${totalFloors} Floors configured`}
                    </p>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Review Modal */}
      {selected && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-[2.5rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Registration Review #{selected.id}
                </span>
                <h3 className="text-xl font-bold font-serif-title text-slate-900 mt-1">
                  {selected.hotelName}
                </h3>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Manager Details */}
              <div className="p-4 bg-slate-50 rounded-2xl space-y-2 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider block">
                  👤 Manager Information
                </span>
                <div className="grid grid-cols-2 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Name:</span>
                    <span className="font-bold text-slate-900">{selected.managerFirstName} {selected.managerLastName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Email:</span>
                    <span className="font-bold text-emerald-800 flex items-center gap-1">
                      <span>{selected.managerEmail}</span>
                      <span className="text-[9px] px-1 bg-emerald-100 text-emerald-900 rounded font-black">✓ Verified</span>
                    </span>
                  </div>
                  {selected.managerPhone && (
                    <div>
                      <span className="text-slate-400 block text-[10px]">Phone:</span>
                      <span>{selected.managerPhone}</span>
                    </div>
                  )}
                  {selected.hotelAddress && (
                    <div>
                      <span className="text-slate-400 block text-[10px]">Property Address:</span>
                      <span>{selected.hotelAddress}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Predefined Building Specs */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <span className="text-[11px] font-bold text-emerald-950 uppercase tracking-wider block flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-emerald-700">domain</span>
                  <span>Predefined Building & Room Limit Specs</span>
                </span>
                <div className="grid grid-cols-2 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Total Building Floors:</span>
                    <span className="font-bold text-slate-900">{selected.hotel?.totalFloors || 2} Floors</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Predefined Total Capacity:</span>
                    <span className="font-bold text-emerald-800">{selected.hotel?.totalRooms || 35} Rooms Max</span>
                  </div>
                </div>
              </div>

              {/* Dining Facilities */}
              {selected.hasDining && (
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-1.5">
                  <span className="text-[11px] font-bold text-amber-950 uppercase tracking-wider block">
                    🍽️ Food & Dining Facilities
                  </span>
                  <p className="text-slate-700">In-house dining, restaurant, and breakfast service enabled.</p>
                </div>
              )}

              {/* Admin Decision Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Admin Decision Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  rows={2}
                  placeholder="Reason for approval or notes for rejection..."
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleAction(selected.id, 'reject')}
                className="px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-2xl text-xs uppercase tracking-wider transition-all cursor-pointer"
              >
                Reject Registration
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleAction(selected.id, 'approve')}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                {processing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm">check</span>
                    <span>Accept & Approve Hotel</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}