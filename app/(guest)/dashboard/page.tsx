"use client"

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { formatPrice } from '@/lib/utils/currency'

interface Room {
  id: number
  roomNumber: string
  floor: number
  status: string
}

interface RoomType {
  id: number
  name: string
  description?: string | null
  basePrice: number
  capacity: number
  amenities?: any
  imageUrl?: string | null
  rooms: Room[]
}

interface FoodItem {
  id: number
  name: string
  description?: string | null
  category: string
  price: number
  imageUrl?: string | null
  isAvailable: boolean
}

interface Hotel {
  id: number
  name: string
  description?: string | null
  address?: string | null
  city?: string | null
  country?: string | null
  phone?: string | null
  email?: string | null
  website?: string | null
  facebook?: string | null
  instagram?: string | null
  twitter?: string | null
  whatsapp?: string | null
  imageUrl?: string | null
  totalFloors?: number | null
  totalRooms?: number | null
  availableRooms?: number
  minPrice?: number
  services?: any
  hasDining?: boolean
  diningFacilities?: any
  status: string
  roomTypes?: RoomType[]
  foodItems?: FoodItem[]
}

function DashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const selectedHotelParam = searchParams.get('hotel')

  const [hotels, setHotels] = useState<Hotel[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedHotelId, setSelectedHotelId] = useState<number | null>(
    selectedHotelParam ? parseInt(selectedHotelParam, 10) : null
  )
  const [hotelDetail, setHotelDetail] = useState<Hotel | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState('all')
  const [userName, setUserName] = useState('')
  const [userRole, setUserRole] = useState('guest')
  const [userEmail, setUserEmail] = useState('')

  // Room Quantity state per category
  const [roomQuantityMap, setRoomQuantityMap] = useState<Record<number, number>>({})

  // Food Ordering Drawer state
  const [foodOrderCart, setFoodOrderCart] = useState<Record<number, { item: FoodItem; quantity: number }>>({})
  const [showFoodDrawer, setShowFoodDrawer] = useState(false)
  const [submittingFoodOrder, setSubmittingFoodOrder] = useState(false)
  const [foodOrderSuccess, setFoodOrderSuccess] = useState<string | null>(null)
  const [activeFoodCategory, setActiveFoodCategory] = useState('all')
  const [foodOrderForm, setFoodOrderForm] = useState({
    roomNumber: '101',
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    instructions: '',
  })

  // Auth Login Modal State for Unauthenticated Guests
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authRedirectUrl, setAuthRedirectUrl] = useState<string>('')
  const [authEmail, setAuthEmail] = useState('guest@luxestay.com')
  const [authPassword, setAuthPassword] = useState('guest123')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  // Check auth
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        const name = payload.firstName ? `${payload.firstName} ${payload.lastName || ''}`.trim() : payload.email?.split('@')[0] || 'Guest'
        setUserName(name)
        setUserRole(payload.role || 'guest')
        setUserEmail(payload.email || '')
        setFoodOrderForm((prev) => ({
          ...prev,
          guestName: name,
          guestEmail: payload.email || '',
        }))
      } catch {
        setUserName('')
        setUserRole('guest')
      }
    }
  }, [])

  const handleReserveClick = (targetUrl: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (!token) {
      setAuthRedirectUrl(targetUrl)
      setShowAuthModal(true)
    } else {
      router.push(targetUrl)
    }
  }

  const handleAuthModalLogin = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault()
    const loginEmail = customEmail || authEmail
    const loginPass = customPass || authPassword
    if (!loginEmail || !loginPass) {
      setAuthError('Please enter your email and password')
      return
    }

    setAuthLoading(true)
    setAuthError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPass, role: 'guest' }),
      })

      const data = await res.json()
      if (data.success && data.token) {
        localStorage.setItem('token', data.token)
        if (data.user) localStorage.setItem('user', JSON.stringify(data.user))
        document.cookie = `token=${data.token}; path=/; max-age=604800`
        window.dispatchEvent(new Event('auth-change'))
        
        // Update user local state
        const name = data.user?.firstName ? `${data.user.firstName} ${data.user.lastName || ''}`.trim() : loginEmail.split('@')[0]
        setUserName(name)
        setUserRole(data.user?.role || 'guest')
        setUserEmail(data.user?.email || loginEmail)
        
        setShowAuthModal(false)
        if (authRedirectUrl) {
          router.push(authRedirectUrl)
        }
      } else {
        setAuthError(data.error || 'Invalid credentials')
      }
    } catch {
      setAuthError('Network connection error')
    } finally {
      setAuthLoading(false)
    }
  }

  // Fetch all approved hotels
  useEffect(() => {
    async function fetchHotels() {
      try {
        const res = await fetch('/api/hotels')
        const data = await res.json()
        if (data.success && data.data) {
          setHotels(data.data)
        }
      } catch (err) {
        console.error('Failed to fetch hotels:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchHotels()
  }, [])

  // Sync selected hotel with URL param or state
  useEffect(() => {
    const paramId = searchParams.get('hotel')
    if (paramId) {
      const id = parseInt(paramId, 10)
      if (!isNaN(id)) {
        setSelectedHotelId(id)
      }
    } else {
      setSelectedHotelId(null)
      setHotelDetail(null)
    }
  }, [searchParams])

  // Fetch detailed hotel info when selectedHotelId changes
  useEffect(() => {
    if (!selectedHotelId) {
      setHotelDetail(null)
      return
    }

    async function fetchHotelDetail(id: number) {
      setLoadingDetail(true)
      try {
        const res = await fetch(`/api/hotels/${id}`)
        const data = await res.json()
        if (data.success && data.data) {
          setHotelDetail(data.data)
        } else {
          setHotelDetail(null)
        }
      } catch (err) {
        console.error('Failed to load hotel details:', err)
      } finally {
        setLoadingDetail(false)
      }
    }

    fetchHotelDetail(selectedHotelId)
  }, [selectedHotelId])

  const isExecutiveOrStaff =
    userRole === 'admin' || userRole === 'hotel_manager' || userRole === 'staff'

  const handleSelectHotel = (id: number) => {
    setSelectedHotelId(id)
    router.push(`/dashboard?hotel=${id}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleBackToAllHotels = () => {
    setSelectedHotelId(null)
    setHotelDetail(null)
    router.push('/dashboard')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const handleBackToList = handleBackToAllHotels

  // Room Quantity handlers
  const getRoomQuantity = (roomTypeId: number) => roomQuantityMap[roomTypeId] || 1
  const updateRoomQuantity = (roomTypeId: number, newQty: number, maxAvailable: number) => {
    const validQty = Math.max(1, Math.min(newQty, Math.max(1, maxAvailable)))
    setRoomQuantityMap((prev) => ({ ...prev, [roomTypeId]: validQty }))
  }

  // Food Cart handlers
  const addToFoodCart = (item: FoodItem) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (!token) {
      setAuthRedirectUrl(window.location.pathname + window.location.search)
      setShowAuthModal(true)
      return
    }
    setFoodOrderCart((prev) => {
      const existing = prev[item.id]
      const nextQty = existing ? existing.quantity + 1 : 1
      return { ...prev, [item.id]: { item, quantity: nextQty } }
    })
    setShowFoodDrawer(true)
  }

  const updateFoodQuantity = (itemId: number, delta: number) => {
    setFoodOrderCart((prev) => {
      const existing = prev[itemId]
      if (!existing) return prev
      const nextQty = existing.quantity + delta
      if (nextQty <= 0) {
        const next = { ...prev }
        delete next[itemId]
        return next
      }
      return { ...prev, [itemId]: { ...existing, quantity: nextQty } }
    })
  }

  const foodCartList = Object.values(foodOrderCart)
  const foodCartTotal = isExecutiveOrStaff
    ? 0
    : foodCartList.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0)

  const handlePlaceFoodOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hotelDetail || foodCartList.length === 0) return

    setSubmittingFoodOrder(true)
    setFoodOrderSuccess(null)

    try {
      const itemsPayload = foodCartList.map((entry) => ({
        id: entry.item.id,
        name: entry.item.name,
        price: entry.item.price,
        quantity: entry.quantity,
        category: entry.item.category,
      }))

      const res = await fetch('/api/food-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          hotelId: hotelDetail.id,
          guestName: foodOrderForm.guestName || userName || 'Guest',
          guestEmail: foodOrderForm.guestEmail || userEmail || 'guest@example.com',
          guestPhone: foodOrderForm.guestPhone || undefined,
          roomNumber: foodOrderForm.roomNumber || '101',
          items: itemsPayload,
          instructions: foodOrderForm.instructions || undefined,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setFoodOrderSuccess(`✓ Order #${data.data.id} placed! Kitchen is preparing your meal.`)
        setFoodOrderCart({})
      } else {
        alert(data.error || 'Failed to place food order')
      }
    } catch {
      alert('Network error while placing order')
    } finally {
      setSubmittingFoodOrder(false)
    }
  }

  // Filter hotels by search query and city
  const cities = Array.from(new Set(hotels.map((h) => h.city).filter(Boolean))) as string[]

  const filteredHotels = hotels.filter((hotel) => {
    const matchesCity = selectedCity === 'all' || (hotel.city && hotel.city.toLowerCase() === selectedCity.toLowerCase())
    const matchesSearch =
      searchQuery.trim() === '' ||
      hotel.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (hotel.city && hotel.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (hotel.description && hotel.description.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCity && matchesSearch
  })

  // Filter out any spa or gym services from services list
  const sanitizeServices = (services: any): string[] => {
    if (!services) return []
    let list: string[] = []
    if (Array.isArray(services)) {
      list = services.map((s) => String(s))
    } else if (typeof services === 'string') {
      try {
        const parsed = JSON.parse(services)
        if (Array.isArray(parsed)) list = parsed.map((s) => String(s))
        else list = [services]
      } catch {
        list = [services]
      }
    }
    return list.filter(
      (s) => !/spa|gym|wellness|massage|sauna|fitness/i.test(s)
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-16 font-sans">
      <div className="max-w-7xl mx-auto px-4 md:px-8 animate-fade-in-scale">
        {/* MANAGER CONSOLE ALERT BANNER FOR LOGGED-IN MANAGERS */}
        {userRole === 'hotel_manager' && (
          <div className="mb-6 p-4 bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center font-bold text-lg text-white shrink-0">
                👔
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Logged in as Hotel Manager</h3>
                <p className="text-xs text-slate-300">You are currently viewing the Guest Booking Portal. Open your Manager Portal to manage building layout, room inventory, receptionist staff, and expenses.</p>
              </div>
            </div>
            <Link
              href="/manager"
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all self-start sm:self-center shrink-0"
            >
              Open Manager Console →
            </Link>
          </div>
        )}

        {/* TOP BAR / BREADCRUMB */}
        <div className="glass-card border-gradient-emerald relative rounded-2xl px-6 py-4 mb-8 animate-slide-up flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <Link href="/" className="text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1.5 font-medium">
              <span className="material-symbols-outlined text-[18px]">home</span>
              Home
            </Link>
            <span className="material-symbols-outlined text-slate-300 text-[16px]">chevron_right</span>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <span className="material-symbols-outlined text-white text-[18px]">apartment</span>
              </div>
              <span className="font-bold text-slate-800">Hotel Dashboard</span>
            </div>
            {selectedHotelId && hotelDetail && (
              <>
                <span className="material-symbols-outlined text-slate-300 text-[16px]">chevron_right</span>
                <span className="font-bold text-emerald-700 truncate max-w-[200px] md:max-w-xs">{hotelDetail.name}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isExecutiveOrStaff && (
              <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                👑 Free Executive Privileges
              </span>
            )}
            <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
              Welcome, <span className="font-bold text-slate-800">{userName || 'Guest'}</span>
            </span>
            <Link
              href="/my-bookings"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-4 py-2 rounded-full transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              My Bookings
            </Link>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* VIEW 1: HOTEL DETAIL VIEW (When a hotel is selected)          */}
        {/* ------------------------------------------------------------- */}
        {selectedHotelId && (
          <div className="animate-slide-up space-y-8">
            {/* Back button */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackToList}
                className="btn-premium inline-flex items-center gap-2.5 bg-white/90 hover:bg-white text-slate-800 px-6 py-3 rounded-full font-bold text-sm shadow-md border border-slate-200/80 transition-all group cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px] group-hover:-translate-x-1 transition-transform text-emerald-600">arrow_back</span>
                Back to All Hotels
              </button>
            </div>

            {loadingDetail || !hotelDetail ? (
              <div className="glass-card rounded-3xl p-10 text-center animate-pulse">
                <div className="h-64 bg-slate-200/60 rounded-3xl mb-6" />
                <div className="h-8 bg-slate-200/60 rounded w-1/2 mx-auto mb-4" />
                <div className="h-4 bg-slate-200/60 rounded w-1/3 mx-auto" />
              </div>
            ) : (
              <>
                {/* HOTEL HERO BANNER */}
                <div className="relative rounded-[2.5rem] overflow-hidden card-shadow-strong border border-white/20">
                  <div
                    className="h-80 md:h-[420px] bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${hotelDetail.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600&h=900&fit=crop'})`,
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                  
                  <div className="absolute top-6 left-6 flex flex-wrap items-center gap-2.5 z-10">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full shadow-lg">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      Verified Luxury Hotel
                    </span>
                    {hotelDetail.hasDining && (
                      <span className="inline-flex items-center gap-1.5 bg-amber-500 text-slate-950 text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full shadow-lg">
                        <span className="material-symbols-filled text-[15px]">restaurant</span>
                        Fine Dining & Room Service
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-8 left-6 md:left-10 right-6 md:right-10 z-10">
                    <div className="flex flex-wrap items-end justify-between gap-6">
                      <div className="max-w-3xl">
                        <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold mb-2">
                          <span className="material-symbols-outlined text-[18px]">location_on</span>
                          <span>{hotelDetail.address || hotelDetail.city || 'Islamabad, Pakistan'}</span>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <span key={s} className="material-symbols-filled text-amber-400 text-[16px]">star</span>
                            ))}
                          </div>
                        </div>
                        <h1 className="font-serif-title text-3xl md:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-tight">
                          {hotelDetail.name}
                        </h1>
                      </div>

                      {hotelDetail.minPrice ? (
                        <div className="glass-card-dark bg-slate-900/80 backdrop-blur-xl border border-white/20 px-6 py-4 rounded-3xl text-right">
                          <p className="text-xs text-white/60 font-bold uppercase tracking-wider mb-0.5">Starting From</p>
                          <p className="font-serif-title text-2xl md:text-3xl font-bold text-gradient-gold">
                            {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(hotelDetail.minPrice)}
                          </p>
                          <p className="text-[11px] text-white/50">{isExecutiveOrStaff ? 'Executive Privilege' : 'per night + taxes'}</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* HOTEL STATS & QUICK INFO */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="glass-card rounded-2xl p-5 border border-slate-200/70">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <span className="material-symbols-filled text-[24px]">hotel</span>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Total Rooms</p>
                        <p className="text-xl font-bold text-slate-900">{hotelDetail.totalRooms || hotelDetail.roomTypes?.reduce((a, r) => a + r.rooms.length, 0) || '20+'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card rounded-2xl p-5 border border-slate-200/70">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <span className="material-symbols-filled text-[24px]">layers</span>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Floors</p>
                        <p className="text-xl font-bold text-slate-900">{hotelDetail.totalFloors || 3} Floors</p>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card rounded-2xl p-5 border border-slate-200/70">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                        <span className="material-symbols-filled text-[24px]">location_city</span>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">City</p>
                        <p className="text-xl font-bold text-slate-900">{hotelDetail.city || 'Islamabad'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card rounded-2xl p-5 border border-slate-200/70">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                        <span className="material-symbols-filled text-[24px]">verified</span>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Status</p>
                        <p className="text-xl font-bold text-emerald-600 uppercase text-sm font-black tracking-wider">Verified Hotel</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* OVERVIEW & CONTACT SECTION */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left 2 Cols: Description & Amenities */}
                  <div className="lg:col-span-2 space-y-8">
                    {/* Description */}
                    <div className="glass-card rounded-3xl p-8 border border-slate-200/80 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-700">
                          <span className="material-symbols-filled text-[22px]">info</span>
                        </div>
                        <h2 className="font-serif-title text-2xl font-bold text-slate-900">About {hotelDetail.name}</h2>
                      </div>
                      <p className="text-slate-600 leading-relaxed font-normal text-base whitespace-pre-line">
                        {hotelDetail.description ||
                          'Experience premium comfort and warm hospitality. Each suite is designed with modern conveniences and exquisite craftsmanship to ensure an unforgettable stay.'}
                      </p>
                    </div>

                    {/* Hotel Amenities & Services */}
                    <div className="glass-card rounded-3xl p-8 border border-slate-200/80 space-y-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-700">
                          <span className="material-symbols-filled text-[22px]">room_service</span>
                        </div>
                        <div>
                          <h2 className="font-serif-title text-2xl font-bold text-slate-900">Hotel Amenities & Services</h2>
                          <p className="text-xs text-slate-400 font-semibold">Curated for your luxury stay</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {[
                          { name: 'High-Speed WiFi', icon: 'wifi' },
                          { name: '24/7 Room Service', icon: 'room_service' },
                          { name: 'Valet Parking', icon: 'local_parking' },
                          { name: 'Concierge Desk', icon: 'support_agent' },
                          { name: 'Airport Shuttle', icon: 'airport_shuttle' },
                          { name: 'Executive Lounge', icon: 'apartment' },
                          ...sanitizeServices(hotelDetail.services).map((s) => ({ name: s, icon: 'check_circle' })),
                        ]
                          .filter((item, index, self) => index === self.findIndex((t) => t.name === item.name))
                          .slice(0, 9)
                          .map((amenity, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/70 border border-slate-200/60 shadow-sm"
                            >
                              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-[18px]">{amenity.icon}</span>
                              </div>
                              <span className="text-xs font-bold text-slate-700">{amenity.name}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Col: Contact & Social Media */}
                  <div className="space-y-6">
                    <div className="glass-card rounded-3xl p-8 border border-slate-200/80 space-y-6">
                      <h3 className="font-serif-title text-xl font-bold text-slate-900 border-b border-slate-200/70 pb-4">
                        Direct Hotel Contacts
                      </h3>

                      <div className="space-y-4 text-sm">
                        {hotelDetail.address && (
                          <div className="flex items-start gap-3">
                            <span className="material-symbols-outlined text-emerald-600 mt-0.5 text-[20px]">location_on</span>
                            <div>
                              <p className="text-xs font-bold text-slate-400 uppercase">Address</p>
                              <p className="text-slate-800 font-semibold">{hotelDetail.address}</p>
                            </div>
                          </div>
                        )}

                        {hotelDetail.phone && (
                          <div className="flex items-start gap-3">
                            <span className="material-symbols-outlined text-emerald-600 mt-0.5 text-[20px]">call</span>
                            <div>
                              <p className="text-xs font-bold text-slate-400 uppercase">Phone</p>
                              <a href={`tel:${hotelDetail.phone}`} className="text-slate-800 font-semibold hover:text-emerald-600 transition-colors">
                                {hotelDetail.phone}
                              </a>
                            </div>
                          </div>
                        )}

                        {hotelDetail.email && (
                          <div className="flex items-start gap-3">
                            <span className="material-symbols-outlined text-emerald-600 mt-0.5 text-[20px]">mail</span>
                            <div>
                              <p className="text-xs font-bold text-slate-400 uppercase">Email</p>
                              <a href={`mailto:${hotelDetail.email}`} className="text-slate-800 font-semibold hover:text-emerald-600 transition-colors">
                                {hotelDetail.email}
                              </a>
                            </div>
                          </div>
                        )}

                        {/* Social Media Links */}
                        {(hotelDetail.facebook || hotelDetail.instagram || hotelDetail.twitter) && (
                          <div className="pt-3 border-t border-slate-100 space-y-2">
                            <p className="text-xs font-bold uppercase text-slate-400 tracking-wider">Social Channels</p>
                            <div className="flex flex-wrap gap-2">
                              {hotelDetail.facebook && (
                                <a
                                  href={hotelDetail.facebook.startsWith('http') ? hotelDetail.facebook : `https://${hotelDetail.facebook}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all flex items-center gap-1 border border-blue-200"
                                >
                                  <span>Facebook</span>
                                </a>
                              )}
                              {hotelDetail.instagram && (
                                <a
                                  href={hotelDetail.instagram.startsWith('http') ? hotelDetail.instagram : `https://${hotelDetail.instagram}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold transition-all flex items-center gap-1 border border-pink-200"
                                >
                                  <span>Instagram</span>
                                </a>
                              )}
                              {hotelDetail.twitter && (
                                <a
                                  href={hotelDetail.twitter.startsWith('http') ? hotelDetail.twitter : `https://${hotelDetail.twitter}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all flex items-center gap-1 border border-slate-300"
                                >
                                  <span>X (Twitter)</span>
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-2">
                        <a
                          href={`https://wa.me/${(hotelDetail.whatsapp || '923465723593').replace(/[^0-9]/g, '')}?text=Hello%2C%20I%20am%20interested%20in%20reserving%20at%20${encodeURIComponent(hotelDetail.name)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-premium w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3.5 rounded-2xl shadow-lg text-xs uppercase tracking-wider transition-all cursor-pointer"
                        >
                          <span className="material-symbols-filled text-[18px]">chat</span>
                          WhatsApp Hotel Concierge
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AVAILABLE ROOMS & SUITES (WITH ROOM QUANTITY SELECTION) */}
                <div className="space-y-6 pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <span className="material-symbols-filled text-white text-[22px]">king_bed</span>
                      </div>
                      <div>
                        <h2 className="font-serif-title text-2xl md:text-3xl font-bold text-slate-900">
                          Rooms & Suites at {hotelDetail.name}
                        </h2>
                        <p className="text-xs text-slate-400 font-semibold tracking-widest uppercase">
                          Choose your sanctuary & select unit quantity
                        </p>
                      </div>
                    </div>
                  </div>

                  {hotelDetail.roomTypes && hotelDetail.roomTypes.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {hotelDetail.roomTypes.map((rt) => {
                        const availableCount = rt.rooms ? rt.rooms.filter((r) => r.status === 'available').length : 0
                        const firstAvailableRoom = rt.rooms?.find((r) => r.status === 'available') || rt.rooms?.[0]
                        const selectedQty = getRoomQuantity(rt.id)
                        const totalPriceForSelectedQty = isExecutiveOrStaff ? 0 : rt.basePrice * selectedQty

                        return (
                          <div
                            key={rt.id}
                            className="glass-card rounded-[2.5rem] overflow-hidden border border-slate-200/80 hover:border-emerald-300 card-hover-glow group flex flex-col justify-between transition-all duration-500"
                          >
                            <div>
                              <div className="relative h-56 overflow-hidden bg-slate-100">
                                <div
                                  className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-700"
                                  style={{
                                    backgroundImage: `url(${rt.imageUrl || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=600&fit=crop'})`,
                                  }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                                
                                <div className="absolute top-4 left-4">
                                  <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-md ${availableCount > 0 ? 'bg-emerald-500/90 text-white' : 'bg-rose-500/90 text-white'}`}>
                                    {availableCount > 0 ? `${availableCount} Available` : 'Fully Booked'}
                                  </span>
                                </div>

                                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                                  <span className="text-xs font-semibold flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[16px]">group</span>
                                    Up to {rt.capacity} Guests / Suite
                                  </span>
                                </div>
                              </div>

                              <div className="p-6 space-y-4">
                                <div>
                                  <h3 className="font-serif-title text-2xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                                    {rt.name}
                                  </h3>
                                  {rt.description && (
                                    <p className="text-slate-500 text-xs leading-relaxed line-clamp-2 mt-1">
                                      {rt.description}
                                    </p>
                                  )}
                                </div>

                                {/* QUANTITY SELECTOR */}
                                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/70 flex items-center justify-between">
                                  <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                      Book Quantity
                                    </span>
                                    <span className="text-xs font-bold text-slate-800">
                                      {selectedQty} {selectedQty === 1 ? 'Room' : 'Rooms'}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
                                    <button
                                      type="button"
                                      disabled={selectedQty <= 1}
                                      onClick={() => updateRoomQuantity(rt.id, selectedQty - 1, availableCount)}
                                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 font-bold text-xs text-slate-700 flex items-center justify-center cursor-pointer"
                                    >
                                      -
                                    </button>
                                    <span className="w-6 text-center font-bold text-xs text-slate-900">{selectedQty}</span>
                                    <button
                                      type="button"
                                      disabled={availableCount > 0 && selectedQty >= availableCount}
                                      onClick={() => updateRoomQuantity(rt.id, selectedQty + 1, availableCount)}
                                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 font-bold text-xs text-slate-700 flex items-center justify-center cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                <div className="pt-2 flex items-baseline justify-between border-t border-slate-100">
                                  <div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                      {selectedQty > 1 ? `Total (${selectedQty} Rooms)` : 'Nightly Rate'}
                                    </p>
                                    <p className="font-serif-title text-2xl font-bold text-gradient-emerald">
                                      {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(totalPriceForSelectedQty)}
                                    </p>
                                  </div>
                                  <p className="text-xs text-slate-400 font-medium">
                                    {isExecutiveOrStaff ? 'Executive Privilege' : '/ night'}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="p-6 pt-0">
                              {firstAvailableRoom ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReserveClick(
                                      `/booking?roomId=${firstAvailableRoom.id}&roomCount=${selectedQty}&guests=${rt.capacity}&price=${rt.basePrice}&total=${totalPriceForSelectedQty}&nights=1&roomName=${encodeURIComponent(rt.name)}`
                                    )
                                  }
                                  className="btn-premium w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold py-3.5 rounded-2xl text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all cursor-pointer"
                                >
                                  <span>{isExecutiveOrStaff ? `Reserve ${selectedQty} Room(s) Free` : `View & Reserve ${selectedQty} Room(s)`}</span>
                                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                </button>
                              ) : (
                                <button
                                  disabled
                                  className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-400 font-bold py-3.5 rounded-2xl text-xs uppercase tracking-wider cursor-not-allowed"
                                >
                                  <span>Fully Booked</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="glass-card rounded-3xl p-10 text-center border border-slate-200/70">
                      <span className="material-symbols-outlined text-slate-300 text-[48px] mb-2">hotel</span>
                      <p className="text-slate-600 font-semibold mb-4">No room categories listed for this hotel yet.</p>
                    </div>
                  )}
                </div>

                {/* FOOD & DINING SECTION (IN-ROOM FOOD MENU & ORDERING) */}
                {hotelDetail.hasDining && hotelDetail.foodItems && hotelDetail.foodItems.length > 0 && (
                  <div className="space-y-6 pt-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20 text-white font-bold text-xl">
                          🍽️
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="font-serif-title text-2xl md:text-3xl font-bold text-slate-900">
                              Dining & In-Room Cuisine
                            </h2>
                            <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-md">
                              {hotelDetail.foodItems.length} Dishes
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium">
                            Gourmet dishes and refreshments prepared fresh and delivered directly to your suite.
                          </p>
                        </div>
                      </div>

                      {foodCartList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowFoodDrawer(true)}
                          className="px-5 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center gap-2 animate-bounce cursor-pointer self-start sm:self-auto"
                        >
                          <span className="material-symbols-outlined text-base">shopping_bag</span>
                          <span>View Food Order ({foodCartList.reduce((a, b) => a + b.quantity, 0)} items)</span>
                        </button>
                      )}
                    </div>

                    {/* CATEGORY FILTER PILLS */}
                    <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200/80">
                      {[
                        { id: 'all', label: 'All Dishes', icon: '🍽️' },
                        { id: 'breakfast', label: 'Breakfast', icon: '🥐' },
                        { id: 'lunch', label: 'Lunch', icon: '🍲' },
                        { id: 'dinner', label: 'Dinner', icon: '🍛' },
                        { id: 'snack', label: 'Snacks & Bites', icon: '🥪' },
                        { id: 'dessert', label: 'Desserts', icon: '🍰' },
                        { id: 'beverage', label: 'Beverages', icon: '🥤' },
                      ].map((cat) => {
                        const items = hotelDetail.foodItems || []
                        const count = cat.id === 'all'
                          ? items.length
                          : items.filter((i) => i.category.toLowerCase() === cat.id).length

                        if (count === 0 && cat.id !== 'all') return null

                        const isActive = (activeFoodCategory || 'all') === cat.id
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveFoodCategory(cat.id)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                              isActive
                                ? 'bg-slate-900 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-white hover:text-slate-900'
                            }`}
                          >
                            <span>{cat.icon}</span>
                            <span>{cat.label}</span>
                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${isActive ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-600'}`}>
                              {count}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    {/* DISHES LIST / GRID */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {hotelDetail.foodItems
                        .filter((item) => {
                          if (!activeFoodCategory || activeFoodCategory === 'all') return true
                          return item.category.toLowerCase() === activeFoodCategory.toLowerCase()
                        })
                        .map((item) => {
                          const categoryConfig: Record<string, { badge: string; bg: string; icon: string }> = {
                            breakfast: { badge: 'Breakfast', bg: 'bg-amber-50 text-amber-900 border-amber-200', icon: '🥐' },
                            lunch: { badge: 'Lunch Special', bg: 'bg-emerald-50 text-emerald-900 border-emerald-200', icon: '🍲' },
                            dinner: { badge: 'Chef Dinner', bg: 'bg-blue-50 text-blue-900 border-blue-200', icon: '🍛' },
                            snack: { badge: 'Quick Bites', bg: 'bg-purple-50 text-purple-900 border-purple-200', icon: '🥪' },
                            dessert: { badge: 'Sweet Treats', bg: 'bg-pink-50 text-pink-900 border-pink-200', icon: '🍰' },
                            beverage: { badge: 'Beverage', bg: 'bg-teal-50 text-teal-900 border-teal-200', icon: '🥤' },
                          }
                          const catInfo = categoryConfig[item.category.toLowerCase()] || {
                            badge: item.category,
                            bg: 'bg-slate-100 text-slate-800 border-slate-200',
                            icon: '🍽️',
                          }

                          return (
                            <div
                              key={item.id}
                              className="glass-card rounded-[2rem] border border-slate-200/80 p-6 flex flex-col justify-between space-y-4 hover:border-amber-400/80 hover:shadow-lg transition-all duration-300 group bg-white"
                            >
                              <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${catInfo.bg}`}>
                                    <span>{catInfo.icon}</span>
                                    <span>{catInfo.badge}</span>
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200/60">
                                    In-Room Delivery
                                  </span>
                                </div>

                                <div>
                                  <h4 className="font-bold text-slate-900 text-lg font-serif-title group-hover:text-amber-800 transition-colors leading-snug">
                                    {item.name}
                                  </h4>
                                  {item.description ? (
                                    <p className="text-slate-600 text-xs leading-relaxed mt-2 font-normal">
                                      {item.description}
                                    </p>
                                  ) : (
                                    <p className="text-slate-400 text-xs italic mt-1">Freshly prepared to order.</p>
                                  )}
                                </div>
                              </div>

                              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                                <div>
                                  <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                                    Price
                                  </span>
                                  <p className="font-serif-title font-bold text-lg text-emerald-800">
                                    {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(item.price)}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => addToFoodCart(item)}
                                  className="px-4 py-2.5 bg-slate-900 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer hover:shadow-md"
                                >
                                  <span>+</span>
                                  <span>Add to Order</span>
                                </button>
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  </div>
                )}

                {hotelDetail.hasDining && (!hotelDetail.foodItems || hotelDetail.foodItems.length === 0) && (
                  <div className="pt-8">
                    <div className="glass-card rounded-3xl p-8 border border-amber-200/80 bg-amber-50/40 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-800 flex items-center justify-center font-bold text-2xl">
                          🍽️
                        </div>
                        <div>
                          <h3 className="font-serif-title text-2xl font-bold text-slate-900">In-House Dining & Executive Room Service</h3>
                          <p className="text-xs text-slate-600">Fresh gourmet dishes, breakfast buffets, and suite refreshments are available at this luxury property.</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        {Array.isArray(hotelDetail.diningFacilities) && hotelDetail.diningFacilities.length > 0 ? (
                          hotelDetail.diningFacilities.map((fac: any, idx: number) => (
                            <span key={idx} className="px-3 py-1 bg-white border border-amber-300 text-amber-900 font-bold rounded-xl text-xs">
                              ✨ {String(fac)}
                            </span>
                          ))
                        ) : (
                          <>
                            <span className="px-3 py-1 bg-white border border-amber-300 text-amber-900 font-bold rounded-xl text-xs">✨ Executive Breakfast Buffet</span>
                            <span className="px-3 py-1 bg-white border border-amber-300 text-amber-900 font-bold rounded-xl text-xs">✨ 24/7 Suite Room Service</span>
                            <span className="px-3 py-1 bg-white border border-amber-300 text-amber-900 font-bold rounded-xl text-xs">✨ Gourmet Beverages & Refreshments</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 2: ALL HOTELS LISTING (Dashboard Main View)              */}
        {/* ------------------------------------------------------------- */}
        {!selectedHotelId && (
          <div className="space-y-8 animate-slide-up">
            {/* HERO EXPLORER BANNER */}
            <section className="relative rounded-[2.5rem] overflow-hidden card-shadow-strong p-8 md:p-12 border border-white/20">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&h=700&fit=crop')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-emerald-950/70" />
              
              <div className="relative z-10 max-w-2xl space-y-4">
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Luxury Hotel Directory
                </div>
                <h1 className="font-serif-title text-4xl md:text-6xl font-bold text-white leading-tight">
                  Discover Our <br />
                  <span className="italic text-gradient-gold">Exclusive Hotels</span>
                </h1>
                <p className="text-white/80 text-base leading-relaxed font-light">
                  Explore verified luxury properties. Select any hotel below to view detailed suites, amenities, and reserve your stay.
                </p>
              </div>
            </section>

            {/* SEARCH & CITY FILTER BAR */}
            <div className="glass-card rounded-2xl p-4 md:p-6 border border-slate-200/80 space-y-4">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                {/* Search input */}
                <div className="relative w-full md:w-96">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search hotel by name or city..."
                    className="w-full pl-12 pr-4 py-3 bg-white/80 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* City filters */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                  <button
                    onClick={() => setSelectedCity('all')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer ${
                      selectedCity === 'all'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'bg-white/80 text-slate-600 hover:bg-emerald-50 border border-slate-200'
                    }`}
                  >
                    All Locations ({hotels.length})
                  </button>
                  {cities.map((city) => (
                    <button
                      key={city}
                      onClick={() => setSelectedCity(city)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer ${
                        selectedCity.toLowerCase() === city.toLowerCase()
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'bg-white/80 text-slate-600 hover:bg-emerald-50 border border-slate-200'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* HOTEL GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredHotels.map((hotel) => (
                <div
                  key={hotel.id}
                  onClick={() => handleSelectHotel(hotel.id)}
                  className="glass-card rounded-[2.5rem] overflow-hidden border border-slate-200/80 hover:border-emerald-400 card-hover-glow transition-all duration-500 flex flex-col justify-between cursor-pointer group shadow-sm hover:shadow-xl"
                >
                  <div>
                    <div className="h-56 w-full bg-slate-100 relative overflow-hidden">
                      <div
                        className="w-full h-full bg-cover bg-center group-hover:scale-110 transition-transform duration-700"
                        style={{
                          backgroundImage: `url(${hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=500&fit=crop'})`,
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                      <div className="absolute top-4 left-4">
                        <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-md">
                          Verified
                        </span>
                      </div>
                      <div className="absolute bottom-4 left-4 text-white">
                        <p className="text-xs font-semibold text-amber-300">📍 {hotel.city || 'Islamabad'}, {hotel.country || 'Pakistan'}</p>
                      </div>
                    </div>

                    <div className="p-6 space-y-3">
                      <h3 className="font-serif-title font-bold text-2xl text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {hotel.name}
                      </h3>
                      <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed">
                        {hotel.description || 'Luxury property with world-class hospitality and amenities.'}
                      </p>

                      <div className="pt-2 flex flex-wrap gap-1.5">
                        {hotel.hasDining && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            🍽️ In-House Dining
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          🛏️ {hotel.roomTypes?.length || 0} Suites
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <button
                      type="button"
                      className="w-full py-3.5 bg-slate-900 group-hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <span>View Rooms & Dining</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* IN-ROOM DINING FOOD ORDERING DRAWER / MODAL                   */}
      {/* ------------------------------------------------------------- */}
      {showFoodDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-lg w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden space-y-0">
            {/* Drawer Header */}
            <div className="p-6 bg-gradient-to-r from-amber-600 to-orange-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
                  <span className="material-symbols-filled text-2xl">restaurant</span>
                </div>
                <div>
                  <h3 className="font-serif-title font-bold text-xl text-white">In-Room Food Order</h3>
                  <p className="text-[11px] text-amber-100">Gourmet room service delivery</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowFoodDrawer(false)}
                className="w-9 h-9 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {foodOrderSuccess ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-3">
                  <span className="material-symbols-outlined text-4xl text-emerald-600">check_circle</span>
                  <h4 className="font-bold text-emerald-900 text-lg">Order Confirmed!</h4>
                  <p className="text-xs text-emerald-800">{foodOrderSuccess}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFoodOrderSuccess(null)
                      setShowFoodDrawer(false)
                    }}
                    className="px-6 py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl uppercase tracking-wider cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePlaceFoodOrder} className="space-y-4">
                  {/* Executive Banner */}
                  {isExecutiveOrStaff && (
                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl flex items-center gap-2 text-xs">
                      <span className="text-lg">👑</span>
                      <div>
                        <p className="font-bold text-amber-900 uppercase text-[10px]">Executive Privilege Applied</p>
                        <p className="text-amber-800 font-semibold">Food orders are 100% complimentary (PKR 0)</p>
                      </div>
                    </div>
                  )}

                  {/* Cart Items List */}
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Selected Dishes:</p>
                    {foodCartList.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No dishes added yet.</p>
                    ) : (
                      foodCartList.map((entry) => (
                        <div
                          key={entry.item.id}
                          className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{entry.item.name}</p>
                            <p className="text-[11px] text-emerald-700 font-semibold">
                              {isExecutiveOrStaff ? 'Free' : formatPrice(entry.item.price * entry.quantity)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => updateFoodQuantity(entry.item.id, -1)}
                              className="w-6 h-6 rounded bg-slate-100 font-bold text-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-bold text-slate-900">{entry.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateFoodQuantity(entry.item.id, 1)}
                              className="w-6 h-6 rounded bg-slate-100 font-bold text-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Room Number & Guest Info */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                        Room Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={foodOrderForm.roomNumber}
                        onChange={(e) => setFoodOrderForm({ ...foodOrderForm, roomNumber: e.target.value })}
                        placeholder="e.g. 101"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                        Phone / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={foodOrderForm.guestPhone}
                        onChange={(e) => setFoodOrderForm({ ...foodOrderForm, guestPhone: e.target.value })}
                        placeholder="+92 3..."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                      Dietary Notes / Special Instructions
                    </label>
                    <textarea
                      rows={2}
                      value={foodOrderForm.instructions}
                      onChange={(e) => setFoodOrderForm({ ...foodOrderForm, instructions: e.target.value })}
                      placeholder="e.g. Extra spicy, no cutlery needed, deliver at 8:00 PM..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {/* Total & Submit */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Total Bill</span>
                      <p className="font-serif-title text-xl font-bold text-slate-900">
                        {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(foodCartTotal)}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingFoodOrder || foodCartList.length === 0}
                      className="px-6 py-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {submittingFoodOrder ? 'Sending to Kitchen...' : 'Place In-Room Order ➔'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MODAL: AUTHENTICATION REQUIRED TO PROCEED TO CHECKOUT                     */}
      {/* ========================================================================= */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden space-y-0 my-8">
            {/* Header */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-950 p-7 text-white relative">
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="absolute top-6 right-6 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer text-xs"
              >
                ✕
              </button>

              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xl mb-3 border border-emerald-500/30">
                🔒
              </div>
              <h3 className="text-2xl font-black font-serif-title tracking-tight text-white">
                Sign In Required
              </h3>
              <p className="text-xs text-white/70 mt-1 leading-relaxed">
                Please log in to your account to reserve your suite, view bookings, and secure checkout.
              </p>
            </div>

            {/* Content & Quick Login */}
            <div className="p-6 sm:p-7 space-y-5">
              {/* Quick 1-Click Demo Fill Buttons */}
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Instant Demo Access:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAuthModalLogin(undefined, 'guest@luxestay.com', 'guest123')}
                    className="p-2.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl text-center transition-all cursor-pointer group"
                  >
                    <span className="text-xs block">👤</span>
                    <span className="text-[11px] font-bold text-slate-800 group-hover:text-emerald-800 block">Guest</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAuthModalLogin(undefined, 'manager@grandislamabad.com', 'manager123')}
                    className="p-2.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl text-center transition-all cursor-pointer group"
                  >
                    <span className="text-xs block">🏢</span>
                    <span className="text-[11px] font-bold text-slate-800 group-hover:text-emerald-800 block">Manager</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAuthModalLogin(undefined, 'amirayub011@gmail.com', '1234567')}
                    className="p-2.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl text-center transition-all cursor-pointer group"
                  >
                    <span className="text-xs block">👑</span>
                    <span className="text-[11px] font-bold text-slate-800 group-hover:text-emerald-800 block">Admin</span>
                  </button>
                </div>
              </div>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[10px] uppercase font-bold text-slate-400 absolute">or sign in with email</span>
              </div>

              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuthModalLogin} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {authLoading ? 'Signing In...' : 'Sign In & Proceed to Reservation ➔'}
                </button>
              </form>

              <div className="pt-2 text-center text-xs text-slate-500">
                <span>Don&apos;t have an account? </span>
                <Link
                  href={`/signup?redirect=${encodeURIComponent(authRedirectUrl || '/dashboard')}`}
                  className="text-emerald-700 font-bold hover:underline"
                >
                  Create Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading hotel sanctuary...</div>}>
      <DashboardContent />
    </Suspense>
  )
}
