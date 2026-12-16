"use client"

import { useState, useEffect } from "react"
import RoomCard from "@/components/guest/RoomCard"

interface Room {
  id: number
  roomNumber: string
  floor: number
  status: string
  roomType: {
    id: number
    name: string
    description: string
    basePrice: number
    capacity: number
    amenities: string[]
    imageUrl: string | null
    hotel: {
      id: number
      name: string
      city?: string
    }
  }
  pricePerNight: number
  totalPrice: number
  nights: number
}

const AVAILABLE_AMENITIES = [
  { id: "WiFi", label: "Free High-Speed WiFi", icon: "wifi" },
  { id: "Pool", label: "Swimming Pool", icon: "pool" },
  { id: "Breakfast", label: "Complimentary Breakfast", icon: "flatware" },
  { id: "Sea View", label: "Scenic / Mountain View", icon: "landscape" },
  { id: "Balcony", label: "Private Balcony", icon: "balcony" },
  { id: "Parking", label: "Free Valet Parking", icon: "directions_car" },
  { id: "AC", label: "Air Conditioning", icon: "ac_unit" },
]

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filter States
  const [checkIn, setCheckIn] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 1)
    return date.toISOString().split('T')[0]
  })
  const [checkOut, setCheckOut] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 3)
    return date.toISOString().split('T')[0]
  })
  const [guests, setGuests] = useState(2)
  const [minPrice, setMinPrice] = useState<string>("")
  const [maxPrice, setMaxPrice] = useState<string>("")
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])
  const [sort, setSort] = useState<string>("default")
  const [addingHotels, setAddingHotels] = useState(false)

  useEffect(() => {
    fetchRooms()
  }, [checkIn, checkOut, guests, sort])

  const toggleAmenity = (amenityId: string) => {
    setSelectedAmenities(prev =>
      prev.includes(amenityId)
        ? prev.filter(a => a !== amenityId)
        : [...prev, amenityId]
    )
  }

  async function fetchRooms() {
    setLoading(true)
    try {
      const queryParams = new URLSearchParams({
        checkIn,
        checkOut,
        guests: guests.toString(),
        sort,
      })

      if (minPrice) queryParams.set("minPrice", minPrice)
      if (maxPrice) queryParams.set("maxPrice", maxPrice)
      if (selectedAmenities.length > 0) {
        queryParams.set("amenities", selectedAmenities.join(","))
      }

      const res = await fetch(`/api/rooms/availability?${queryParams.toString()}`)
      const data = await res.json()
      if (data.success) {
        setRooms(data.data)
      } else {
        setRooms([])
      }
    } catch (error) {
      console.error("Error fetching rooms:", error)
      setRooms([])
    } finally {
      setLoading(false)
    }
  }

  async function handleAddMoreHotels() {
    setAddingHotels(true)
    try {
      await fetch("/api/rooms/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minPrice: minPrice ? parseFloat(minPrice) : undefined,
          maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
          amenities: selectedAmenities,
        }),
      })
      await fetchRooms()
    } catch (err) {
      console.error(err)
    } finally {
      setAddingHotels(false)
    }
  }

  const resetFilters = () => {
    setMinPrice("")
    setMaxPrice("")
    setSelectedAmenities([])
    setSort("default")
  }

  return (
    <div className="min-h-screen px-4 md:px-10 max-w-7xl mx-auto py-10 space-y-10 animate-fade-in-scale">
      {/* Header Banner */}
      <div className="animate-slide-up relative">
        <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white rounded-[2rem] p-8 md:p-14 card-shadow-strong relative overflow-hidden noise-overlay border border-white/5">
          <div className="absolute -right-20 -top-20 w-[500px] h-[500px] bg-gradient-to-br from-emerald-500/20 via-teal-400/10 to-transparent rounded-full blur-3xl pointer-events-none animate-float-elegant"></div>
          <div className="absolute -left-10 -bottom-20 w-[380px] h-[380px] bg-gradient-to-tr from-amber-500/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute inset-0 bg-pattern-dots opacity-30 pointer-events-none"></div>
          
          <div className="relative z-10 space-y-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.2em] bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399] animate-pulse"></span>
              <span>Curated Luxury Collection</span>
            </div>
            
            <div className="emerald-glow-strong">
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold font-serif-title text-white tracking-tight leading-[1.02]">
                Discover <span className="italic text-gradient-emerald">Exceptional</span><br/>Rooms & Suites
              </h1>
            </div>
            
            <p className="text-sm md:text-lg text-slate-300 leading-relaxed max-w-2xl font-medium pt-2">
              Handpicked luxury suites, boutique hotel rooms, and premier resorts. 
              <span className="text-white font-semibold"> Real-time pricing · Verified listings · Instant confirmation.</span>
            </p>
          </div>

          <div className="relative z-10 pt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={handleAddMoreHotels}
              disabled={addingHotels}
              className="btn-premium inline-flex items-center gap-2.5 bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:from-emerald-300 hover:via-emerald-400 hover:to-teal-400 text-slate-950 px-6 py-3 rounded-2xl text-sm font-black uppercase tracking-wider transition-all shadow-[0_18px_44px_-10px_rgba(16,185,129,0.55)] hover:shadow-[0_24px_54px_-10px_rgba(16,185,129,0.7)] hover:-translate-y-0.5 disabled:opacity-60 animate-gradient-shift relative overflow-hidden"
            >
              <span className="material-symbols-filled text-xl relative z-10">add_business</span>
              <span className="relative z-10">{addingHotels ? "Populating Hotels..." : "Seed Hotels & Rooms"}</span>
            </button>
            <div className="flex items-center gap-3 pl-3 text-slate-400">
              <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-slate-900 bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-[11px] font-black text-white">
                    {['L','M','A'][i-1]}
                  </div>
                ))}
              </div>
              <span className="text-xs font-semibold">Loved by <span className="text-white font-black">2,400+</span> guests</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <section className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <div className="glass-card border border-white/80 rounded-[2rem] p-6 md:p-8 card-shadow-soft space-y-6 gold-emerald-dual noise-overlay relative overflow-hidden border-gradient-emerald">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-2">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-float">
                <span className="material-symbols-filled text-xl">tune</span>
              </div>
              <div>
                <h2 className="text-xl font-black font-serif-title text-gradient-dark">Search & Filters</h2>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Refine Your Perfect Stay</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[11px] font-black px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Live Availability
              </span>
            </div>
          </div>

          <div className="h-px bg-gradient-to-r from-emerald-200 via-slate-200 to-transparent"></div>

          {/* Row 1: Core Search Params */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: 'Check-in Date', icon: 'calendar_today', color: 'emerald', type: 'date', value: checkIn, onChange: (e:any) => setCheckIn(e.target.value) },
              { label: 'Check-out Date', icon: 'event_available', color: 'blue', type: 'date', value: checkOut, onChange: (e:any) => setCheckOut(e.target.value) },
            ].map((field, idx) => (
              <div key={idx} className="space-y-2">
                <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-600">
                  <span className={`material-symbols-filled text-[14px] text-${field.color}-500`}>{field.icon}</span>
                  {field.label}
                </label>
                <div className="relative group">
                  <div className={`absolute inset-0 bg-gradient-to-r from-${field.color}-500 via-${field.color}-400 to-${field.color}-500 rounded-2xl opacity-0 group-focus-within:opacity-15 blur-lg transition-opacity duration-300 pointer-events-none`}></div>
                  <input
                    type={field.type}
                    value={field.value}
                    onChange={field.onChange}
                    className="relative w-full bg-gradient-to-r from-slate-50 to-white border-2 border-slate-200/70 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 focus:border-emerald-400 focus:ring-0 outline-none transition-all duration-300 shadow-inner-premium"
                  />
                </div>
              </div>
            ))}

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-600">
                <span className="material-symbols-filled text-[14px] text-purple-500">group</span>
                Guests
              </label>
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-purple-400 to-purple-500 rounded-2xl opacity-0 group-focus-within:opacity-15 blur-lg transition-opacity duration-300 pointer-events-none"></div>
                <select
                  value={guests}
                  onChange={(e) => setGuests(parseInt(e.target.value))}
                  className="relative w-full bg-gradient-to-r from-slate-50 to-white border-2 border-slate-200/70 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 focus:border-emerald-400 focus:ring-0 outline-none transition-all duration-300 shadow-inner-premium appearance-none pr-10"
                >
                  <option value="1">1 Adult Guest</option>
                  <option value="2">2 Adult Guests</option>
                  <option value="3">3 Adult Guests</option>
                  <option value="4">4+ Guests / Family</option>
                </select>
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <span className="material-symbols-outlined text-[18px]">expand_more</span>
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-600">
                <span className="material-symbols-filled text-[14px] text-amber-500">sort</span>
                Sort Ordering
              </label>
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 rounded-2xl opacity-0 group-focus-within:opacity-15 blur-lg transition-opacity duration-300 pointer-events-none"></div>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="relative w-full bg-gradient-to-r from-slate-50 to-white border-2 border-slate-200/70 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 focus:border-emerald-400 focus:ring-0 outline-none transition-all duration-300 shadow-inner-premium appearance-none pr-10"
                >
                  <option value="default">⭐ Featured / Recommended</option>
                  <option value="price_asc">💰 Price: Low → High</option>
                  <option value="price_desc">💎 Price: High → Low</option>
                  <option value="capacity_desc">👥 Capacity: Large → Small</option>
                </select>
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <span className="material-symbols-outlined text-[18px]">expand_more</span>
                </span>
              </div>
            </div>
          </div>

          {/* Row 2: Price Range & Quick Filter Buttons */}
          <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            {/* Price Range Filter */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-600">
                <span className="material-symbols-filled text-[14px] text-amber-500">payments</span>
                Price Budget ($ / night)
              </label>
              <div className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <input
                    type="number"
                    placeholder="Min Rs"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full bg-gradient-to-r from-slate-50 to-white border-2 border-slate-200/70 rounded-2xl px-4 py-3 text-sm font-semibold focus:border-emerald-400 focus:ring-0 outline-none transition-all duration-300 shadow-inner-premium"
                  />
                </div>
                <span className="text-slate-300 font-black text-lg">—</span>
                <div className="relative flex-1">
                  <input
                    type="number"
                    placeholder="Max Rs"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full bg-gradient-to-r from-slate-50 to-white border-2 border-slate-200/70 rounded-2xl px-4 py-3 text-sm font-semibold focus:border-emerald-400 focus:ring-0 outline-none transition-all duration-300 shadow-inner-premium"
                  />
                </div>
              </div>
            </div>

            {/* Quick Price Shortcuts */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-600">
                <span className="material-symbols-filled text-[14px] text-emerald-500">auto_awesome</span>
                Quick Tiers
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { min: "0", max: "100", label: "Under $100", icon: "🌱" },
                  { min: "100", max: "250", label: "$100 - $250", icon: "✨" },
                  { min: "250", max: "1000", label: "$250+ Luxury", icon: "💎" },
                ].map((tier) => {
                  const isActive = minPrice === tier.min && maxPrice === tier.max
                  return (
                    <button
                      key={tier.label}
                      onClick={() => { setMinPrice(tier.min); setMaxPrice(tier.max) }}
                      className={`inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-2xl font-bold border-2 transition-all duration-300 ${
                        isActive
                          ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-transparent shadow-[0_10px_24px_-8px_rgba(16,185,129,0.5)] hover:-translate-y-0.5"
                          : "bg-gradient-to-r from-slate-50 to-white text-slate-700 border-slate-200/70 hover:border-emerald-300 hover:bg-emerald-50/50 hover:-translate-y-0.5 shadow-inner-premium"
                      }`}
                    >
                      <span>{tier.icon}</span>
                      <span>{tier.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={fetchRooms}
                className="btn-premium flex-1 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:via-emerald-500 hover:to-teal-500 text-white py-3.5 rounded-2xl text-sm font-black uppercase tracking-wider transition-all duration-300 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.5)] hover:shadow-[0_20px_44px_-10px_rgba(16,185,129,0.65)] hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 animate-gradient-shift relative overflow-hidden group"
              >
                <span className="material-symbols-filled text-lg relative z-10">search</span>
                <span className="relative z-10">Apply Filters</span>
              </button>
              <button
                onClick={resetFilters}
                className="px-5 py-3.5 border-2 border-slate-200/70 bg-gradient-to-r from-slate-50 to-white text-slate-600 hover:text-slate-900 hover:border-slate-300 rounded-2xl text-sm font-bold uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 shadow-inner-premium flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">refresh</span>
                Reset
              </button>
            </div>
          </div>

          {/* Row 3: Amenities Filter Chips */}
          <div className="pt-2">
            <label className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-600 mb-3.5">
              <span className="material-symbols-filled text-[14px] text-blue-500">verified</span>
              Amenities & In-Room Features
              <span className="ml-auto text-slate-400 font-semibold normal-case tracking-normal text-[11px]">
                {selectedAmenities.length} selected
              </span>
            </label>
            <div className="flex flex-wrap gap-2.5">
              {AVAILABLE_AMENITIES.map((item) => {
                const isSelected = selectedAmenities.includes(item.id)
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleAmenity(item.id)}
                    className={`group inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border-2 transition-all duration-300 ${
                      isSelected
                        ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-transparent shadow-[0_10px_24px_-8px_rgba(16,185,129,0.45)] hover:-translate-y-0.5 scale-[1.02]"
                        : "bg-gradient-to-r from-slate-50 to-white text-slate-700 border-slate-200/70 hover:border-emerald-300 hover:bg-emerald-50/50 hover:-translate-y-0.5 shadow-inner-premium"
                    }`}
                  >
                    <span className={`material-symbols-${isSelected ? 'filled' : 'outlined'} text-[17px] ${isSelected ? 'text-white' : 'text-emerald-500'} group-hover:scale-110 transition-transform duration-300`}>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Rooms Result Grid */}
      {loading ? (
        <div className="animate-slide-up grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" style={{ animationDelay: '0.15s' }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="glass-card border border-white/80 rounded-[1.75rem] overflow-hidden skeleton-pulse relative">
              <div className="aspect-[4/3] bg-slate-200 w-full" />
              <div className="p-6 space-y-4">
                <div className="h-6 bg-slate-200 w-3/4 rounded-xl" />
                <div className="h-5 bg-slate-200 w-1/2 rounded-lg" />
                <div className="h-12 bg-slate-200 w-full rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
      ) : !rooms || rooms.length === 0 ? (
        <div className="animate-slide-up py-20 text-center max-w-lg mx-auto glass-card rounded-[2rem] border border-white/80 p-10 card-shadow-soft space-y-5 gold-emerald-dual noise-overlay relative overflow-hidden" style={{ animationDelay: '0.15s' }}>
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-50 text-slate-400 inline-flex items-center justify-center mx-auto shadow-inner-premium">
            <span className="material-symbols-outlined text-5xl">filter_alt_off</span>
          </div>
          <div>
            <h2 className="text-2xl font-black font-serif-title text-gradient-dark mb-2">No Matching Rooms Found</h2>
            <p className="text-slate-500 text-sm leading-relaxed font-medium max-w-sm mx-auto">
              We couldn't find available rooms matching your criteria. Try adjusting filters or seed additional hotel properties.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-3">
            <button
              onClick={handleAddMoreHotels}
              disabled={addingHotels}
              className="btn-premium bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white px-6 py-3 rounded-2xl text-sm font-black uppercase tracking-wider transition-all shadow-[0_14px_34px_-10px_rgba(16,185,129,0.5)] hover:shadow-[0_20px_44px_-10px_rgba(16,185,129,0.65)] hover:-translate-y-0.5 disabled:opacity-60 animate-gradient-shift relative overflow-hidden"
            >
              <span className="relative z-10">{addingHotels ? "Adding Hotels..." : "➕ Add Hotels & Rooms"}</span>
            </button>
            <button
              onClick={resetFilters}
              className="px-6 py-3 border-2 border-slate-200/70 bg-gradient-to-r from-slate-50 to-white text-slate-700 rounded-2xl text-sm font-black uppercase tracking-wider transition-all hover:-translate-y-0.5 shadow-inner-premium"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 animate-slide-up" style={{ animationDelay: '0.15s' }}>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <span className="inline-flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981] animate-pulse"></span>
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">
                Showing <span className="text-gradient-emerald text-sm">{rooms.length}</span> Available Luxury Room Options
              </span>
            </span>
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
              <span className="material-symbols-filled text-[14px] text-amber-500">verified</span>
              All listings verified & quality checked
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-7">
            {rooms.map((room, idx) => (
              <div key={room.id} className="animate-slide-up" style={{ animationDelay: `${0.05 * idx}s` }}>
                <RoomCard
                  id={room.id}
                  roomNumber={room.roomNumber}
                  floor={room.floor}
                  roomType={room.roomType}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  guests={guests}
                  pricePerNight={room.pricePerNight}
                  totalPrice={room.totalPrice}
                  nights={room.nights}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}