"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import ImageUpload from '@/components/ui/ImageUpload'
import { standardizeHotelAddress } from '@/lib/utils/addressFormatter'

interface BookingInfo {
  id: number
  status: string
  checkIn: string
  checkOut: string
  totalPrice: number
  guest: {
    firstName: string
    lastName: string
    email: string
    phone?: string | null
  }
}

interface RoomUnit {
  id: number
  roomNumber: string
  floor: number
  status: string
  roomTypeId: number
  roomTypeName?: string
  basePrice?: number
  capacity?: number
  bookings?: BookingInfo[]
}

interface RoomType {
  id: number
  hotelId: number
  name: string
  description: string | null
  basePrice: number
  capacity: number
  imageUrl: string | null
  amenities: string[] | null
  rooms: RoomUnit[]
}

interface FoodItem {
  id: number
  hotelId: number
  name: string
  description: string | null
  category: string
  price: number
  imageUrl: string | null
  isAvailable: boolean
}

interface ManagerInfo {
  id: number | null
  name: string
  firstName?: string
  lastName?: string
  email: string
  phone?: string | null
  role?: string
  isEmailVerified?: boolean
  createdAt?: string
}

interface HotelDetails {
  id: number
  name: string
  description: string | null
  address: string | null
  city: string | null
  country: string | null
  phone: string | null
  email: string | null
  website: string | null
  imageUrl: string | null
  totalFloors: number
  totalRooms?: number
  floorLimits?: Record<string, number>
  services: string[] | null
  hasDining: boolean
  diningFacilities: string[] | null
  hasSpa: boolean
  spaServices: string[] | null
  status: string
  createdAt?: string
  approvedAt?: string
  manager: ManagerInfo | null
  roomTypes: RoomType[]
  foodItems: FoodItem[]
  stats: {
    totalFloors: number
    totalRooms: number
    configuredTotalRooms?: number
    remainingRooms?: number
    availableRooms: number
    occupiedRooms: number
    maintenanceRooms: number
    totalBookings: number
  }
  floors: { floor: number; rooms: RoomUnit[] }[]
}

interface UserOption {
  id: number
  email: string
  firstName: string
  lastName: string
  phone?: string | null
  role: string
}

export default function HotelDetailPage() {
  const params = useParams()
  const router = useRouter()
  const hotelId = params?.id as string

  const [hotel, setHotel] = useState<HotelDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'rooms' | 'manager' | 'dining' | 'info' | 'history'>('rooms')

  // Floor filter for rooms
  const [selectedFloor, setSelectedFloor] = useState<string>('all')
  const [selectedRtFilter, setSelectedRtFilter] = useState<string>('all')

  // Edit Hotel Modal
  const [showEditHotelModal, setShowEditHotelModal] = useState(false)
  const [editHotelForm, setEditHotelForm] = useState({
    name: '',
    description: '',
    address: '',
    city: 'Islamabad',
    country: 'Pakistan',
    phone: '',
    email: '',
    website: '',
    imageUrl: '',
    totalFloors: 3,
    totalRooms: 20,
    floorLimits: {} as Record<string, number>,
    status: 'approved',
    hasDining: true,
    hasSpa: false,
  })
  const [savingHotel, setSavingHotel] = useState(false)

  // Manager Details Modal
  const [showManagerDetailsModal, setShowManagerDetailsModal] = useState(false)
  const [managerActionNotice, setManagerActionNotice] = useState<string | null>(null)

  // Reassign Manager Modal
  const [showManagerModal, setShowManagerModal] = useState(false)
  const [availableUsers, setAvailableUsers] = useState<UserOption[]>([])
  const [selectedNewManagerId, setSelectedNewManagerId] = useState('')
  const [savingManager, setSavingManager] = useState(false)

  // Add / Edit Room Type Modal
  const [showRoomTypeModal, setShowRoomTypeModal] = useState(false)
  const [editingRtId, setEditingRtId] = useState<number | null>(null)
  const [roomTypeForm, setRoomTypeForm] = useState({
    name: '',
    description: '',
    basePrice: 15000,
    capacity: 2,
    imageUrl: '',
  })
  const [savingRt, setSavingRt] = useState(false)

  // Add / Edit Room Unit Modal
  const [showRoomUnitModal, setShowRoomUnitModal] = useState(false)
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null)
  const [roomUnitForm, setRoomUnitForm] = useState({
    roomTypeId: '',
    roomNumber: '',
    floor: 1,
    status: 'available',
  })
  const [savingUnit, setSavingUnit] = useState(false)

  // Add Food Item Modal
  const [showFoodModal, setShowFoodModal] = useState(false)
  const [foodForm, setFoodForm] = useState({
    name: '',
    category: 'breakfast',
    price: 1200,
    description: '',
    imageUrl: '',
  })
  const [savingFood, setSavingFood] = useState(false)

  const getToken = () => localStorage.getItem('token') || ''

  useEffect(() => {
    if (hotelId) {
      loadHotel()
    }
  }, [hotelId])

  async function loadHotel() {
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      if (data.success && data.data) {
        setHotel(data.data)
        const totalRoomsVal = data.data.totalRooms && data.data.totalRooms > 0 ? data.data.totalRooms : Math.max(data.data.stats?.totalRooms || 0, 20)
        const totalFloorsVal = data.data.totalFloors || data.data.stats?.totalFloors || 3
        const loadedFloorLimits: Record<string, number> = data.data.floorLimits || {}
        for (let f = 1; f <= totalFloorsVal; f++) {
          if (!loadedFloorLimits[String(f)]) {
            loadedFloorLimits[String(f)] = f === 1 ? 20 : 15
          }
        }
        setEditHotelForm({
          name: data.data.name || '',
          description: data.data.description || '',
          address: data.data.address || '',
          city: data.data.city || 'Islamabad',
          country: data.data.country || 'Pakistan',
          phone: data.data.phone || '',
          email: data.data.email || '',
          website: data.data.website || '',
          imageUrl: data.data.imageUrl || '',
          totalFloors: totalFloorsVal,
          totalRooms: totalRoomsVal,
          floorLimits: loadedFloorLimits,
          status: data.data.status || 'approved',
          hasDining: Boolean(data.data.hasDining),
          hasSpa: Boolean(data.data.hasSpa),
        })
      }
    } catch (err) {
      console.error('Error fetching hotel:', err)
    } finally {
      setLoading(false)
    }
  }

  async function loadUsers() {
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      if (data.success) {
        setAvailableUsers(data.data || [])
      }
    } catch (err) {
      console.error(err)
    }
  }

  // Handle Edit Hotel
  async function handleSaveHotel(e: React.FormEvent) {
    e.preventDefault()
    setSavingHotel(true)
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(editHotelForm),
      })
      const data = await res.json()
      if (data.success) {
        setShowEditHotelModal(false)
        await loadHotel()
      } else {
        alert(data.error || 'Failed to update hotel')
      }
    } catch {
      alert('Error updating hotel')
    } finally {
      setSavingHotel(false)
    }
  }

  // Handle Reassign Manager
  async function handleReassignManager(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedNewManagerId) return
    setSavingManager(true)
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ managerId: Number(selectedNewManagerId) }),
      })
      const data = await res.json()
      if (data.success) {
        setShowManagerModal(false)
        await loadHotel()
      } else {
        alert(data.error || 'Failed to reassign manager')
      }
    } catch {
      alert('Error reassigning manager')
    } finally {
      setSavingManager(false)
    }
  }

  // Handle Delete Hotel (Admin direct removal, dispatches manager removal notification email)
  async function handleDeleteHotel() {
    if (!hotel) return
    if (
      !confirm(
        `Are you sure you want to remove "${hotel.name}"? The hotel will be unlisted instantly and an email notification will be sent to the manager.`
      )
    ) {
      return
    }
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      if (data.success) {
        router.push('/admin/hotels')
      } else {
        alert(data.error || 'Failed to delete hotel')
      }
    } catch {
      alert('Error deleting hotel')
    }
  }

  // Handle Create / Edit Room Type
  async function handleSaveRoomType(e: React.FormEvent) {
    e.preventDefault()
    setSavingRt(true)
    try {
      if (editingRtId) {
        const res = await fetch(`/api/admin/rooms/${editingRtId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(roomTypeForm),
        })
        const data = await res.json()
        if (data.success) {
          setShowRoomTypeModal(false)
          setEditingRtId(null)
          await loadHotel()
        } else {
          alert(data.error || 'Failed to update room type')
        }
      } else {
        const res = await fetch('/api/admin/rooms', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({ ...roomTypeForm, hotelId: Number(hotelId) }),
        })
        const data = await res.json()
        if (data.success) {
          setShowRoomTypeModal(false)
          await loadHotel()
        } else {
          alert(data.error || 'Failed to create room type')
        }
      }
    } catch {
      alert('Error saving room type')
    } finally {
      setSavingRt(false)
    }
  }

  // Handle Delete Room Type
  async function handleDeleteRoomType(rtId: number) {
    if (!confirm('Are you sure you want to delete this room category? It must have no active room units.')) return
    try {
      const res = await fetch(`/api/admin/rooms/${rtId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      if (data.success) {
        await loadHotel()
      } else {
        alert(data.error || 'Failed to delete room category')
      }
    } catch {
      alert('Error deleting room category')
    }
  }

  // Handle Save Room Unit (Add / Edit)
  async function handleSaveRoomUnit(e: React.FormEvent) {
    e.preventDefault()
    setSavingUnit(true)
    try {
      if (editingUnitId) {
        const res = await fetch('/api/admin/rooms/units', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            id: editingUnitId,
            roomNumber: roomUnitForm.roomNumber,
            floor: Number(roomUnitForm.floor),
            status: roomUnitForm.status,
          }),
        })
        const data = await res.json()
        if (data.room) {
          setShowRoomUnitModal(false)
          setEditingUnitId(null)
          await loadHotel()
        } else {
          alert(data.error || 'Failed to update room unit')
        }
      } else {
        const res = await fetch('/api/admin/rooms/units', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            roomTypeId: Number(roomUnitForm.roomTypeId),
            roomNumber: roomUnitForm.roomNumber,
            floor: Number(roomUnitForm.floor),
            status: roomUnitForm.status,
          }),
        })
        const data = await res.json()
        if (data.room) {
          setShowRoomUnitModal(false)
          await loadHotel()
        } else {
          alert(data.error || 'Failed to add room unit')
        }
      }
    } catch {
      alert('Error saving room unit')
    } finally {
      setSavingUnit(false)
    }
  }

  // Quick Room Status change
  async function handleQuickStatusChange(roomId: number, newStatus: string) {
    try {
      const res = await fetch('/api/admin/rooms/units', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ id: roomId, status: newStatus }),
      })
      const data = await res.json()
      if (data.room) {
        await loadHotel()
      }
    } catch {
      alert('Failed to update room status')
    }
  }

  // Delete Room Unit
  async function handleDeleteRoomUnit(roomId: number) {
    if (!confirm('Are you sure you want to delete this room unit?')) return
    try {
      const res = await fetch(`/api/admin/rooms/units?id=${roomId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      if (data.message) {
        await loadHotel()
      } else {
        alert(data.error || 'Failed to delete room unit')
      }
    } catch {
      alert('Error deleting room unit')
    }
  }

  // Handle Add Food Item
  async function handleSaveFoodItem(e: React.FormEvent) {
    e.preventDefault()
    setSavingFood(true)
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}/food`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(foodForm),
      })
      const data = await res.json()
      if (data.success) {
        setShowFoodModal(false)
        setFoodForm({ name: '', category: 'breakfast', price: 1200, description: '', imageUrl: '' })
        await loadHotel()
      } else {
        alert(data.error || 'Failed to add food item')
      }
    } catch {
      alert('Error adding food item')
    } finally {
      setSavingFood(false)
    }
  }

  // Delete Food Item
  async function handleDeleteFoodItem(itemId: number) {
    if (!confirm('Delete this menu item?')) return
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}/food?itemId=${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      if (data.success) {
        await loadHotel()
      }
    } catch {
      alert('Failed to delete food item')
    }
  }

  if (loading || !hotel) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-500">Loading hotel property details...</p>
      </div>
    )
  }

  // Flatten all rooms for filtering
  const allRooms: RoomUnit[] = hotel.roomTypes.flatMap((rt) =>
    rt.rooms.map((r) => ({
      ...r,
      roomTypeName: rt.name,
      basePrice: rt.basePrice,
      capacity: rt.capacity,
    }))
  )

  const filteredRooms = allRooms.filter((r) => {
    const matchesFloor = selectedFloor === 'all' || r.floor === Number(selectedFloor)
    const matchesRt = selectedRtFilter === 'all' || r.roomTypeId === Number(selectedRtFilter)
    return matchesFloor && matchesRt
  })

  // Get distinct floor numbers
  const uniqueFloors = Array.from(new Set(allRooms.map((r) => r.floor))).sort((a, b) => a - b)

  return (
    <div className="space-y-8 animate-fade-in-scale">
      {/* Top Breadcrumbs & Quick Nav */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
          <Link href="/admin/hotels" className="text-emerald-600 hover:underline flex items-center gap-1">
            <span>←</span>
            <span>Back to Hotels</span>
          </Link>
          <span>/</span>
          <span className="text-slate-700">{hotel.name}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/hotels/${hotel.id}`}
            target="_blank"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <span>🔗</span>
            <span>Guest Page</span>
          </Link>

          <button
            onClick={() => setShowEditHotelModal(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
          >
            ✏️ Edit Hotel Info
          </button>

          <button
            onClick={handleDeleteHotel}
            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Luxury Hero Banner */}
      <div className="relative rounded-[2.5rem] overflow-hidden bg-slate-900 text-white shadow-xl">
        <div
          className="h-64 md:h-80 bg-cover bg-center"
          style={{
            backgroundImage: `url(${hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop'})`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent"></div>
        </div>

        <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-8 md:right-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-white shadow-md">
                ● {hotel.status}
              </span>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white backdrop-blur-md">
                🏢 {hotel.totalFloors} {hotel.totalFloors === 1 ? 'Floor' : 'Floors'}
              </span>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white backdrop-blur-md flex items-center gap-1">
                📅 Registered: {hotel.createdAt ? new Date(hotel.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Verified Property'}
              </span>
              {hotel.hasDining && (
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/90 text-white backdrop-blur-md">
                  🍽️ Dining Active
                </span>
              )}
            </div>

            <h1 className="text-3xl md:text-4xl font-black font-serif-title tracking-tight">
              {hotel.name}
            </h1>

            <p className="text-xs md:text-sm text-slate-300 flex items-center gap-2 font-medium">
              <span>📍</span>
              <span>{hotel.address || 'Diplomatic Enclave'}, {hotel.city || 'Islamabad'}, {hotel.country || 'Pakistan'}</span>
              {hotel.phone && (
                <>
                  <span className="text-slate-500">·</span>
                  <span>📞 {hotel.phone}</span>
                </>
              )}
            </p>
          </div>

          {/* Quick Manager Pill on Banner */}
          <button
            type="button"
            onClick={() => setShowManagerDetailsModal(true)}
            className="bg-slate-900/90 hover:bg-slate-850 backdrop-blur-md p-3.5 rounded-2xl border border-white/15 flex items-center gap-3 transition-all hover:scale-[1.02] cursor-pointer text-left shadow-lg group hover:border-emerald-500/50"
            title="Click to view full manager details"
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-slate-950 flex items-center justify-center font-black text-sm shadow-md group-hover:scale-105 transition-transform">
              {hotel.manager?.name ? hotel.manager.name.charAt(0).toUpperCase() : 'M'}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Assigned Manager</p>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold">Details ➔</span>
              </div>
              <p className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                {hotel.manager?.name || 'Unassigned'}
              </p>
              <p className="text-[11px] text-slate-300 truncate max-w-[150px]">{hotel.manager?.email || 'Click to inspect'}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Key Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl font-black">
            🛏️
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Rooms</p>
            <p className="text-2xl font-black text-slate-900">{hotel.stats.totalRooms}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-black">
            ✅
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Available</p>
            <p className="text-2xl font-black text-blue-600">{hotel.stats.availableRooms}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-xl font-black">
            🔑
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Occupied</p>
            <p className="text-2xl font-black text-rose-600">{hotel.stats.occupiedRooms}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-black">
            🔧
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Maintenance</p>
            <p className="text-2xl font-black text-amber-600">{hotel.stats.maintenanceRooms || 0}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl font-black">
            📑
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Active Bookings</p>
            <p className="text-2xl font-black text-purple-600">{hotel.stats.totalBookings}</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('rooms')}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'rooms'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🛏️</span>
          <span>Rooms & Floors ({hotel.stats.totalRooms})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('manager')
            loadUsers()
          }}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'manager'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>👤</span>
          <span>Manager & Staff</span>
        </button>

        <button
          onClick={() => setActiveTab('dining')}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'dining'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🍽️</span>
          <span>Food & Dining Menu ({hotel.foodItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('info')}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'info'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>✨</span>
          <span>Property Info & Services</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'history'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>📜</span>
          <span>Past History & Audit Logs</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ROOMS & FLOORS INVENTORY                                           */}
      {/* ========================================================================= */}
      {activeTab === 'rooms' && (
        <div className="space-y-8">
          {/* Building Capacity & Predefined Room Limits Overview Banner */}
          {(() => {
            const configuredCap = hotel.stats.configuredTotalRooms || hotel.totalRooms || 20
            const currentUnits = hotel.stats.totalRooms || 0
            const remainingUnits = Math.max(0, configuredCap - currentUnits)
            const percentUsed = Math.min(100, Math.round((currentUnits / configuredCap) * 100))
            const isFull = currentUnits >= configuredCap

            return (
              <div className="p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white rounded-[2rem] shadow-lg border border-slate-700/60 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-emerald-400 text-lg">domain</span>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-300">
                        Predefined Building Capacity & Room Limits
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          isFull ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {isFull ? '🔒 Capacity Reached' : '🟢 Space Available'}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold font-serif-title mt-1">
                      {currentUnits} / {configuredCap} Total Rooms Created
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Remaining Slots</p>
                      <p className="text-xl font-black text-emerald-400">{remainingUnits} Rooms</p>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-bold text-slate-400">
                    <span>Allocation: {percentUsed}% of total capacity used</span>
                    <span>{remainingUnits} slots left before reaching max predefined limit</span>
                  </div>
                  <div className="h-3 w-full bg-slate-700/60 rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isFull ? 'bg-rose-500' : percentUsed > 80 ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${percentUsed}%` }}
                    />
                  </div>
                </div>

                {/* Floor-by-Floor Predefined Breakdown Chips */}
                <div className="pt-2 border-t border-slate-700/60 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                    Floor Breakdown:
                  </span>
                  {Array.from({ length: hotel.totalFloors || hotel.stats.totalFloors || 3 }, (_, idx) => idx + 1).map((f) => {
                    const floorLimit = hotel.floorLimits?.[String(f)] || (f === 1 ? 20 : 15)
                    const floorUnitsCount = hotel.floors.find((fl) => fl.floor === f)?.rooms.length || 0
                    const isFloorCapFull = floorUnitsCount >= floorLimit

                    return (
                      <span
                        key={f}
                        className={`px-3 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                          isFloorCapFull
                            ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                            : 'bg-white/5 border-white/10 text-slate-200'
                        }`}
                      >
                        <span>{f === 1 ? 'Ground Floor (1)' : `Floor ${f}`}:</span>
                        <span className={isFloorCapFull ? 'text-rose-300' : 'text-emerald-400'}>
                          {floorUnitsCount} / {floorLimit}
                        </span>
                        {isFloorCapFull && <span className="text-[9px] uppercase font-black text-rose-400">Full</span>}
                      </span>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* Section 1: Room Types Categories */}
          <div className="bg-white p-7 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black font-serif-title text-slate-900">
                  Room Categories & Pricing
                </h3>
                <p className="text-xs text-slate-500">
                  Manage luxury suite types, base rates in PKR, capacity, and amenities.
                </p>
              </div>

              <div className="text-[11px] font-bold text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/80 flex items-center gap-1.5">
                <span>🔒 Categories & Rates managed by Hotel Manager</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {hotel.roomTypes.map((rt) => (
                <div
                  key={rt.id}
                  className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  <div className="h-40 bg-cover bg-center relative" style={{ backgroundImage: `url(${rt.imageUrl || hotel.imageUrl})` }}>
                    <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
                      {rt.rooms.length} Units
                    </div>
                  </div>

                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-base font-black text-slate-900">{rt.name}</h4>
                      <p className="text-xs text-emerald-700 font-bold mt-1">
                        PKR {rt.basePrice.toLocaleString()} <span className="text-slate-500 font-normal">/ night</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">👥 Up to {rt.capacity} Guests</p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                      <button
                        onClick={() => {
                          setEditingRtId(rt.id)
                          setRoomTypeForm({
                            name: rt.name,
                            description: rt.description || '',
                            basePrice: rt.basePrice,
                            capacity: rt.capacity,
                            imageUrl: rt.imageUrl || '',
                          })
                          setShowRoomTypeModal(true)
                        }}
                        className="text-xs text-emerald-700 font-bold hover:underline"
                      >
                        Edit Category
                      </button>

                      <button
                        onClick={() => handleDeleteRoomType(rt.id)}
                        className="text-xs text-rose-600 font-bold hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Physical Room Units by Floor */}
          <div className="bg-white p-7 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black font-serif-title text-slate-900">
                  Floor & Physical Room Inventory
                </h3>
                <p className="text-xs text-slate-500">
                  View and manage individual room units across building floors.
                </p>
              </div>

              <div className="text-[11px] font-bold text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/80 flex items-center gap-1.5">
                <span>🔒 Room Units & Statuses managed by Hotel Manager</span>
              </div>
            </div>

            {/* Filter Bar (Floor & Category) */}
            <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Floor:</span>
              <button
                onClick={() => setSelectedFloor('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  selectedFloor === 'all' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600'
                }`}
              >
                All Floors ({allRooms.length})
              </button>

              {uniqueFloors.map((f) => (
                <button
                  key={f}
                  onClick={() => setSelectedFloor(f.toString())}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    selectedFloor === f.toString() ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  Floor {f} ({allRooms.filter((r) => r.floor === f).length})
                </button>
              ))}

              <div className="h-4 w-px bg-slate-300 mx-1"></div>

              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Category:</span>
              <select
                value={selectedRtFilter}
                onChange={(e) => setSelectedRtFilter(e.target.value)}
                className="px-3 py-1 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none"
              >
                <option value="all">All Categories</option>
                {hotel.roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Rooms Grid */}
            {filteredRooms.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">No room units match the selected floor/category filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredRooms.map((room) => (
                  <div
                    key={room.id}
                    className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-slate-900">
                        Room #{room.roomNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-slate-200 text-slate-700">
                        Floor {room.floor}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-700">{room.roomTypeName}</p>
                      <p className="text-[11px] text-slate-500">
                        PKR {room.basePrice?.toLocaleString()} / night
                      </p>
                    </div>

                    {/* Status Dropdown */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Status:
                      </label>
                      <select
                        value={room.status}
                        onChange={(e) => handleQuickStatusChange(room.id, e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold outline-none border ${
                          room.status === 'available'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : room.status === 'occupied'
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        <option value="available">🟢 Available</option>
                        <option value="occupied">🔴 Occupied</option>
                        <option value="cleaning">🟡 Cleaning</option>
                        <option value="maintenance">🟠 Maintenance</option>
                      </select>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                      <button
                        onClick={() => {
                          setEditingUnitId(room.id)
                          setRoomUnitForm({
                            roomTypeId: room.roomTypeId.toString(),
                            roomNumber: room.roomNumber,
                            floor: room.floor,
                            status: room.status,
                          })
                          setShowRoomUnitModal(true)
                        }}
                        className="text-emerald-700 font-bold hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDeleteRoomUnit(room.id)}
                        className="text-rose-600 font-bold hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: MANAGER & STAFF PROFILE                                            */}
      {/* ========================================================================= */}
      {activeTab === 'manager' && (
        <div className="bg-white p-7 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-600 text-2xl">badge</span>
                <h3 className="text-xl font-black font-serif-title text-slate-900">
                  Assigned Property Manager
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                The manager operates this property, manages room categories & rates, fulfills food orders, and handles guest reservations.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowManagerDetailsModal(true)}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              >
                <span className="material-symbols-outlined text-[16px]">visibility</span>
                <span>View Full Manager Details</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  loadUsers()
                  setShowManagerModal(true)
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                <span>Reassign Manager</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Manager Main Card */}
            <div className="md:col-span-7 bg-gradient-to-br from-slate-900 to-slate-950 text-white p-7 rounded-3xl border border-slate-800 shadow-xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-slate-950 flex items-center justify-center text-2xl font-black shadow-lg">
                    {hotel.manager?.name ? hotel.manager.name.charAt(0).toUpperCase() : '?'}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold font-serif-title text-white">
                      {hotel.manager ? hotel.manager.name : 'No Manager Assigned'}
                    </h4>
                    <p className="text-xs text-slate-300">
                      {hotel.manager?.email || 'Assign a manager to unlock portal operations.'}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        ● Hotel Manager
                      </span>
                      {hotel.manager?.isEmailVerified !== undefined && (
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          hotel.manager.isEmailVerified ? 'bg-emerald-500/30 text-emerald-300' : 'bg-amber-500/30 text-amber-300'
                        }`}>
                          {hotel.manager.isEmailVerified ? '✓ Email Verified' : '⏳ Verification Pending'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10 text-xs">
                <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact Phone</p>
                  <p className="font-bold text-white mt-1 text-sm">{hotel.manager?.phone || 'Not provided'}</p>
                </div>
                <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Hotel</p>
                  <p className="font-bold text-white mt-1 text-sm truncate">{hotel.name}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManagerDetailsModal(true)}
                  className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">account_box</span>
                  <span>Inspect Complete Profile</span>
                </button>
                {hotel.manager?.email && (
                  <a
                    href={`mailto:${hotel.manager.email}`}
                    className="p-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all flex items-center justify-center"
                    title="Send Email to Manager"
                  >
                    <span className="material-symbols-outlined text-[18px]">mail</span>
                  </a>
                )}
              </div>
            </div>

            {/* Manager Operational Capabilities */}
            <div className="md:col-span-5 bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Manager Operational Permissions
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">✓</span>
                  <span>Manage Room Categories & Nightly Pricing</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">✓</span>
                  <span>Live Floor Unit Status & Cleanliness Flags</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">✓</span>
                  <span>Curate In-House Dining & Cuisine Menus</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">✓</span>
                  <span>View Guest Check-Ins & Reservation Ledger</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: FOOD & DINING SERVICES                                             */}
      {/* ========================================================================= */}
      {activeTab === 'dining' && (
        <div className="bg-white p-7 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-black font-serif-title text-slate-900">
                Food, Breakfast, Lunch & Dinner Services
              </h3>
              <p className="text-xs text-slate-500">
                Manage restaurant food menus, prices in PKR, and meal categories.
              </p>
            </div>

            <div className="text-[11px] font-bold text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/80 flex items-center gap-1.5">
              <span>🔒 Dining & Services managed by Hotel Manager</span>
            </div>
          </div>

          {/* Dining facilities tags */}
          <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-200/60 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
              Offered Dining Services:
            </span>
            {hotel.diningFacilities && hotel.diningFacilities.length > 0 ? (
              hotel.diningFacilities.map((fac) => (
                <span
                  key={fac}
                  className="px-3 py-1 rounded-full text-xs font-bold bg-white text-amber-900 border border-amber-200 shadow-xs"
                >
                  ✓ {fac}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">Breakfast, Lunch, Dinner, 24/7 Room Dining</span>
            )}
          </div>

          {/* Menu Items Grid */}
          {hotel.foodItems.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">No menu items added yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {hotel.foodItems.map((item) => {
                const categoryIcons: Record<string, string> = {
                  breakfast: '🥐',
                  lunch: '🍲',
                  dinner: '🍛',
                  snack: '🥪',
                  dessert: '🍰',
                  beverage: '🥤',
                }
                const icon = categoryIcons[item.category.toLowerCase()] || '🍽️'

                return (
                  <div
                    key={item.id}
                    className="bg-slate-50 rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-amber-300 transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200/60">
                          <span>{icon}</span>
                          <span>{item.category}</span>
                        </span>
                        <span className="text-sm font-black text-slate-900 font-serif-title">
                          PKR {item.price.toLocaleString()}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-bold text-slate-900 font-serif-title leading-snug">{item.name}</h4>
                        {item.description ? (
                          <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{item.description}</p>
                        ) : (
                          <p className="text-xs text-slate-400 italic mt-1">Freshly prepared in hotel kitchen.</p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        ● Available for Guests
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteFoodItem(item.id)}
                        className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        Delete Dish
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: PROPERTY INFO & SERVICES                                           */}
      {/* ========================================================================= */}
      {activeTab === 'info' && (
        <div className="bg-white p-7 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
          <div>
            <h3 className="text-xl font-black font-serif-title text-slate-900">
              Hotel Information & Amenities
            </h3>
            <p className="text-xs text-slate-500">
              General property profile, overview description, and active amenities.
            </p>
          </div>

          <div className="space-y-4">
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Description</p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {hotel.description || 'No description provided.'}
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Hotel Amenities & Services
              </p>
              <div className="flex flex-wrap gap-2">
                {hotel.services && hotel.services.length > 0 ? (
                  hotel.services.map((svc) => (
                    <span
                      key={svc}
                      className="px-3.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 shadow-xs"
                    >
                      ✨ {svc}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Standard luxury amenities enabled.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: PAST HISTORY & AUDIT LOGS                                          */}
      {/* ========================================================================= */}
      {activeTab === 'history' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                <span>📜 Property History & Audit Logs</span>
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Archived reservation history, staff assignments, and property audit events for {hotel.name}.
              </p>
            </div>
            <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold font-mono">
              0 Archived Records
            </span>
          </div>

          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
            <span className="text-4xl">📜</span>
            <h4 className="font-extrabold text-slate-800 text-sm">No Past History Records Logged Yet</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              All past guest check-outs, manager reassignments, and room maintenance logs for <strong>{hotel.name}</strong> (Registered: {hotel.createdAt ? new Date(hotel.createdAt).toLocaleDateString() : 'Verified'}) will be archived here automatically.
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: RESPECTIVE MANAGER DETAILS INSPECTOR                             */}
      {/* ========================================================================= */}
      {showManagerDetailsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-lg w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden space-y-0">
            {/* Modal Header */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-950 p-6 sm:p-8 text-white relative">
              <button
                type="button"
                onClick={() => setShowManagerDetailsModal(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Property Manager Dossier
                </span>
                {hotel.manager?.isEmailVerified !== undefined && (
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    hotel.manager.isEmailVerified ? 'bg-emerald-500/30 text-emerald-300' : 'bg-amber-500/30 text-amber-300'
                  }`}>
                    {hotel.manager.isEmailVerified ? '✓ Verified' : '⏳ Unverified'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 text-slate-950 flex items-center justify-center text-2xl font-black shadow-xl">
                  {hotel.manager?.name ? hotel.manager.name.charAt(0).toUpperCase() : 'M'}
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-serif-title text-white">
                    {hotel.manager ? hotel.manager.name : 'No Manager Assigned'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Assigned to: <strong>{hotel.name}</strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-5">
              {hotel.manager ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</p>
                      <p className="font-bold text-slate-900 text-sm mt-0.5 break-all">{hotel.manager.email}</p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</p>
                      <p className="font-bold text-slate-900 text-sm mt-0.5">{hotel.manager.phone || 'Not provided'}</p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account Role</p>
                      <p className="font-bold text-emerald-800 text-sm mt-0.5">
                        hotel_manager
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Property City</p>
                      <p className="font-bold text-slate-900 text-sm mt-0.5">{hotel.city || 'Islamabad'}</p>
                    </div>
                  </div>

                  {hotel.manager.createdAt && (
                    <div className="p-3.5 bg-slate-100/70 rounded-2xl text-xs text-slate-600 flex items-center justify-between">
                      <span>Onboarding Date:</span>
                      <span className="font-bold text-slate-900">{new Date(hotel.manager.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
                    {hotel.manager.email && (
                      <a
                        href={`mailto:${hotel.manager.email}`}
                        className="w-full sm:flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold text-center transition-all shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[16px]">mail</span>
                        <span>Send Email</span>
                      </a>
                    )}
                    {hotel.manager.phone && (
                      <a
                        href={`https://wa.me/${hotel.manager.phone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full sm:flex-1 py-3 px-4 bg-[#25D366] hover:bg-[#1ebd5b] text-white rounded-2xl text-xs font-bold text-center transition-all shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <span>💬 WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowManagerDetailsModal(false)
                        loadUsers()
                        setShowManagerModal(true)
                      }}
                      className="w-full sm:flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                      <span>Reassign</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-6 space-y-3">
                  <p className="text-sm text-slate-500">There is currently no manager assigned to this property.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowManagerDetailsModal(false)
                      loadUsers()
                      setShowManagerModal(true)
                    }}
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs uppercase tracking-wider"
                  >
                    Assign Manager Now
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT HOTEL INFO                                                  */}
      {/* ========================================================================= */}
      {showEditHotelModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-2xl w-full rounded-[2.5rem] shadow-2xl border border-slate-200 p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Property Configuration
                </span>
                <h3 className="text-xl font-bold font-serif-title text-slate-900 mt-1">Edit Hotel Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditHotelModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveHotel} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Hotel Name *</label>
                  <input
                    type="text"
                    value={editHotelForm.name}
                    onChange={(e) => setEditHotelForm({ ...editHotelForm, name: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Predefined Building Layout (Locked)
                  </label>
                  <div className="px-4 py-3 bg-slate-100 border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>🏢 {hotel.totalFloors || hotel.stats.totalFloors || 3} Floors · {hotel.stats.configuredTotalRooms || hotel.totalRooms || 20} Max Rooms</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">🔒 Fixed</span>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Full Property Address *</label>
                  <input
                    type="text"
                    value={editHotelForm.address}
                    onChange={(e) => setEditHotelForm({ ...editHotelForm, address: e.target.value })}
                    onBlur={() => {
                      if (editHotelForm.address) {
                        const formatted = standardizeHotelAddress(editHotelForm.address, editHotelForm.city, editHotelForm.country)
                        setEditHotelForm({ ...editHotelForm, address: formatted })
                      }
                    }}
                    placeholder="e.g. Plot 14, Street 5, F-7/2, Islamabad, Pakistan"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                  <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                    📍 Standard Format: <code>Plot [Number], Street [Number], Sector/Area, City, Country</code> (auto-formatted on blur)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Phone</label>
                  <input
                    type="tel"
                    value={editHotelForm.phone}
                    onChange={(e) => setEditHotelForm({ ...editHotelForm, phone: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email</label>
                  <input
                    type="email"
                    value={editHotelForm.email}
                    onChange={(e) => setEditHotelForm({ ...editHotelForm, email: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Description</label>
                  <textarea
                    rows={3}
                    value={editHotelForm.description}
                    onChange={(e) => setEditHotelForm({ ...editHotelForm, description: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>

                <div className="md:col-span-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editHotelForm.hasDining}
                      onChange={(e) => setEditHotelForm({ ...editHotelForm, hasDining: e.target.checked })}
                      className="rounded-lg text-emerald-600 w-5 h-5 accent-emerald-600"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900">🍽️ Food & Dining Facilities</span>
                      <p className="text-[11px] text-slate-500">Enable in-house restaurant, breakfast, and room dining menu for this property.</p>
                    </div>
                  </label>
                </div>

                <div className="md:col-span-2">
                  <ImageUpload
                    label="Cover Image"
                    folder="hotels"
                    existingImage={editHotelForm.imageUrl}
                    onUpload={(url) => setEditHotelForm({ ...editHotelForm, imageUrl: url })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditHotelModal(false)}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingHotel}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-md"
                >
                  {savingHotel ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: REASSIGN MANAGER                                                 */}
      {/* ========================================================================= */}
      {showManagerModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white max-w-lg w-full rounded-[2.5rem] shadow-2xl border border-slate-200 p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Manager Assignment
                </span>
                <h3 className="text-xl font-bold font-serif-title text-slate-900 mt-1">Reassign Hotel Manager</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowManagerModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReassignManager} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select User Account to Assign as Manager
                </label>
                <select
                  value={selectedNewManagerId}
                  onChange={(e) => setSelectedNewManagerId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  required
                >
                  <option value="">-- Choose User --</option>
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.firstName} {u.lastName} ({u.email}) - {u.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowManagerModal(false)}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingManager}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-md"
                >
                  {savingManager ? 'Updating...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ADD / EDIT ROOM TYPE                                             */}
      {/* ========================================================================= */}
      {showRoomTypeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white max-w-lg w-full rounded-[2.5rem] shadow-2xl border border-slate-200 p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Suite Tier Config
                </span>
                <h3 className="text-xl font-bold font-serif-title text-slate-900 mt-1">
                  {editingRtId ? 'Edit Room Category' : 'Add New Room Category'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRoomTypeModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRoomType} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Category Name *</label>
                <input
                  type="text"
                  value={roomTypeForm.name}
                  onChange={(e) => setRoomTypeForm({ ...roomTypeForm, name: e.target.value })}
                  placeholder="e.g. Deluxe King Suite"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Price (PKR / night) *</label>
                  <input
                    type="number"
                    value={roomTypeForm.basePrice}
                    onChange={(e) => setRoomTypeForm({ ...roomTypeForm, basePrice: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Max Guests</label>
                  <input
                    type="number"
                    min="1"
                    value={roomTypeForm.capacity}
                    onChange={(e) => setRoomTypeForm({ ...roomTypeForm, capacity: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <ImageUpload
                  label="Category Photo"
                  folder="rooms"
                  existingImage={roomTypeForm.imageUrl}
                  onUpload={(url) => setRoomTypeForm({ ...roomTypeForm, imageUrl: url })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRoomTypeModal(false)}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRt}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-md"
                >
                  {savingRt ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: ADD / EDIT ROOM UNIT (MODERN LUXURY UI)                          */}
      {/* ========================================================================= */}
      {showRoomUnitModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-[2.5rem] shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Room Unit Configuration
                </span>
                <h3 className="text-xl font-bold font-serif-title text-slate-900 mt-1">
                  {editingUnitId ? 'Edit Room Unit' : 'Add New Room Unit'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRoomUnitModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            {/* Live Capacity Limit Checks & Warning */}
            {(() => {
              const configuredCap = hotel.stats.configuredTotalRooms || hotel.totalRooms || 20
              const currentUnits = hotel.stats.totalRooms || 0
              const isTotalCapacityFull = !editingUnitId && currentUnits >= configuredCap

              const selectedFloorNum = Number(roomUnitForm.floor)
              const floorLimit = hotel.floorLimits?.[String(selectedFloorNum)] || (selectedFloorNum === 1 ? 20 : 15)
              const roomsOnFloor = hotel.floors.find((fl) => fl.floor === selectedFloorNum)?.rooms.length || 0
              const isFloorCapacityFull = !editingUnitId && roomsOnFloor >= floorLimit

              const isBlocked = isTotalCapacityFull || isFloorCapacityFull

              return (
                <div className="space-y-4">
                  {/* Capacity Status Cards */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className={`p-3 rounded-2xl border ${isTotalCapacityFull ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Property Capacity</p>
                      <p className="font-bold mt-0.5">{currentUnits} / {configuredCap} Rooms</p>
                      <p className={`text-[10px] mt-0.5 font-semibold ${isTotalCapacityFull ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {isTotalCapacityFull ? 'Limit Reached' : `${configuredCap - currentUnits} remaining`}
                      </p>
                    </div>

                    <div className={`p-3 rounded-2xl border ${isFloorCapacityFull ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Floor {selectedFloorNum} Capacity</p>
                      <p className="font-bold mt-0.5">{roomsOnFloor} / {floorLimit} Rooms</p>
                      <p className={`text-[10px] mt-0.5 font-semibold ${isFloorCapacityFull ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {isFloorCapacityFull ? 'Floor Full' : `${floorLimit - roomsOnFloor} remaining`}
                      </p>
                    </div>
                  </div>

                  {/* Warning message if blocked */}
                  {isTotalCapacityFull && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className="material-symbols-outlined text-base text-rose-600">block</span>
                        <span>Cannot Add Room: Total Hotel Limit Reached</span>
                      </div>
                      <p className="text-[11px] text-rose-700 leading-relaxed">
                        This hotel has reached its maximum predefined limit of {configuredCap} rooms ({currentUnits}/{configuredCap} created). Increase total rooms in Hotel Settings to add more units.
                      </p>
                    </div>
                  )}

                  {!isTotalCapacityFull && isFloorCapacityFull && (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className="material-symbols-outlined text-base text-amber-600">warning</span>
                        <span>Floor {selectedFloorNum} Maximum Limit Reached</span>
                      </div>
                      <p className="text-[11px] text-amber-800 leading-relaxed">
                        Floor {selectedFloorNum} already has {roomsOnFloor} rooms (predefined limit: {floorLimit}). Please choose another floor or increase this floor's limit in Hotel Settings.
                      </p>
                    </div>
                  )}

                  <form onSubmit={handleSaveRoomUnit} className="space-y-4">
                    {!editingUnitId && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Room Category *
                        </label>
                        <select
                          value={roomUnitForm.roomTypeId}
                          onChange={(e) => setRoomUnitForm({ ...roomUnitForm, roomTypeId: e.target.value })}
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                          required
                          disabled={isBlocked}
                        >
                          <option value="">-- Choose Category --</option>
                          {hotel.roomTypes.map((rt) => (
                            <option key={rt.id} value={rt.id}>
                              {rt.name} (PKR {rt.basePrice.toLocaleString()}/night)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Room Number *
                        </label>
                        <input
                          type="text"
                          value={roomUnitForm.roomNumber}
                          onChange={(e) => setRoomUnitForm({ ...roomUnitForm, roomNumber: e.target.value })}
                          placeholder="e.g. 201"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                          required
                          disabled={isBlocked}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Floor *
                        </label>
                        <input
                          type="number"
                          min="1"
                          max={hotel.totalFloors || 30}
                          value={roomUnitForm.floor}
                          onChange={(e) => setRoomUnitForm({ ...roomUnitForm, floor: Number(e.target.value) })}
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Live Unit Status
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'available', label: 'Available', dot: 'bg-emerald-500', border: 'border-emerald-300 bg-emerald-50 text-emerald-950' },
                          { id: 'occupied', label: 'Occupied', dot: 'bg-rose-500', border: 'border-rose-300 bg-rose-50 text-rose-950' },
                          { id: 'cleaning', label: 'Cleaning', dot: 'bg-amber-500', border: 'border-amber-300 bg-amber-50 text-amber-950' },
                          { id: 'maintenance', label: 'Maintenance', dot: 'bg-orange-500', border: 'border-orange-300 bg-orange-50 text-orange-950' },
                        ].map((st) => {
                          const isSelected = roomUnitForm.status === st.id
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setRoomUnitForm({ ...roomUnitForm, status: st.id })}
                              className={`py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                                isSelected ? `${st.border} ring-2 ring-emerald-500 shadow-xs` : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                              <span>{st.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setShowRoomUnitModal(false)}
                        className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingUnit || isBlocked}
                        className={`px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center gap-2 ${
                          isBlocked
                            ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        {savingUnit ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                            <span>Saving Unit...</span>
                          </>
                        ) : (
                          <span>{editingUnitId ? 'Save Unit Changes' : isBlocked ? 'Limit Reached' : 'Add Room Unit'}</span>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )
            })()}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: ADD FOOD MENU ITEM                                               */}
      {/* ========================================================================= */}
      {showFoodModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-[2.5rem] shadow-2xl border border-slate-200 p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Restaurant Menu Item
                </span>
                <h3 className="text-xl font-bold font-serif-title text-slate-900 mt-1">Add Menu Dish</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFoodModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveFoodItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Dish Name *</label>
                <input
                  type="text"
                  value={foodForm.name}
                  onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                  placeholder="e.g. Royal Chicken Biryani"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Category</label>
                  <select
                    value={foodForm.category}
                    onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                    <option value="beverage">Beverage</option>
                    <option value="dessert">Dessert</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Price (PKR) *</label>
                  <input
                    type="number"
                    value={foodForm.price}
                    onChange={(e) => setFoodForm({ ...foodForm, price: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Culinary Description & Ingredients *</label>
                <textarea
                  rows={3}
                  value={foodForm.description}
                  onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
                  placeholder="Ingredients, preparation method, sides, and serving details..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFoodModal(false)}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingFood}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-md"
                >
                  {savingFood ? 'Adding...' : 'Add to Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

