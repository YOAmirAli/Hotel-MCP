"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import ImageUpload from '@/components/ui/ImageUpload'

interface HotelData {
  id?: number
  name: string
  description: string
  address: string
  city: string
  country: string
  phone: string
  email: string
  website: string
  facebook?: string
  instagram?: string
  twitter?: string
  whatsapp?: string
  services?: string[]
  imageUrl: string
  hasDining?: boolean
  diningFacilities?: string[]
  status: string
}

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
  'Multi-lingual Staff',
]

export default function HotelProfilePage() {
  const [hotel, setHotel] = useState<HotelData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [newServiceInput, setNewServiceInput] = useState('')

  const [formData, setFormData] = useState<HotelData>({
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
    services: ['High-Speed Wi-Fi', '24/7 Room Service', 'Valet Parking', 'Concierge Desk'],
    imageUrl: '',
    hasDining: true,
    diningFacilities: ['Breakfast', 'Lunch', 'Dinner'],
    status: 'approved',
  })

  useEffect(() => {
    fetchHotel()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchHotel() {
    try {
      const res = await fetch('/api/manager/hotel', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success && data.hotel) {
        const h = data.hotel
        setHotel(h)
        setFormData({
          id: h.id,
          name: h.name || '',
          description: h.description || '',
          address: h.address || '',
          city: h.city || '',
          country: h.country || '',
          phone: h.phone || '',
          email: h.email || '',
          website: h.website || '',
          facebook: h.facebook || '',
          instagram: h.instagram || '',
          twitter: h.twitter || '',
          whatsapp: h.whatsapp || '',
          services: Array.isArray(h.services) && h.services.length > 0
            ? h.services
            : ['High-Speed Wi-Fi', '24/7 Room Service', 'Valet Parking', 'Concierge Desk'],
          imageUrl: h.imageUrl || '',
          hasDining: Boolean(h.hasDining),
          diningFacilities: Array.isArray(h.diningFacilities) ? h.diningFacilities : [],
          status: h.status || 'approved',
        })
      }
    } catch (error) {
      console.error(error)
      showToast('error', 'Failed to load hotel profile')
    } finally {
      setLoading(false)
    }
  }

  const toggleService = (service: string) => {
    const current = formData.services || []
    if (current.includes(service)) {
      setFormData({ ...formData, services: current.filter((s) => s !== service) })
    } else {
      setFormData({ ...formData, services: [...current, service] })
    }
  }

  const addCustomService = () => {
    const trimmed = newServiceInput.trim()
    if (!trimmed) return
    const current = formData.services || []
    if (!current.includes(trimmed)) {
      setFormData({ ...formData, services: [...current, trimmed] })
    }
    setNewServiceInput('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/manager/hotel', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        setHotel(data.hotel)
        showToast('success', 'Hotel details, services & social links updated!')
        window.dispatchEvent(new Event('hotel-updated'))
      } else {
        showToast('error', data.error || 'Failed to update hotel')
      }
    } catch {
      showToast('error', 'Network error occurred while saving')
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
    <div className="p-4 sm:p-6 md:p-10 max-w-6xl mx-auto space-y-6">
      {/* TOAST ALERT */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl shadow-xl text-white text-xs font-bold transition-all flex items-center gap-2 ${
            toastMessage.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            <Link href="/manager" className="hover:text-emerald-700">
              Dashboard
            </Link>
            <span>/</span>
            <span>Hotel Profile</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif-title text-slate-900">
            Edit Hotel Profile, Services & Social Media
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure your property details, direct social media channels, hotel amenities, and access platform administrator contacts.
          </p>
        </div>

        <Link
          href="/manager"
          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-2xl transition-all self-start sm:self-center"
        >
          ← Back to Dashboard
        </Link>
      </div>

      {/* PENDING ADMIN APPROVAL BANNER */}
      {formData.status === 'pending' && (
        <div className="p-6 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-[2.5rem] space-y-3 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-200 text-amber-950 flex items-center justify-center text-2xl font-bold shrink-0">
                ⏳
              </div>
              <div>
                <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-200 text-amber-950 border border-amber-300">
                  Pending Admin Review & Approval
                </span>
                <h3 className="text-lg font-extrabold text-amber-950 mt-1">
                  Property Registration is Pending System Admin Approval
                </h3>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-900 bg-white/80 px-4 py-2 rounded-xl border border-amber-200 self-start sm:self-center">
              Status: PENDING ADMIN APPROVAL
            </span>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed font-medium max-w-4xl">
            An approval request notification has been sent <strong>exclusively to the System Admin</strong>. Until approved by the Admin, your hotel remains in pending review mode. You will receive an automated confirmation email as soon as your property is approved.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* EDIT FORM */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-200/80 shadow-sm space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* 1. BASIC PROPERTY INFO */}
            <div className="space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                1. Basic Information
              </span>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Hotel Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Country *
                  </label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Street Address
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm leading-relaxed outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <ImageUpload
                  label="Hotel Cover Image (Enter URL or choose image from computer/local system)"
                  folder="hotels"
                  value={formData.imageUrl}
                  onChange={(url) => setFormData({ ...formData, imageUrl: url })}
                />
              </div>
            </div>

            {/* 2. HOTEL DIRECT CONTACT & SOCIAL MEDIA */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 bg-blue-100 px-3 py-1 rounded-full">
                  2. Hotel Direct Contacts & Social Media
                </span>
                <span className="text-[11px] text-slate-400">Visible on Public Hotel Page</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    📞 Hotel Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+92 51 1234567"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    ✉️ Hotel Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="contact@hotel.com"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    💬 Hotel WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={formData.whatsapp || ''}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="+92 346 5723593"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    🌐 Official Website
                  </label>
                  <input
                    type="text"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Facebook URL
                  </label>
                  <input
                    type="text"
                    value={formData.facebook || ''}
                    onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                    placeholder="facebook.com/hotel"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="text"
                    value={formData.instagram || ''}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    placeholder="instagram.com/hotel"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Twitter / X Handle
                  </label>
                  <input
                    type="text"
                    value={formData.twitter || ''}
                    onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                    placeholder="x.com/hotel"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* 3. HOTEL SERVICES & AMENITIES */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-800 bg-purple-100 px-3 py-1 rounded-full">
                  3. Hotel Services & Amenities
                </span>
                <span className="text-[11px] text-slate-400">Select or Add Custom Services</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {POPULAR_SERVICES.map((srv) => {
                  const isSelected = (formData.services || []).includes(srv)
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

              {/* Add Custom Service Input */}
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
                  placeholder="Type custom service (e.g. Helipad, Business Lounge)..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  type="button"
                  onClick={addCustomService}
                  className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-2xl text-xs font-bold transition-all shadow-sm"
                >
                  + Add Service
                </button>
              </div>

              {/* Active Selected Services Badges */}
              {(formData.services || []).length > 0 && (
                <div className="p-3 bg-purple-50/60 rounded-2xl border border-purple-200/60 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                    Active Services on Property ({(formData.services || []).length}):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(formData.services || []).map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 bg-white text-purple-900 border border-purple-200 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      >
                        <span>{s}</span>
                        <button
                          type="button"
                          onClick={() => toggleService(s)}
                          className="text-slate-400 hover:text-rose-600 ml-0.5 cursor-pointer"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. DINING TOGGLE */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between p-4 bg-amber-50/70 border border-amber-200 rounded-2xl">
                <div>
                  <p className="font-bold text-amber-950 text-xs uppercase tracking-wider">
                    🍽️ Dining & In-House Restaurant
                  </p>
                  <p className="text-[11px] text-amber-800">
                    Enable in-house food ordering and dining menu for this property.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.hasDining || false}
                    onChange={(e) => setFormData({ ...formData, hasDining: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save All Changes</span>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* SIDEBAR: ADMIN SUPPORT CONTACT & PREVIEW CARD */}
        <div className="lg:col-span-5 space-y-6 sticky top-20">
          
          {/* PLATFORM ADMIN & SUPPORT CONTACT CARD */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 rounded-[2.5rem] border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 font-bold">
                <span className="material-symbols-outlined text-xl">support_agent</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Direct Platform Support
                </span>
                <h3 className="font-bold font-serif-title text-white text-base">
                  Platform Administrator Contact
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-light">
              Need immediate onboarding assistance, system adjustments, or property approvals? Reach out directly to the LuxeStay platform administration.
            </p>

            <div className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700/60 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Support Email:</span>
                <span className="font-mono text-emerald-300 font-bold">amirayub011@gmail.com</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Admin WhatsApp:</span>
                <span className="font-mono text-emerald-300 font-bold">+92 346 5723593</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Headquarters:</span>
                <span className="text-slate-200">Islamabad, Pakistan</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href="https://wa.me/923465723593?text=Hello%20LuxeStay%20Admin%2C%20I%20am%20a%20Hotel%20Manager%20requesting%20assistance."
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all text-center"
              >
                <span>💬 WhatsApp</span>
              </a>
              <a
                href="mailto:amirayub011@gmail.com?subject=Hotel%20Manager%20Inquiry"
                className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all border border-slate-700 text-center"
              >
                <span>✉️ Send Email</span>
              </a>
            </div>
          </div>

          {/* LIVE GUEST PREVIEW CARD */}
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200/80 shadow-sm space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Live Guest Portal Preview
            </span>

            <div className="rounded-3xl border border-slate-200/80 overflow-hidden bg-white shadow-md">
              <div className="h-48 w-full bg-slate-100 relative">
                {formData.imageUrl ? (
                  <img
                    src={formData.imageUrl}
                    alt={formData.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-medium">
                    No Cover Image Uploaded
                  </div>
                )}
                <div className="absolute top-3 right-3 bg-emerald-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-md">
                  Active Property
                </div>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-xs font-semibold text-emerald-700">
                  📍 {formData.city || 'City'}, {formData.country || 'Pakistan'}
                </p>
                <h4 className="font-bold font-serif-title text-slate-900 text-lg">
                  {formData.name || 'Your Hotel Name'}
                </h4>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {formData.description || 'Hotel description and guest highlights will appear here...'}
                </p>

                {/* SERVICES BADGES PREVIEW */}
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Services ({formData.services?.length || 0})</p>
                  <div className="flex flex-wrap gap-1">
                    {(formData.services || []).slice(0, 4).map((s) => (
                      <span key={s} className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-md">
                        {s}
                      </span>
                    ))}
                    {(formData.services || []).length > 4 && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-bold rounded-md">
                        +{(formData.services || []).length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                  {formData.phone && <p>📞 {formData.phone}</p>}
                  {formData.email && <p>✉️ {formData.email}</p>}
                  {formData.whatsapp && <p>💬 WhatsApp: {formData.whatsapp}</p>}
                </div>

                {/* SOCIAL / DINING PILLS */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                  {formData.hasDining && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                      🍽️ Dining Active
                    </span>
                  )}
                  {formData.facebook && (
                    <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                      Facebook
                    </span>
                  )}
                  {formData.instagram && (
                    <span className="text-[10px] font-bold bg-pink-50 text-pink-700 px-2 py-0.5 rounded-full border border-pink-200">
                      Instagram
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}