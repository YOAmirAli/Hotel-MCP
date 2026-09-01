"use client"

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import ImageUpload from '@/components/ui/ImageUpload'

const POPULAR_SERVICES = [
  'High-Speed Wi-Fi',
  'Valet Parking',
  'Airport Shuttle',
  '24/7 Room Service',
  'Concierge Desk',
  'Laundry & Dry Cleaning',
  'Executive Lounge',
  'Conference & Meeting Rooms',
  'Rooftop Terrace',
  'Electric Vehicle (EV) Charging',
  'In-House Bakery & Café',
  'Luggage Storage',
]

export default function EditHotelPage() {
  const router = useRouter()
  const params = useParams()
  const hotelId = params?.id as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [newServiceInput, setNewServiceInput] = useState('')
  const [existingRoomsCount, setExistingRoomsCount] = useState(0)

  const [form, setForm] = useState({
    name: '',
    description: '',
    address: '',
    city: '',
    country: '',
    phone: '',
    email: '',
    website: '',
    facebook: '',
    instagram: '',
    twitter: '',
    whatsapp: '',
    services: [] as string[],
    imageUrl: '',
    totalFloors: 3,
    totalRooms: 20,
    floorLimits: {} as Record<string, number>,
    hasDining: true,
    status: 'approved',
  })

  useEffect(() => {
    if (hotelId) {
      fetchHotel()
    }
  }, [hotelId])

  async function fetchHotel() {
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        const hotel = data.data
        const roomCount = hotel.stats?.totalRooms || 0
        setExistingRoomsCount(roomCount)

        const totalFloors = hotel.totalFloors || hotel.stats?.totalFloors || 3
        const loadedFloorLimits: Record<string, number> = hotel.floorLimits || {}

        setForm({
          name: hotel.name || '',
          description: hotel.description || '',
          address: hotel.address || '',
          city: hotel.city || '',
          country: hotel.country || '',
          phone: hotel.phone || '',
          email: hotel.email || '',
          website: hotel.website || '',
          facebook: hotel.facebook || '',
          instagram: hotel.instagram || '',
          twitter: hotel.twitter || '',
          whatsapp: hotel.whatsapp || '',
          services: Array.isArray(hotel.services) ? hotel.services : [],
          imageUrl: hotel.imageUrl || '',
          totalFloors: totalFloors,
          totalRooms: hotel.totalRooms && hotel.totalRooms > 0 ? hotel.totalRooms : Math.max(roomCount, 20),
          floorLimits: loadedFloorLimits,
          hasDining: Boolean(hotel.hasDining),
          status: hotel.status || 'approved',
        })
      } else {
        setError('Hotel not found')
      }
    } catch {
      setError('Failed to load hotel')
    } finally {
      setLoading(false)
    }
  }

  const toggleService = (service: string) => {
    const current = form.services || []
    if (current.includes(service)) {
      setForm({ ...form, services: current.filter((s) => s !== service) })
    } else {
      setForm({ ...form, services: [...current, service] })
    }
  }

  const addCustomService = () => {
    const trimmed = newServiceInput.trim()
    if (!trimmed) return
    const current = form.services || []
    if (!current.includes(trimmed)) {
      setForm({ ...form, services: [...current, trimmed] })
    }
    setNewServiceInput('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          address: form.address,
          city: form.city,
          country: form.country,
          phone: form.phone,
          email: form.email,
          website: form.website,
          facebook: form.facebook,
          instagram: form.instagram,
          twitter: form.twitter,
          whatsapp: form.whatsapp,
          services: form.services,
          imageUrl: form.imageUrl,
          hasDining: form.hasDining,
          status: form.status,
        }),
      })
      const data = await res.json()
      if (data.success) {
        router.push(`/admin/hotels/${hotelId}`)
      } else {
        setError(data.error || 'Update failed')
      }
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-slate-500 font-medium text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-slate-400 border-t-emerald-600 rounded-full animate-spin" />
          <span>Loading property details...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            <Link href="/admin/hotels" className="hover:text-emerald-700">
              Hotels
            </Link>
            <span>/</span>
            <Link href={`/admin/hotels/${hotelId}`} className="hover:text-emerald-700">
              Overview
            </Link>
            <span>/</span>
            <span>Edit</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif-title text-slate-900">
            Edit Hotel Property
          </h1>
        </div>

        <Link
          href={`/admin/hotels/${hotelId}`}
          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl transition-all"
        >
          ← Back to Hotel
        </Link>
      </div>

      {error && (
        <div className="bg-rose-50 text-rose-700 p-4 rounded-2xl border border-rose-200 text-xs font-medium flex items-center gap-2">
          <span>⚠</span>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/80 p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Hotel Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            >
              <option value="pending">🟡 Pending Approval</option>
              <option value="approved">🟢 Approved & Live</option>
              <option value="rejected">🔴 Rejected</option>
            </select>
          </div>

          {/* PREDEFINED BUILDING CAPACITY (LOCKED) */}
          <div className="md:col-span-2 p-5 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-slate-600">lock</span>
                  <span>Predefined Building Capacity & Floor Limits (Locked)</span>
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Building floors and room capacity were configured once during hotel registration and cannot be modified.
                </p>
              </div>

              <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-200 text-slate-700">
                🔒 Registered Limit
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Predefined Total Capacity</span>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{form.totalRooms} Rooms Max</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Floors</span>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{form.totalFloors} Floors</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Existing Physical Units</span>
                <p className="text-sm font-bold text-emerald-700 mt-0.5">{existingRoomsCount} Created</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm leading-relaxed outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              rows={3}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Street Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              City
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Country
            </label>
            <input
              type="text"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              WhatsApp Direct Number
            </label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="+92 346 5723593"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Official Website
            </label>
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Facebook URL
            </label>
            <input
              type="text"
              value={form.facebook}
              onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              placeholder="facebook.com/hotel"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Instagram URL
            </label>
            <input
              type="text"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="instagram.com/hotel"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          {/* HOTEL SERVICES & AMENITIES */}
          <div className="md:col-span-2 pt-4 border-t border-slate-100 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Hotel Services & Amenities ({form.services.length})
            </label>
            
            <div className="flex flex-wrap gap-2">
              {POPULAR_SERVICES.map((srv) => {
                const isSelected = form.services.includes(srv)
                return (
                  <button
                    key={srv}
                    type="button"
                    onClick={() => toggleService(srv)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    <span>{isSelected ? '✓' : '+'}</span>
                    <span>{srv}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newServiceInput}
                onChange={(e) => setNewServiceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addCustomService()
                  }
                }}
                placeholder="Add custom service name..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={addCustomService}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm"
              >
                + Add Service
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <ImageUpload
              label="Cover Image (Enter URL or choose image from computer/local system)"
              folder="hotels"
              value={form.imageUrl}
              onChange={(url) => setForm({ ...form, imageUrl: url })}
            />
          </div>

          <div className="md:col-span-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.hasDining}
                onChange={(e) => setForm({ ...form, hasDining: e.target.checked })}
                className="rounded-lg text-emerald-600 w-5 h-5 accent-emerald-600"
              />
              <div>
                <span className="text-xs font-bold text-slate-900">🍽️ Food & Dining Facilities</span>
                <p className="text-[11px] text-slate-500">Enable in-house restaurant, breakfast, and room dining menu for this property.</p>
              </div>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <Link
            href={`/admin/hotels/${hotelId}`}
            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}