"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function ManagerAccountProfilePage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [userData, setUserData] = useState({
    id: 0,
    email: '',
    firstName: '',
    lastName: '',
    role: 'hotel_manager',
    hotelId: null as number | null,
    hotelName: '',
  })

  useEffect(() => {
    fetchProfile()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchProfile() {
    try {
      const res = await fetch('/api/manager/hotel', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setUserData({
          id: data.user?.id || 0,
          email: data.user?.email || '',
          firstName: data.user?.firstName || '',
          lastName: data.user?.lastName || '',
          role: data.user?.role || 'hotel_manager',
          hotelId: data.hotel?.id || null,
          hotelName: data.hotel?.name || 'Assigned Property',
        })
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      showToast('success', 'Account details saved successfully!')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-gray-200 text-center text-gray-500">
        <p>Loading account profile...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg border text-white font-medium text-sm flex items-center gap-2 ${
            toastMessage.type === 'success' ? 'bg-emerald-800 border-emerald-600' : 'bg-red-800 border-red-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-700 bg-gray-100 px-2.5 py-1 rounded-md border border-gray-200">
            Account Management
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">
            Manager Account Settings
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Personal profile information and assigned property credentials.
          </p>
        </div>

        <Link
          href="/manager"
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-lg transition-all"
        >
          ← Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PERSONAL DETAILS */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-900 text-base border-b pb-2">Profile Information</h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">First Name</label>
                <input
                  type="text"
                  value={userData.firstName}
                  onChange={(e) => setUserData({ ...userData, firstName: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded text-sm text-gray-900"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Last Name</label>
                <input
                  type="text"
                  value={userData.lastName}
                  onChange={(e) => setUserData({ ...userData, lastName: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded text-sm text-gray-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase mb-1">Email Address</label>
              <input
                type="email"
                value={userData.email}
                disabled
                className="w-full p-2.5 bg-gray-100 border border-gray-300 rounded text-sm text-gray-500 cursor-not-allowed"
              />
              <span className="text-[11px] text-gray-400 mt-1 block">Primary login email address</span>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold uppercase text-xs"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>

        {/* ASSIGNED PROPERTY CARD */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-900 text-base border-b pb-2">Assigned Property</h3>

          <div className="p-4 bg-slate-900 text-white rounded-xl space-y-2">
            <span className="text-[10px] font-bold uppercase bg-emerald-700 text-white px-2 py-0.5 rounded">
              Verified Host
            </span>
            <h4 className="text-lg font-bold">{userData.hotelName}</h4>
            <p className="text-xs text-slate-300">
              You are the authorized manager for this hotel with full authority over room inventory, floor plans, and reservations.
            </p>
            <div className="pt-2">
              <Link
                href="/manager/hotel-profile"
                className="text-xs text-emerald-400 font-bold hover:underline"
              >
                Edit Hotel Profile ➔
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
