"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ImageUpload from '@/components/ui/ImageUpload'

interface ManagerInfo {
  id?: number | null
  name: string
  firstName?: string
  lastName?: string
  email: string
  phone?: string | null
  isEmailVerified?: boolean
  createdAt?: string
}

interface RoomTypeItem {
  name: string
  basePrice: number
  capacity: number
  imageUrl?: string
  roomCount: number
  amenities?: string[]
  rooms?: { roomNumber: string; floor: number }[]
}

interface FoodItemInput {
  name: string
  category: string
  price: number
  description: string
  imageUrl?: string
}

interface Hotel {
  id: number
  name: string
  description: string
  city: string
  country?: string
  address: string
  status: string
  imageUrl: string
  totalFloors: number
  totalRooms: number
  availableRooms: number
  occupiedRooms: number
  services: string[]
  hasDining: boolean
  diningFacilities: string[]
  isFeatured?: boolean
  manager: ManagerInfo | null
  roomTypes: { id: number; name: string; basePrice: number; capacity: number; roomCount: number }[]
  foodItemsCount: number
}

interface UserOption {
  id: number
  email: string
  firstName: string
  lastName: string
  phone?: string | null
  role: string
  hotel?: { id: number; name: string } | null
}

const serviceOptions = [
  'Free High-Speed WiFi',
  'Valet Parking',
  '24/7 Front Desk',
  'Air Conditioning',
  'Room Service',
  'Swimming Pool',
  'Airport Shuttle',
  'Business Center & Lounge',
  'Laundry & Dry Cleaning',
  'Concierge Service',
]

const diningFacilityOptions = [
  'Breakfast',
  'Lunch',
  'Dinner',
  '24/7 Room Dining',
  'Grand Buffet',
  'High Tea',
]

export default function AdminHotelsPage() {
  const router = useRouter()
  const [hotels, setHotels] = useState<Hotel[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [deletingId, setDeletingId] = useState<number | null>(null)

  // Inspector modal for manager details
  const [selectedManagerModalData, setSelectedManagerModalData] = useState<{
    manager: ManagerInfo
    hotelName: string
    hotelCity?: string
  } | null>(null)

  // Featured Hotels Showcase state
  const [togglingFeaturedId, setTogglingFeaturedId] = useState<number | null>(null)
  const [showShowcaseModal, setShowShowcaseModal] = useState(false)
  const [selectedShowcaseIds, setSelectedShowcaseIds] = useState<number[]>([])
  const [savingShowcase, setSavingShowcase] = useState(false)

  // Toggle single hotel featured status
  async function toggleFeaturedHotel(hotelId: number, currentStatus: boolean) {
    setTogglingFeaturedId(hotelId)
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ isFeatured: !currentStatus }),
      })
      const data = await res.json()
      if (data.success) {
        setHotels((prev) =>
          prev.map((h) => (h.id === hotelId ? { ...h, isFeatured: !currentStatus } : h))
        )
      } else {
        alert(data.error || 'Failed to update featured status')
      }
    } catch {
      alert('Network error')
    } finally {
      setTogglingFeaturedId(null)
    }
  }

  // Open Showcase Bulk Modal
  function openShowcaseModal() {
    setSelectedShowcaseIds(hotels.filter((h) => h.isFeatured).map((h) => h.id))
    setShowShowcaseModal(true)
  }

  // Save Showcase Bulk Selection
  async function handleSaveShowcase() {
    setSavingShowcase(true)
    try {
      const res = await fetch('/api/admin/featured-hotels', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ featuredHotelIds: selectedShowcaseIds }),
      })
      const data = await res.json()
      if (data.success) {
        setHotels((prev) =>
          prev.map((h) => ({
            ...h,
            isFeatured: selectedShowcaseIds.includes(h.id),
          }))
        )
        setShowShowcaseModal(false)
      } else {
        alert(data.error || 'Failed to update showcase')
      }
    } catch {
      alert('Network error')
    } finally {
      setSavingShowcase(false)
    }
  }

  // Wizard state
  const [showWizard, setShowWizard] = useState(false)
  const [wizardStep, setWizardStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [wizardError, setWizardError] = useState('')

  // Available users for manager selection
  const [availableUsers, setAvailableUsers] = useState<UserOption[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)

  // Step 1: Manager Form
  const [managerMode, setManagerMode] = useState<'new' | 'existing'>('new')
  const [selectedManagerId, setSelectedManagerId] = useState<string>('')
  const [managerForm, setManagerForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })

  // Step 2: Hotel Location & Details
  const [hotelForm, setHotelForm] = useState({
    name: '',
    description: '',
    address: '',
    city: 'Islamabad',
    country: 'Pakistan',
    phone: '',
    email: '',
    website: '',
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop',
    totalFloors: 3,
    services: [
      'Free High-Speed WiFi',
      'Valet Parking',
      '24/7 Front Desk',
      'Air Conditioning',
      'Room Service',
    ],
  })

  // Step 3: Room Categories & Floors
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([
    {
      name: 'Deluxe King Suite',
      basePrice: 16000,
      capacity: 2,
      imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&auto=format&fit=crop',
      roomCount: 3,
      amenities: ['WiFi', 'Air Conditioning', 'Flat TV', 'Mini Bar', 'Breakfast Included'],
    },
    {
      name: 'Executive Club Suite',
      basePrice: 25000,
      capacity: 4,
      imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&auto=format&fit=crop',
      roomCount: 3,
      amenities: ['WiFi', 'Air Conditioning', 'Kitchenette', 'Living Area', 'Executive Lounge Access'],
    },
  ])

  // Custom generated rooms list for preview & editing
  const [customRooms, setCustomRooms] = useState<{ roomNumber: string; floor: number; roomTypeIndex: number }[]>([])

  // Step 4: Food & Dining Facilities
  const [hasDining, setHasDining] = useState(true)
  const [diningFacilities, setDiningFacilities] = useState<string[]>([
    'Breakfast',
    'Lunch',
    'Dinner',
    '24/7 Room Dining',
  ])
  const [foodItems, setFoodItems] = useState<FoodItemInput[]>([
    {
      name: 'Continental Breakfast Platter',
      category: 'breakfast',
      price: 1400,
      description: 'Fresh croissants, eggs to order, sausage, butter, jam, and fresh orange juice.',
      imageUrl: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&auto=format&fit=crop',
    },
    {
      name: 'Royal Chicken Biryani Special',
      category: 'lunch',
      price: 1850,
      description: 'Aromatic basmati rice cooked with saffron, tender chicken, mint raita, and fresh salad.',
      imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop',
    },
    {
      name: 'Charcoal Grilled Beef Steak',
      category: 'dinner',
      price: 3200,
      description: 'Prime cut tenderloin served with black pepper sauce, mashed potatoes, and sautéed veggies.',
      imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop',
    },
  ])

  useEffect(() => {
    fetchHotels()
    fetchUsers()
  }, [])

  // Regenerate custom rooms whenever roomTypes or totalFloors changes
  useEffect(() => {
    const list: { roomNumber: string; floor: number; roomTypeIndex: number }[] = []
    const floorsCount = Math.max(1, Number(hotelForm.totalFloors) || 1)

    roomTypes.forEach((rt, rtIdx) => {
      const count = Number(rt.roomCount) || 2
      const prefix = rt.name.substring(0, 2).toUpperCase()
      for (let u = 1; u <= count; u++) {
        const floor = ((u - 1) % floorsCount) + 1
        const roomNumber = `${prefix}${floor}0${u}`
        list.push({ roomNumber, floor, roomTypeIndex: rtIdx })
      }
    })
    setCustomRooms(list)
  }, [roomTypes, hotelForm.totalFloors])

  async function fetchHotels() {
    try {
      const res = await fetch('/api/admin/hotels', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        setHotels(data.data)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchUsers() {
    setLoadingUsers(true)
    try {
      const res = await fetch('/api/admin/users', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        setAvailableUsers(data.data || [])
      }
    } catch (err) {
      console.error('Failed to load users:', err)
    } finally {
      setLoadingUsers(false)
    }
  }

  const toggleArrayItem = (list: string[], item: string, setter: (val: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item))
    } else {
      setter([...list, item])
    }
  }

  // Room type operations
  const handleAddRoomType = () => {
    setRoomTypes([
      ...roomTypes,
      {
        name: 'Presidential Royal Suite',
        basePrice: 45000,
        capacity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop',
        roomCount: 2,
        amenities: ['Private Balcony', 'Personal Butler', 'Jacuzzi', 'Dining Hall'],
      },
    ])
  }

  const handleUpdateRoomType = (index: number, field: keyof RoomTypeItem, value: any) => {
    const updated = [...roomTypes]
    updated[index] = { ...updated[index], [field]: value }
    setRoomTypes(updated)
  }

  const handleRemoveRoomType = (index: number) => {
    if (roomTypes.length <= 1) {
      alert('At least one room category is required.')
      return
    }
    setRoomTypes(roomTypes.filter((_, i) => i !== index))
  }

  // Food item operations
  const handleAddFoodItem = () => {
    setFoodItems([
      ...foodItems,
      {
        name: 'Club Sandwich & Fries',
        category: 'snack',
        price: 1200,
        description: 'Triple layer toasted sandwich with grilled chicken, cheese, and crispy fries.',
        imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&auto=format&fit=crop',
      },
    ])
  }

  const handleUpdateFoodItem = (index: number, field: keyof FoodItemInput, value: any) => {
    const updated = [...foodItems]
    updated[index] = { ...updated[index], [field]: value }
    setFoodItems(updated)
  }

  const handleRemoveFoodItem = (index: number) => {
    setFoodItems(foodItems.filter((_, i) => i !== index))
  }

  // Step Validation
  const validateStep = (step: number) => {
    setWizardError('')
    if (step === 1) {
      if (managerMode === 'existing') {
        if (!selectedManagerId) {
          setWizardError('Please select a registered manager from the list.')
          return false
        }
      } else {
        if (!managerForm.firstName || !managerForm.lastName || !managerForm.email || !managerForm.password) {
          setWizardError('Please fill in all manager registration details (First Name, Last Name, Email, Password).')
          return false
        }
        if (managerForm.password.length < 8) {
          setWizardError('Manager password must be at least 8 characters long.')
          return false
        }
        if (managerForm.password !== managerForm.confirmPassword) {
          setWizardError('Manager passwords do not match.')
          return false
        }
      }
    } else if (step === 2) {
      if (!hotelForm.name.trim()) {
        setWizardError('Hotel name is required.')
        return false
      }
      if (hotelForm.totalFloors < 1) {
        setWizardError('Total building floors must be at least 1.')
        return false
      }
    } else if (step === 3) {
      if (roomTypes.length === 0) {
        setWizardError('Please add at least one room category.')
        return false
      }
    }
    return true
  }

  const handleNext = () => {
    if (validateStep(wizardStep)) {
      setWizardStep((prev) => Math.min(prev + 1, 5))
    }
  }

  const handlePrev = () => {
    setWizardError('')
    setWizardStep((prev) => Math.max(prev - 1, 1))
  }

  const resetWizard = () => {
    setShowWizard(false)
    setWizardStep(1)
    setWizardError('')
    setManagerMode('new')
    setSelectedManagerId('')
    setManagerForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    })
    setHotelForm({
      name: '',
      description: '',
      address: '',
      city: 'Islamabad',
      country: 'Pakistan',
      phone: '',
      email: '',
      website: '',
      imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop',
      totalFloors: 3,
      services: ['Free High-Speed WiFi', 'Valet Parking', '24/7 Front Desk', 'Air Conditioning', 'Room Service'],
    })
  }

  // Create Hotel submission
  async function handleCreateHotel() {
    setSaving(true)
    setWizardError('')

    // Map custom rooms per roomType
    const roomTypesPayload = roomTypes.map((rt, rtIdx) => {
      const assignedRooms = customRooms
        .filter((cr) => cr.roomTypeIndex === rtIdx)
        .map((cr) => ({ roomNumber: cr.roomNumber, floor: Number(cr.floor) || 1 }))

      return {
        ...rt,
        basePrice: Number(rt.basePrice),
        capacity: Number(rt.capacity),
        rooms: assignedRooms,
      }
    })

    const payload = {
      managerMode,
      managerId: managerMode === 'existing' ? Number(selectedManagerId) : undefined,
      managerFirstName: managerForm.firstName,
      managerLastName: managerForm.lastName,
      managerEmail: managerForm.email,
      managerPhone: managerForm.phone,
      password: managerForm.password,

      name: hotelForm.name,
      description: hotelForm.description,
      address: hotelForm.address,
      city: hotelForm.city,
      country: hotelForm.country,
      phone: hotelForm.phone,
      email: hotelForm.email,
      website: hotelForm.website,
      imageUrl: hotelForm.imageUrl,
      totalFloors: Number(hotelForm.totalFloors),
      services: hotelForm.services,

      roomTypes: roomTypesPayload,
      hasDining,
      diningFacilities: hasDining ? diningFacilities : [],
      foodItems: hasDining ? foodItems : [],
    }

    try {
      const res = await fetch('/api/admin/hotels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (data.success && data.hotelId) {
        resetWizard()
        await fetchHotels()
        // Navigate directly to the newly created hotel's details page!
        router.push(`/admin/hotels/${data.hotelId}`)
      } else {
        setWizardError(data.error || 'Failed to create hotel.')
      }
    } catch {
      setWizardError('A network error occurred while creating the hotel.')
    } finally {
      setSaving(false)
    }
  }

  // Delete Hotel (Admin direct action, sends email notification to manager)
  async function handleDeleteHotel(hotelId: number, hotelName: string) {
    if (
      !confirm(
        `Are you sure you want to remove "${hotelName}"? The hotel will be unlisted instantly and a removal notification email will be sent to the manager.`
      )
    ) {
      return
    }
    setDeletingId(hotelId)
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        await fetchHotels()
      } else {
        alert(data.error || 'Failed to delete hotel')
      }
    } catch {
      alert('Error deleting hotel')
    } finally {
      setDeletingId(null)
    }
  }

  // Filtered hotels
  const filteredHotels = hotels.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.address.toLowerCase().includes(search.toLowerCase()) ||
      (h.manager && h.manager.name.toLowerCase().includes(search.toLowerCase())) ||
      (h.manager && h.manager.email.toLowerCase().includes(search.toLowerCase()))

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'featured'
        ? Boolean(h.isFeatured)
        : h.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-500">Loading hotel properties...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in-scale">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-7 rounded-[2rem] border border-slate-200/80 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black">
              🏨
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black font-serif-title text-slate-900 tracking-tight">
                Hotels & Properties
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Manage luxury properties, assigned managers, building floors, room inventories, and dining facilities.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={openShowcaseModal}
            className="inline-flex items-center gap-2 px-5 py-3.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-sm transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-amber-600 text-base">auto_awesome</span>
            <span>Landing Page Showcase ({hotels.filter((h) => h.isFeatured).length} Featured)</span>
          </button>

          <button
            onClick={() => {
              resetWizard()
              setShowWizard(true)
            }}
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <span className="text-lg leading-none">+</span>
            <span>Add New Hotel</span>
          </button>
        </div>
      </div>

      {/* Stats Quick Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl font-black">
            🏢
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Hotels</p>
            <p className="text-2xl font-black text-slate-900">{hotels.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-black">
            🛏️
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Room Units</p>
            <p className="text-2xl font-black text-slate-900">
              {hotels.reduce((acc, h) => acc + (h.totalRooms || 0), 0)}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl font-black">
            👤
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Assigned Managers</p>
            <p className="text-2xl font-black text-slate-900">
              {hotels.filter((h) => h.manager).length} / {hotels.length}
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="relative flex-1">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg">🔍</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hotel name, location, or manager email..."
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Filter:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Properties</option>
            <option value="featured">★ Featured on Landing Page</option>
            <option value="approved">Approved Properties</option>
            <option value="pending">Pending Review</option>
          </select>
        </div>
      </div>

      {/* Hotel Cards Grid */}
      {filteredHotels.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-3xl mx-auto">
            🏨
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Hotels Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search ? 'No hotels match your search query.' : 'There are currently no hotel properties registered.'}
          </p>
          <button
            onClick={() => {
              resetWizard()
              setShowWizard(true)
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-700 transition-all"
          >
            + Add First Hotel
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHotels.map((hotel) => (
            <div
              key={hotel.id}
              className="group bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between hover:-translate-y-1"
            >
              {/* Hotel Card Image & Badges */}
              <div className="relative h-52 bg-slate-100 overflow-hidden">
                <img
                  src={hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop'}
                  alt={hotel.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-sm ${
                      hotel.status === 'approved'
                        ? 'bg-emerald-500/90 text-white border-emerald-400/30'
                        : hotel.status === 'pending'
                        ? 'bg-amber-500/90 text-white border-amber-400/30'
                        : 'bg-rose-500/90 text-white border-rose-400/30'
                    }`}
                  >
                    ● {hotel.status}
                  </span>

                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/60 text-white backdrop-blur-md border border-white/20">
                    🏢 {hotel.totalFloors} {hotel.totalFloors === 1 ? 'Floor' : 'Floors'}
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <h3 className="text-lg font-black font-serif-title leading-tight line-clamp-1">
                    {hotel.name}
                  </h3>
                  <p className="text-xs text-slate-200 flex items-center gap-1.5 mt-0.5 line-clamp-1">
                    <span>📍</span>
                    <span>{hotel.address || hotel.city}</span>
                  </p>
                </div>
              </div>

              {/* Card Content & Details */}
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                {/* Manager Information Tag */}
                <div
                  onClick={(e) => {
                    if (hotel.manager) {
                      e.preventDefault()
                      e.stopPropagation()
                      setSelectedManagerModalData({
                        manager: hotel.manager,
                        hotelName: hotel.name,
                        hotelCity: hotel.city,
                      })
                    }
                  }}
                  className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                    hotel.manager
                      ? 'bg-slate-50 hover:bg-emerald-50/70 border-slate-200 hover:border-emerald-300 cursor-pointer group'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                  title={hotel.manager ? 'Click to inspect manager profile' : 'No manager assigned'}
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 flex items-center justify-center text-xs font-black shadow-sm group-hover:scale-105 transition-transform">
                    {hotel.manager ? hotel.manager.name.charAt(0).toUpperCase() : '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        Assigned Manager
                      </p>
                      {hotel.manager && (
                        <span className="text-[9px] font-bold text-emerald-700 opacity-0 group-hover:opacity-100 transition-opacity">
                          Details ➔
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-800 transition-colors">
                      {hotel.manager ? hotel.manager.name : 'No manager assigned'}
                    </p>
                    {hotel.manager?.email && (
                      <p className="text-[11px] text-slate-500 truncate">{hotel.manager.email}</p>
                    )}
                  </div>
                </div>

                {/* Property Stats Pills */}
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200/50">
                    <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Room Units</p>
                    <p className="text-base font-black text-emerald-900">{hotel.totalRooms}</p>
                  </div>
                  <div className="bg-blue-50/70 p-2.5 rounded-xl border border-blue-200/50">
                    <p className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">Available</p>
                    <p className="text-base font-black text-blue-900">{hotel.availableRooms}</p>
                  </div>
                </div>

                {/* Features & Dining Badges */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {hotel.hasDining && (
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/60">
                      🍽️ Dining Menu ({hotel.foodItemsCount || 0})
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/60">
                    🛏️ {hotel.roomTypes.length} Suites
                  </span>
                </div>

                {/* Action Link & Featured Toggle */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <button
                    type="button"
                    disabled={togglingFeaturedId === hotel.id || hotel.status !== 'approved'}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      toggleFeaturedHotel(hotel.id, !!hotel.isFeatured)
                    }}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer ${
                      hotel.isFeatured
                        ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 font-black border border-amber-500 shadow-sm'
                        : 'bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200'
                    }`}
                    title={hotel.status !== 'approved' ? 'Approve hotel first to feature on Landing Page' : hotel.isFeatured ? 'Click to remove from Landing Page' : 'Click to display on Landing Page'}
                  >
                    <span>{hotel.isFeatured ? '★' : '☆'}</span>
                    <span>
                      {togglingFeaturedId === hotel.id
                        ? 'Updating...'
                        : hotel.isFeatured
                        ? 'Featured on Landing Page'
                        : 'Feature on Landing Page'}
                    </span>
                  </button>

                  <div className="grid grid-cols-5 gap-2">
                    <Link
                      href={`/admin/hotels/${hotel.id}`}
                      className="col-span-4 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-sm"
                    >
                      <span>View Details & Rooms</span>
                      <span>➔</span>
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === hotel.id}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        handleDeleteHotel(hotel.id, hotel.name)
                      }}
                      className="col-span-1 inline-flex items-center justify-center py-2.5 px-2 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
                      title="Remove hotel from platform (notifies manager via email)"
                    >
                      {deletingId === hotel.id ? (
                        <div className="w-3.5 h-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <span className="material-symbols-outlined text-base">delete</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5-STEP HOTEL & MANAGER CREATION WIZARD MODAL                               */}
      {/* ========================================================================= */}
      {showWizard && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-3xl w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden my-8 animate-slide-up">
            {/* Wizard Header */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white p-6 md:p-8 flex items-center justify-between relative overflow-hidden">
              <div className="space-y-1 relative z-10">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    Step {wizardStep} of 5
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">Admin Hotel Setup</span>
                </div>
                <h2 className="text-2xl font-black font-serif-title">
                  {wizardStep === 1 && 'Step 1: Assign Hotel Manager'}
                  {wizardStep === 2 && 'Step 2: Hotel Location & Information'}
                  {wizardStep === 3 && 'Step 3: Building Floors & Room Inventory'}
                  {wizardStep === 4 && 'Step 4: Dining Facilities & Food Menu'}
                  {wizardStep === 5 && 'Step 5: Review & Launch Property'}
                </h2>
              </div>
              <button
                onClick={resetWizard}
                className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all relative z-10"
              >
                ✕
              </button>
            </div>

            {/* Wizard Step Progress Bar */}
            <div className="bg-slate-100 p-2 grid grid-cols-5 gap-1.5 border-b border-slate-200">
              {['1. Manager', '2. Property', '3. Rooms & Floors', '4. Dining', '5. Review'].map((label, idx) => {
                const stepNum = idx + 1
                const isCurrent = wizardStep === stepNum
                const isDone = wizardStep > stepNum
                return (
                  <div
                    key={label}
                    className={`py-2 px-1 text-center rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                      isCurrent
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-white text-slate-400'
                    }`}
                  >
                    {label}
                  </div>
                )
              })}
            </div>

            {/* Error Message Alert */}
            {wizardError && (
              <div className="m-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                <span>⚠️</span>
                <span>{wizardError}</span>
              </div>
            )}

            {/* Wizard Body Content */}
            <div className="p-6 md:p-8 max-h-[60vh] overflow-y-auto space-y-6">
              {/* ---------------------------------------------------- */}
              {/* STEP 1: MANAGER SELECTION / REGISTRATION             */}
              {/* ---------------------------------------------------- */}
              {wizardStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">Assign Hotel Manager</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Every hotel requires a designated manager. You can either register a new manager account or select an existing registered user.
                    </p>
                  </div>

                  {/* Mode Selector */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setManagerMode('new')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${
                        managerMode === 'new'
                          ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="text-xl mb-1">➕</div>
                      <p className="text-xs font-black uppercase tracking-wider text-slate-900">
                        Register New Manager
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Create new account with password
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setManagerMode('existing')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${
                        managerMode === 'existing'
                          ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="text-xl mb-1">🔍</div>
                      <p className="text-xs font-black uppercase tracking-wider text-slate-900">
                        Select Existing User
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Assign an already registered account
                      </p>
                    </button>
                  </div>

                  {/* Option A: Register New Manager Form */}
                  {managerMode === 'new' ? (
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                            First Name *
                          </label>
                          <input
                            type="text"
                            value={managerForm.firstName}
                            onChange={(e) => setManagerForm({ ...managerForm, firstName: e.target.value })}
                            placeholder="e.g. Tariq"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                            Last Name *
                          </label>
                          <input
                            type="text"
                            value={managerForm.lastName}
                            onChange={(e) => setManagerForm({ ...managerForm, lastName: e.target.value })}
                            placeholder="e.g. Khan"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                            Manager Email *
                          </label>
                          <input
                            type="email"
                            value={managerForm.email}
                            onChange={(e) => setManagerForm({ ...managerForm, email: e.target.value })}
                            placeholder="manager@hotel.com"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={managerForm.phone}
                            onChange={(e) => setManagerForm({ ...managerForm, phone: e.target.value })}
                            placeholder="+92 300 1234567"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                            Password *
                          </label>
                          <input
                            type="password"
                            value={managerForm.password}
                            onChange={(e) => setManagerForm({ ...managerForm, password: e.target.value })}
                            placeholder="••••••••"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                            Confirm Password *
                          </label>
                          <input
                            type="password"
                            value={managerForm.confirmPassword}
                            onChange={(e) => setManagerForm({ ...managerForm, confirmPassword: e.target.value })}
                            placeholder="••••••••"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Option B: Existing User Selection */
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/80 space-y-4">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Select Registered User *
                      </label>
                      {loadingUsers ? (
                        <p className="text-xs text-slate-500">Loading user accounts...</p>
                      ) : (
                        <select
                          value={selectedManagerId}
                          onChange={(e) => setSelectedManagerId(e.target.value)}
                          className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="">-- Choose User / Manager --</option>
                          {availableUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.firstName} {u.lastName} ({u.email}) – Role: {u.role}
                              {u.hotel ? ` [Assigned to ${u.hotel.name}]` : ' [Unassigned]'}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 2: HOTEL PROFILE & LOCATION                     */}
              {/* ---------------------------------------------------- */}
              {wizardStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">Hotel Location & Information</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Enter property name, address in Islamabad, building specifications, and available hotel services.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Hotel Name *
                      </label>
                      <input
                        type="text"
                        value={hotelForm.name}
                        onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })}
                        placeholder="e.g. Islamabad Marriott Grand"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Total Floors *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={hotelForm.totalFloors}
                        onChange={(e) => setHotelForm({ ...hotelForm, totalFloors: Number(e.target.value) })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Full Address *
                      </label>
                      <input
                        type="text"
                        value={hotelForm.address}
                        onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })}
                        placeholder="e.g. Sector F-6/2, Aga Khan Road, Islamabad"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={hotelForm.city}
                        readOnly
                        className="w-full px-4 py-2.5 bg-slate-100 border border-slate-300 rounded-xl text-sm text-slate-600 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={hotelForm.phone}
                        onChange={(e) => setHotelForm({ ...hotelForm, phone: e.target.value })}
                        placeholder="+92 51 2874000"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Hotel Email
                      </label>
                      <input
                        type="email"
                        value={hotelForm.email}
                        onChange={(e) => setHotelForm({ ...hotelForm, email: e.target.value })}
                        placeholder="stay@hotel.com"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Website (Optional)
                      </label>
                      <input
                        type="url"
                        value={hotelForm.website}
                        onChange={(e) => setHotelForm({ ...hotelForm, website: e.target.value })}
                        placeholder="https://luxestay.com"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={hotelForm.description}
                        onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })}
                        placeholder="Describe the hotel's luxury ambiance, views, and heritage..."
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <ImageUpload
                        label="Hotel Cover Image"
                        folder="hotels"
                        existingImage={hotelForm.imageUrl}
                        onUpload={(url) => setHotelForm({ ...hotelForm, imageUrl: url })}
                      />
                    </div>
                  </div>

                  {/* Hotel Services */}
                  <div className="space-y-2 pt-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Included Hotel Services & Facilities
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {serviceOptions.map((svc) => {
                        const isChecked = hotelForm.services.includes(svc)
                        return (
                          <button
                            key={svc}
                            type="button"
                            onClick={() =>
                              toggleArrayItem(hotelForm.services, svc, (val) =>
                                setHotelForm({ ...hotelForm, services: val })
                              )
                            }
                            className={`p-2.5 text-xs font-bold rounded-xl border text-left transition-all flex items-center gap-2 ${
                              isChecked
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'
                            }`}
                          >
                            <span>{isChecked ? '✓' : '+'}</span>
                            <span className="truncate">{svc}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 3: FLOORS, ROOM CATEGORIES & ROOM SETUP         */}
              {/* ---------------------------------------------------- */}
              {wizardStep === 3 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">Room Categories & Units</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Configure room categories, prices in PKR, and room counts distributed across {hotelForm.totalFloors} floors.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddRoomType}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      + Add Category
                    </button>
                  </div>

                  {/* Room Types Form Cards */}
                  <div className="space-y-4">
                    {roomTypes.map((rt, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50 p-5 rounded-2xl border border-slate-200/90 space-y-3 relative"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                            Room Category #{idx + 1}
                          </span>
                          {roomTypes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRoomType(idx)}
                              className="text-xs text-rose-600 hover:underline font-bold"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="md:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Suite / Room Name
                            </label>
                            <input
                              type="text"
                              value={rt.name}
                              onChange={(e) => handleUpdateRoomType(idx, 'name', e.target.value)}
                              placeholder="e.g. Deluxe Suite"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Price (PKR / Night)
                            </label>
                            <input
                              type="number"
                              value={rt.basePrice}
                              onChange={(e) => handleUpdateRoomType(idx, 'basePrice', Number(e.target.value))}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Max Guests
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={rt.capacity}
                              onChange={(e) => handleUpdateRoomType(idx, 'capacity', Number(e.target.value))}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Number of Rooms
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={rt.roomCount}
                              onChange={(e) => handleUpdateRoomType(idx, 'roomCount', Number(e.target.value))}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>

                          <div className="md:col-span-3">
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Photo URL
                            </label>
                            <input
                              type="url"
                              value={rt.imageUrl || ''}
                              onChange={(e) => handleUpdateRoomType(idx, 'imageUrl', e.target.value)}
                              placeholder="https://images.unsplash.com/..."
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Physical Room Distribution across Floors Preview & Edit */}
                  <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-200/70 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-emerald-900">
                          Floor & Physical Room Units ({customRooms.length} Total Units)
                        </h4>
                        <p className="text-[11px] text-emerald-700">
                          Room numbers are distributed across floors. You can adjust room numbers and floor assignments directly:
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                      {customRooms.map((room, rIdx) => (
                        <div
                          key={rIdx}
                          className="bg-white p-2.5 rounded-xl border border-emerald-200 shadow-sm space-y-1"
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                            <span>{roomTypes[room.roomTypeIndex]?.name || 'Room'}</span>
                            <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                              Floor {room.floor}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={room.roomNumber}
                              onChange={(e) => {
                                const copy = [...customRooms]
                                copy[rIdx].roomNumber = e.target.value
                                setCustomRooms(copy)
                              }}
                              className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 4: FOOD & DINING FACILITIES                     */}
              {/* ---------------------------------------------------- */}
              {wizardStep === 4 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">Food & Dining Facilities</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Configure restaurant services, breakfast/lunch/dinner offerings, and initial menu items.
                      </p>
                    </div>

                    {/* Dining Toggle */}
                    <button
                      type="button"
                      onClick={() => setHasDining(!hasDining)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                        hasDining ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {hasDining ? '✓ Dining Enabled' : 'Disabled'}
                    </button>
                  </div>

                  {hasDining && (
                    <>
                      {/* Facility Checkboxes */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Offered Meal Services
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {diningFacilityOptions.map((fac) => {
                            const isChecked = diningFacilities.includes(fac)
                            return (
                              <button
                                key={fac}
                                type="button"
                                onClick={() => toggleArrayItem(diningFacilities, fac, setDiningFacilities)}
                                className={`p-2.5 text-xs font-bold rounded-xl border text-left transition-all flex items-center gap-2 ${
                                  isChecked
                                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'
                                }`}
                              >
                                <span>{isChecked ? '✓' : '+'}</span>
                                <span>{fac}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Menu Items List */}
                      <div className="space-y-3 pt-3">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Initial Dining Menu ({foodItems.length} Items)
                          </label>
                          <button
                            type="button"
                            onClick={handleAddFoodItem}
                            className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-600 transition-all"
                          >
                            + Add Menu Item
                          </button>
                        </div>

                        <div className="space-y-3">
                          {foodItems.map((item, fIdx) => (
                            <div
                              key={fIdx}
                              className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 relative"
                            >
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                <div className="md:col-span-2">
                                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                                    Dish / Item Name
                                  </label>
                                  <input
                                    type="text"
                                    value={item.name}
                                    onChange={(e) => handleUpdateFoodItem(fIdx, 'name', e.target.value)}
                                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                                    placeholder="e.g. Royal Chicken Biryani"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                                    Category
                                  </label>
                                  <select
                                    value={item.category}
                                    onChange={(e) => handleUpdateFoodItem(fIdx, 'category', e.target.value)}
                                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                                  >
                                    <option value="breakfast">🥐 Breakfast</option>
                                    <option value="lunch">🍲 Lunch</option>
                                    <option value="dinner">🍛 Dinner</option>
                                    <option value="snack">🥪 Snack</option>
                                    <option value="beverage">🥤 Beverage</option>
                                    <option value="dessert">🍰 Dessert</option>
                                  </select>
                                </div>

                                <div>
                                  <div className="flex items-center justify-between">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                                      Price (PKR)
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveFoodItem(fIdx)}
                                      className="text-[10px] text-rose-600 font-bold hover:underline"
                                    >
                                      ✕ Remove
                                    </button>
                                  </div>
                                  <input
                                    type="number"
                                    value={item.price}
                                    onChange={(e) => handleUpdateFoodItem(fIdx, 'price', Number(e.target.value))}
                                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-emerald-800"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                                  Culinary Description & Ingredients
                                </label>
                                <textarea
                                  rows={2}
                                  value={item.description}
                                  onChange={(e) => handleUpdateFoodItem(fIdx, 'description', e.target.value)}
                                  placeholder="Specify ingredients, sides, and culinary preparation style..."
                                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------- */}
              {/* STEP 5: REVIEW & CREATE                              */}
              {/* ---------------------------------------------------- */}
              {wizardStep === 5 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">Review & Launch Property</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Verify the configuration details below before publishing this hotel and its manager account.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-4">
                    {/* Hotel Details Preview */}
                    <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
                      <img
                        src={hotelForm.imageUrl}
                        alt="Preview"
                        className="w-20 h-20 rounded-2xl object-cover shadow-sm"
                      />
                      <div>
                        <h4 className="text-lg font-black text-slate-900">{hotelForm.name}</h4>
                        <p className="text-xs text-slate-500">{hotelForm.address || 'Islamabad, Pakistan'}</p>
                        <p className="text-xs text-emerald-600 font-bold mt-1">
                          🏢 {hotelForm.totalFloors} Floors · 🛏️ {customRooms.length} Room Units
                        </p>
                      </div>
                    </div>

                    {/* Manager Details Preview */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <p className="font-black text-slate-400 uppercase tracking-wider text-[10px]">
                          Manager
                        </p>
                        <p className="font-bold text-slate-800 text-sm mt-0.5">
                          {managerMode === 'new'
                            ? `${managerForm.firstName} ${managerForm.lastName}`
                            : availableUsers.find((u) => u.id === Number(selectedManagerId))?.firstName || 'Assigned User'}
                        </p>
                        <p className="text-slate-500">
                          {managerMode === 'new'
                            ? managerForm.email
                            : availableUsers.find((u) => u.id === Number(selectedManagerId))?.email}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <p className="font-black text-slate-400 uppercase tracking-wider text-[10px]">
                          Food & Dining
                        </p>
                        <p className="font-bold text-slate-800 text-sm mt-0.5">
                          {hasDining ? `Enabled (${foodItems.length} Dishes)` : 'No Dining'}
                        </p>
                        <p className="text-slate-500">
                          {hasDining ? diningFacilities.join(', ') : 'Not applicable'}
                        </p>
                      </div>
                    </div>

                    {/* Room Suites Breakdown */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                      <p className="font-black text-slate-700 uppercase tracking-wider text-xs">
                        Configured Room Categories
                      </p>
                      <div className="space-y-1.5">
                        {roomTypes.map((rt, i) => (
                          <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none">
                            <span className="font-bold text-slate-800">{rt.name}</span>
                            <span className="text-slate-500">
                              PKR {rt.basePrice.toLocaleString()} / night · {rt.capacity} Guests · {rt.roomCount} units
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Wizard Navigation Footer */}
            <div className="bg-slate-100 p-6 flex items-center justify-between border-t border-slate-200">
              <button
                type="button"
                onClick={wizardStep === 1 ? resetWizard : handlePrev}
                className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 transition-all"
              >
                {wizardStep === 1 ? 'Cancel' : '← Back'}
              </button>

              {wizardStep < 5 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-7 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md transition-all"
                >
                  Continue ➔
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCreateHotel}
                  className="px-8 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-emerald-500/30 disabled:opacity-50 transition-all"
                >
                  {saving ? 'Creating Hotel & Manager...' : '✓ Create & Launch Hotel'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MODAL: HOTEL MANAGER DETAILS INSPECTOR                                    */}
      {/* ========================================================================= */}
      {selectedManagerModalData && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-lg w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden space-y-0">
            {/* Header */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-950 p-6 sm:p-8 text-white relative">
              <button
                type="button"
                onClick={() => setSelectedManagerModalData(null)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Property Manager Dossier
                </span>
                {selectedManagerModalData.manager.isEmailVerified !== undefined && (
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    selectedManagerModalData.manager.isEmailVerified ? 'bg-emerald-500/30 text-emerald-300' : 'bg-amber-500/30 text-amber-300'
                  }`}>
                    {selectedManagerModalData.manager.isEmailVerified ? '✓ Verified' : '⏳ Unverified'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-slate-950 flex items-center justify-center text-2xl font-black shadow-xl">
                  {selectedManagerModalData.manager.name ? selectedManagerModalData.manager.name.charAt(0).toUpperCase() : 'M'}
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-serif-title text-white">
                    {selectedManagerModalData.manager.name}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Assigned Property: <strong>{selectedManagerModalData.hotelName}</strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5 break-all">{selectedManagerModalData.manager.email}</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedManagerModalData.manager.phone || 'Not provided'}</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account Role</p>
                  <p className="font-bold text-emerald-800 text-sm mt-0.5">hotel_manager</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Hotel Location</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedManagerModalData.hotelCity || 'Islamabad'}</p>
                </div>
              </div>

              {selectedManagerModalData.manager.createdAt && (
                <div className="p-3.5 bg-slate-100/70 rounded-2xl text-xs text-slate-600 flex items-center justify-between">
                  <span>Registration Date:</span>
                  <span className="font-bold text-slate-900">
                    {new Date(selectedManagerModalData.manager.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
                {selectedManagerModalData.manager.email && (
                  <a
                    href={`mailto:${selectedManagerModalData.manager.email}`}
                    className="w-full sm:flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold text-center transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">mail</span>
                    <span>Send Email</span>
                  </a>
                )}
                {selectedManagerModalData.manager.phone && (
                  <a
                    href={`https://wa.me/${selectedManagerModalData.manager.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:flex-1 py-3 px-4 bg-[#25D366] hover:bg-[#1ebd5b] text-white rounded-2xl text-xs font-bold text-center transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <span>💬 WhatsApp</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedManagerModalData(null)}
                  className="w-full sm:flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition-all"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: LANDING PAGE FEATURED SHOWCASE MANAGER                             */}
      {/* ========================================================================= */}
      {showShowcaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-2xl w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden space-y-0 my-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 p-6 sm:p-8 text-white relative">
              <button
                type="button"
                onClick={() => setShowShowcaseModal(false)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-all cursor-pointer font-bold"
              >
                ✕
              </button>

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-amber-100 text-[10px] font-black uppercase tracking-widest mb-2 border border-white/20">
                <span>★ Landing Page Curation</span>
              </div>
              <h2 className="text-2xl font-black font-serif-title tracking-tight text-white">
                Featured Hotels Showcase
              </h2>
              <p className="text-xs text-amber-100/90 mt-1 max-w-md font-medium leading-relaxed">
                Select which approved hotels appear in the &quot;Featured Hotels&quot; showcase section on the platform&apos;s main landing page.
              </p>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 space-y-5 max-h-[60vh] overflow-y-auto">
              <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                <span>Approved Hotels ({hotels.filter((h) => h.status === 'approved').length})</span>
                <span className="text-amber-700 font-black">
                  {selectedShowcaseIds.length} Selected for Showcase
                </span>
              </div>

              <div className="space-y-2.5">
                {hotels
                  .filter((h) => h.status === 'approved')
                  .map((h) => {
                    const isSelected = selectedShowcaseIds.includes(h.id)
                    return (
                      <label
                        key={h.id}
                        className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-amber-50/80 border-amber-300 shadow-sm'
                            : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={h.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=200&h=200&fit=crop'}
                            alt={h.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-xs flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-900 text-sm font-serif-title truncate">{h.name}</h4>
                            <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                              <span>📍 {h.city || 'Islamabad'}</span>
                              <span>•</span>
                              <span>{h.totalRooms} Rooms</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 pl-3">
                          {isSelected && (
                            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-200 text-amber-900">
                              ★ Featured
                            </span>
                          )}
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedShowcaseIds((prev) => [...prev, h.id])
                              } else {
                                setSelectedShowcaseIds((prev) => prev.filter((id) => id !== h.id))
                              }
                            }}
                            className="w-5 h-5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 accent-amber-600 cursor-pointer"
                          />
                        </div>
                      </label>
                    )
                  })}

                {hotels.filter((h) => h.status === 'approved').length === 0 && (
                  <p className="text-center py-6 text-xs text-slate-400">No approved hotels available yet.</p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedShowcaseIds(hotels.filter((h) => h.status === 'approved').map((h) => h.id))}
                className="text-xs font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                Select All
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowShowcaseModal(false)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingShowcase}
                  onClick={handleSaveShowcase}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {savingShowcase ? 'Saving...' : '✓ Apply to Landing Page'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}