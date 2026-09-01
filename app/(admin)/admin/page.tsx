"use client"

import Link from 'next/link'
import { useState, useEffect } from 'react'

interface Financials {
  registrationFeeUsd: number
  registrationFeePkr: number
  bookingCommissionPkr: number
  bookingCommissionUsd: number
  totalAdminRevenuePkr: number
  totalAdminRevenueUsd: number
  feePerRoomUsd: number
  bookingCommissionPercent: number
}

interface Stats {
  totalRegistrations: number
  pendingRegistrations: number
  approvedHotels: number
  totalUsers: number
  totalRooms?: number
  occupiedRooms?: number
  totalBookings?: number
  totalGrossRevenuePkr?: number
  occupancyRate?: number
  financials?: Financials
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [showResetModal, setShowResetModal] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [resetMessage, setResetMessage] = useState('')

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/admin/stats', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        })
        const data = await res.json()
        if (data.success) setStats(data.data)
      } catch (error) {
        console.error('Error fetching admin stats:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-3">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-500">Loading admin metrics...</p>
      </div>
    )
  }

  const managementCards = [
    {
      id: 'hotels',
      href: '/admin/hotels',
      title: 'Registered Hotels',
      count: `${stats?.approvedHotels || 0} Active Properties`,
      desc: 'View registered luxury hotels, inspect building floors, rooms, and assigned managers.',
      icon: 'hotel',
      badge: 'Active Hotels',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      iconBg: 'bg-emerald-100 text-emerald-700',
    },
    {
      id: 'registrations',
      href: '/admin/registrations',
      title: 'Property Approvals',
      count: stats?.pendingRegistrations ? `${stats.pendingRegistrations} Pending Reviews` : 'Up to Date',
      desc: 'Review, approve, or reject new hotel onboarding requests from property owners.',
      icon: 'assignment_turned_in',
      badge: stats?.pendingRegistrations ? `${stats.pendingRegistrations} Needs Action` : 'All Clear',
      badgeClass: stats?.pendingRegistrations ? 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse font-bold' : 'bg-slate-50 text-slate-700 border-slate-200',
      iconBg: 'bg-amber-100 text-amber-700',
    },
    {
      id: 'users',
      href: '/admin/users',
      title: 'Platform Users',
      count: `${stats?.totalUsers || 0} Platform Accounts`,
      desc: 'Manage registered guests, hotel managers, and front desk receptionist accounts.',
      icon: 'group',
      badge: 'Platform Accounts',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
      iconBg: 'bg-sky-100 text-sky-700',
    },
    {
      id: 'showcase',
      href: '/admin/hotels?tab=featured',
      title: 'Landing Showcase',
      count: 'Curate Properties',
      desc: 'Select and curate which luxury hotels appear featured on the platform landing page.',
      icon: 'auto_awesome',
      badge: '★ Featured',
      badgeClass: 'bg-purple-50 text-purple-800 border-purple-200 font-bold',
      iconBg: 'bg-purple-100 text-purple-700',
    },
  ]

  async function handleResetPlatform() {
    setResetting(true)
    setResetMessage('')
    try {
      const res = await fetch('/api/admin/reset-data', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setResetMessage(data.message || 'Platform data reset cleanly!')
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      } else {
        setResetMessage(data.error || 'Failed to reset platform data')
      }
    } catch {
      setResetMessage('Error resetting platform data')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
      
      {/* Sleek Admin Welcome Banner */}
      <div className="bg-slate-900 text-white p-7 sm:p-9 rounded-3xl relative overflow-hidden shadow-lg border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Platform System Operational
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight">
            LuxeStay Platform Governance
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
            Centralized administration suite for verified property registrations, registered hotels, and platform users.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/hotels"
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shadow-md hover:shadow-lg cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">hotel</span>
            <span>View Registered Hotels</span>
          </Link>
        </div>
      </div>

      {/* ADMIN EXPENSE CRITERIA & PLATFORM REVENUE LEDGER */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              💎 Admin Financial Rules & Revenue Criteria
            </span>
            <h2 className="text-xl sm:text-2xl font-black font-serif-title text-white mt-1">
              Platform Admin Revenue Ledger
            </h2>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Admin Net Earnings</span>
            <span className="text-2xl font-black text-emerald-400 font-serif-title">
              PKR {(stats?.financials?.totalAdminRevenuePkr || 0).toLocaleString()} 
              <span className="text-xs font-bold text-slate-300 ml-1.5">(${(stats?.financials?.totalAdminRevenueUsd || 0).toLocaleString()} USD)</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Criterion 1: $1/room Hotel Registration Fee */}
          <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <span>🏢 Hotel Onboarding Fee</span>
              </span>
              <span className="text-[10px] font-extrabold bg-amber-400/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                $1.00 USD / Registered Room
              </span>
            </div>
            <p className="text-xl font-bold font-serif-title text-white">
              PKR {(stats?.financials?.registrationFeePkr || 0).toLocaleString()}
              <span className="text-xs font-normal text-slate-300 ml-2">(${(stats?.financials?.registrationFeeUsd || 0).toLocaleString()} USD)</span>
            </p>
            <p className="text-[11px] text-slate-300">
              Deducted at hotel registration time across {stats?.totalRooms || 0} registered rooms.
            </p>
          </div>

          {/* Criterion 2: 2% Guest Booking Commission */}
          <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <span>💵 Guest Booking Commission</span>
              </span>
              <span className="text-[10px] font-extrabold bg-emerald-400/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                2.0% of Total Booking Cost
              </span>
            </div>
            <p className="text-xl font-bold font-serif-title text-white">
              PKR {(stats?.financials?.bookingCommissionPkr || 0).toLocaleString()}
              <span className="text-xs font-normal text-slate-300 ml-2">(${(stats?.financials?.bookingCommissionUsd || 0).toLocaleString()} USD)</span>
            </p>
            <p className="text-[11px] text-slate-300">
              Platform commission collected automatically on all guest suite reservations.
            </p>
          </div>
        </div>
      </div>

      {/* Platform Financial & Performance Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-gradient-to-br from-emerald-900 via-emerald-950 to-slate-950 text-white p-6 rounded-3xl border border-emerald-800 shadow-md space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
              💰 Platform Gross Revenue
            </span>
            <span className="material-symbols-outlined text-emerald-400 text-xl">payments</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black font-serif-title text-white">
            PKR {(stats?.totalGrossRevenuePkr || 0).toLocaleString()}
          </p>
          <p className="text-xs text-slate-300 font-medium">Gross Platform Guest Booking Volume</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              📊 Reservation Volume
            </span>
            <span className="material-symbols-outlined text-blue-600 text-xl">book_online</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black font-serif-title text-slate-900">
            {stats?.totalBookings || 0} Bookings
          </p>
          <p className="text-xs text-slate-500 font-medium">Total Guest Reservations Processed</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
              🏢 Property Occupancy
            </span>
            <span className="material-symbols-outlined text-purple-600 text-xl">bedroom_parent</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black font-serif-title text-slate-900">
            {stats?.occupancyRate || 0}% Live Rate
          </p>
          <p className="text-xs text-slate-500 font-medium">
            {stats?.occupiedRooms || 0} / {stats?.totalRooms || 0} Rooms Currently Occupied
          </p>
        </div>
      </div>

      {/* Interactive Platform Management Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600">tune</span>
            <span>Platform Overview & Shortcut Management</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">Click any card to inspect & manage</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {managementCards.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="group p-6 bg-white rounded-3xl border border-slate-200/80 hover:border-emerald-500 hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                    <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                  </div>
                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${item.badgeClass}`}>
                    {item.badge}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-lg text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700 group-hover:text-emerald-800">
                <span>{item.count}</span>
                <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Inspect Details ➔
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* PLATFORM TESTING RESET TOOL */}
      <div className="bg-rose-50/60 border border-rose-200 rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-base text-rose-950 flex items-center gap-2">
            <span>🧹 Reset Platform & Clear Test Data</span>
          </h3>
          <p className="text-xs text-slate-600 font-medium mt-1">
            Cleanly reset extra test hotels, bookings, and test manager accounts back to the clean baseline state.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-sm transition-all whitespace-nowrap cursor-pointer"
        >
          Clear All Test Data
        </button>
      </div>

      {/* RESET CONFIRMATION MODAL */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-rose-300 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-lg text-rose-900">Confirm Reset Platform Data</h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {resetMessage && (
              <div className="p-3 bg-rose-100 border border-rose-300 text-rose-900 text-xs rounded-xl font-bold">
                {resetMessage}
              </div>
            )}

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Are you sure you want to reset all test bookings, extra hotels, and guest records back to the clean baseline state?
            </p>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                disabled={resetting}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetPlatform}
                disabled={resetting}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
              >
                {resetting ? 'Resetting...' : 'Confirm Reset Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}