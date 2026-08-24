"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ImageUpload from '@/components/ui/ImageUpload'

interface RoomType {
  id: number
  name: string
  basePrice: number
  capacity: number
  imageUrl?: string
  amenities?: string[]
  rooms: { id: number; roomNumber: string; floor: number; status: string }[]
}

export default function ManagerRoomsPage() {
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    basePrice: '',
    capacity: '2',
    roomNumber: '',
    floor: '1',
    imageUrl: '',
  })

  async function loadRoomTypes() {
    setLoading(true)
    try {
      const res = await fetch('/api/manager/room-types', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setRoomTypes(data.data)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRoomTypes()
  }, [])

  async function handleAddRoomType(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const rtRes = await fetch('/api/manager/room-types', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          name: form.name,
          basePrice: Number(form.basePrice),
          capacity: Number(form.capacity),
          imageUrl: form.imageUrl,
        }),
      })
      const rtData = await rtRes.json()
      if (!rtRes.ok) throw new Error(rtData.error)

      if (form.roomNumber) {
        await fetch('/api/manager/rooms', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            roomTypeId: rtData.data.id,
            roomNumber: form.roomNumber,
            floor: Number(form.floor),
            status: 'available',
          }),
        })
      }

      setShowForm(false)
      setForm({ name: '', basePrice: '', capacity: '2', roomNumber: '', floor: '1', imageUrl: '' })
      await loadRoomTypes()
    } catch {
      alert('Failed to create room category')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-6">
        <div className="h-8 bg-slate-200 rounded-2xl w-1/4 animate-pulse" />
        <div className="h-64 bg-slate-100 rounded-3xl animate-pulse" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 p-4 sm:p-6 md:p-10">
      {/* HEADER */}
      <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
            Room Inventory Management
          </span>
          <h1 className="text-2xl md:text-3xl font-bold font-serif-title text-slate-900 mt-2">
            Suite Categories & Floor Units
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Configure room suite tiers, set nightly PKR rates, max guest capacities, and assign unit numbers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/manager"
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl transition-all"
          >
            ← Dashboard
          </Link>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>{showForm ? '✕ Cancel' : '+ Add Suite Category'}</span>
          </button>
        </div>
      </div>

      {/* NEW ROOM TYPE FORM */}
      {showForm && (
        <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-200/80 shadow-md space-y-5 animate-fade-in">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              New Suite Configuration
            </span>
            <h3 className="font-bold font-serif-title text-slate-900 text-xl mt-1">
              Create New Room Category
            </h3>
          </div>

          <form onSubmit={handleAddRoomType} className="space-y-4 max-w-2xl text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Room Category Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Deluxe Executive Suite"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nightly Rate (PKR) *
                </label>
                <input
                  type="number"
                  value={form.basePrice}
                  onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                  placeholder="15000"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  required
                  min="0"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Max Guests *
                </label>
                <input
                  type="number"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  required
                  min="1"
                />
              </div>
            </div>

            <div>
              <ImageUpload
                label="Room Category Photo"
                folder="rooms"
                existingImage={form.imageUrl}
                onUpload={(url) => setForm({ ...form, imageUrl: url })}
              />
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
              <p className="font-bold text-slate-800 text-xs">Optional: Add Initial Room Unit</p>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Room Number (e.g. 101)"
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  className="px-4 py-2.5 border border-slate-300 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="number"
                  placeholder="Floor (e.g. 1)"
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                  className="px-4 py-2.5 border border-slate-300 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  min="1"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs uppercase tracking-wider shadow-md transition-all flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <span>Create Room Category</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ROOM CATEGORIES LIST */}
      {roomTypes.length === 0 ? (
        <div className="p-12 bg-white rounded-[2.5rem] border border-slate-200/80 text-center text-slate-500 space-y-3">
          <p className="font-bold text-slate-700 text-base">No Room Categories Created Yet</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-2xl shadow-md uppercase tracking-wider"
          >
            + Add First Room Category
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roomTypes.map((rt) => (
            <div key={rt.id} className="bg-white rounded-[2.5rem] border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="h-44 w-full bg-slate-100 relative">
                  {rt.imageUrl ? (
                    <img src={rt.imageUrl} alt={rt.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-medium">
                      No Photo Uploaded
                    </div>
                  )}
                  <span className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-md text-white px-3 py-1 rounded-full text-[10px] font-bold">
                    👥 {rt.capacity} Guests
                  </span>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="font-bold font-serif-title text-slate-900 text-lg">{rt.name}</h3>
                    <p className="text-emerald-700 font-bold text-base mt-0.5">
                      PKR {rt.basePrice.toLocaleString()} <span className="text-xs font-normal text-slate-400">/ night</span>
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                    <p className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">
                      Assigned Room Units ({rt.rooms.length}):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {rt.rooms.length > 0 ? (
                        rt.rooms.map((r) => (
                          <span
                            key={r.id}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                              r.status === 'occupied' || r.status === 'booked'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            #{r.roomNumber} (Fl {r.floor})
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400 text-[11px]">No units mapped yet</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-400 flex justify-between items-center rounded-b-[2.5rem]">
                <span>Category ID: #{rt.id}</span>
                <span className="text-emerald-700 font-bold">✓ Active in Engine</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}