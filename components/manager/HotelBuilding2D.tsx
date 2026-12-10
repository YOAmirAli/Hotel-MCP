"use client"

import { useState, useEffect } from 'react'

interface GuestInfo {
  id: number
  firstName: string
  lastName: string
  email: string
  phone?: string
  preferences?: any
}

interface BookingInfo {
  id: number
  checkIn: string
  checkOut: string
  status: string
  paymentStatus: string
  totalAmount: number
  guest: GuestInfo
}

interface RoomTypeInfo {
  id: number
  name: string
  basePrice: number
  capacity: number
  imageUrl?: string
}

interface RoomUnit {
  id: number
  roomNumber: string
  floor: number
  status: string
  roomType: RoomTypeInfo
  bookings?: BookingInfo[]
  history?: BookingInfo[]
}

interface FloorGroup {
  floorNumber: number
  floorName: string
  rooms: RoomUnit[]
}

interface BuildingData {
  hotel: {
    id: number
    name: string
    city?: string
    country?: string
    address?: string
    hasDining?: boolean
  } | null
  roomTypes: RoomTypeInfo[]
  floors: FloorGroup[]
  stats: {
    totalRooms: number
    vacantCount: number
    bookedCount: number
    occupancyRate: number
  }
}

interface AddonService {
  id: string
  name: string
  price: number
}

export default function HotelBuilding2D() {
  const [data, setData] = useState<BuildingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedFloor, setSelectedFloor] = useState<number | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'vacant' | 'booked'>('all')

  // Active room for modal
  const [activeRoom, setActiveRoom] = useState<RoomUnit | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [userRole, setUserRole] = useState<string>('hotel_manager')

  // Booking Form State for Vacant Rooms
  const [bookForm, setBookForm] = useState({
    guestFirstName: '',
    guestLastName: '',
    guestEmail: '',
    guestPhone: '',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
  })

  // Pending services to add during guest booking
  const [pendingServices, setPendingServices] = useState<AddonService[]>([])
  const [newServiceName, setNewServiceName] = useState('Airport Pickup Transfer')
  const [newServicePrice, setNewServicePrice] = useState('3500')

  // Occupied Room Add-Service State
  const [occupiedServiceName, setOccupiedServiceName] = useState('Breakfast Buffet Pass')
  const [occupiedServicePrice, setOccupiedServicePrice] = useState('2000')
  const [addingOccupiedService, setAddingOccupiedService] = useState(false)
  const [removingServiceId, setRemovingServiceId] = useState<string | null>(null)

  // Receptionist Checkout Remarks
  const [checkoutRemarks, setCheckoutRemarks] = useState('')

  // Edit Room Form State
  const [editForm, setEditForm] = useState({
    roomNumber: '',
    floor: 1,
    roomTypeId: 1,
    status: 'available',
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const u = JSON.parse(localStorage.getItem('user') || '{}')
        if (u.role) setUserRole(u.role)
      } catch (e) {
        console.error('Role read error:', e)
      }
    }
    fetchBuilding()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  }

  async function fetchBuilding() {
    try {
      const res = await fetch('/api/manager/building', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const json = await res.json()
      if (json.success) {
        setData(json)

        if (activeRoom) {
          for (const f of json.floors || []) {
            const found = f.rooms.find((r: RoomUnit) => r.id === activeRoom.id)
            if (found) {
              setActiveRoom(found)
              break
            }
          }
        }
      }
    } catch (err) {
      console.error(err)
      showToast('error', 'Failed to load building data')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenRoom = (room: RoomUnit) => {
    setActiveRoom(room)
    setCheckoutRemarks('')
    setEditForm({
      roomNumber: room.roomNumber,
      floor: room.floor,
      roomTypeId: room.roomType.id,
      status: room.status,
    })
    setBookForm({
      guestFirstName: '',
      guestLastName: '',
      guestEmail: '',
      guestPhone: '',
      checkInDate: new Date().toISOString().split('T')[0],
      checkOutDate: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    })
    setPendingServices([])
    setNewServiceName('Airport Pickup Transfer')
    setNewServicePrice('3500')
    setOccupiedServiceName('Breakfast Buffet Pass')
    setOccupiedServicePrice('2000')
  }

  const handleAddPendingService = () => {
    const name = newServiceName.trim()
    const price = Number(newServicePrice) || 0
    if (!name) return

    setPendingServices((prev) => [
      ...prev,
      {
        id: `pending_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        price,
      },
    ])
    setNewServiceName('')
    setNewServicePrice('1500')
  }

  const handleRemovePendingService = (id: string) => {
    setPendingServices((prev) => prev.filter((s) => s.id !== id))
  }

  // Front desk automation actions (check in / cleaning done)
  async function frontDeskAction(body: Record<string, unknown>, successText: string) {
    setActionLoading(true)
    try {
      const res = await fetch('/api/front-desk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(body),
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', successText)
        setActiveRoom(null)
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Action failed')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setActionLoading(false)
    }
  }

  // Remove User / Release Room (Turn Green)
  async function handleRemoveUser() {
    if (!activeRoom) return

    if (userRole === 'receptionist' && !checkoutRemarks.trim()) {
      showToast('error', 'Please enter check-out remarks before releasing the room.')
      return
    }

    if (!confirm(`Are you sure you want to check-out the guest from Room #${activeRoom.roomNumber} and release it to Vacant (Green)?`)) {
      return
    }
    setActionLoading(true)
    try {
      const res = await fetch(`/api/manager/rooms/${activeRoom.id}/book`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ remarks: checkoutRemarks }),
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', `Guest checked out from Room #${activeRoom.roomNumber}. Room is now being cleaned.`)
        setActiveRoom(null)
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Failed to remove user')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setActionLoading(false)
    }
  }

  // Calculate dynamic selected category price
  const selectedRoomType = data?.roomTypes?.find((rt) => rt.id === Number(editForm.roomTypeId)) || activeRoom?.roomType
  const currentNightlyPrice = selectedRoomType ? selectedRoomType.basePrice : (activeRoom?.roomType?.basePrice || 0)

  // Booking Stay calculation for vacant room using DYNAMIC room category price
  const bookCheckIn = new Date(bookForm.checkInDate)
  const bookCheckOut = new Date(bookForm.checkOutDate)
  const bookNights = Math.max(1, Math.ceil((bookCheckOut.getTime() - bookCheckIn.getTime()) / (1000 * 3600 * 24)))
  const bookBaseRoomTotal = currentNightlyPrice * bookNights
  const bookPendingServicesTotal = pendingServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0)
  const bookGrandTotal = bookBaseRoomTotal + bookPendingServicesTotal

  // Book a User (Turn Red)
  async function handleBookUser(e: React.FormEvent) {
    e.preventDefault()
    if (!activeRoom) return

    if (!isValidEmail(bookForm.guestEmail)) {
      showToast('error', 'Please enter a valid guest email address format (e.g. guest@example.com)')
      return
    }

    setActionLoading(true)

    try {
      const res = await fetch(`/api/manager/rooms/${activeRoom.id}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          ...bookForm,
          totalAmount: bookGrandTotal,
          services: pendingServices,
        }),
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', `Room #${activeRoom.roomNumber} is now BOOKED for ${bookForm.guestFirstName} (Total: PKR ${bookGrandTotal.toLocaleString()}).`)
        setActiveRoom(null)
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Failed to book room')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setActionLoading(false)
    }
  }

  // Add Service to Active Occupied Booking
  async function handleAddOccupiedService(e: React.FormEvent) {
    e.preventDefault()
    if (!activeRoom || !activeRoom.bookings?.[0]) return

    const booking = activeRoom.bookings[0]
    const name = occupiedServiceName.trim()
    const amount = Number(occupiedServicePrice) || 0

    if (!name) {
      showToast('error', 'Please enter a service name')
      return
    }

    setAddingOccupiedService(true)
    try {
      const res = await fetch(`/api/manager/bookings/${booking.id}/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          action: 'add',
          serviceName: name,
          amount,
        }),
      })
      const resData = await res.json()

      if (resData.success) {
        showToast('success', `Service "${name}" (+PKR ${amount.toLocaleString()}) added! Total bill updated to PKR ${resData.totalAmount?.toLocaleString()}.`)
        setOccupiedServiceName('')
        setOccupiedServicePrice('1500')
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Failed to add service')
      }
    } catch {
      showToast('error', 'Error adding service')
    } finally {
      setAddingOccupiedService(false)
    }
  }

  // Remove Service from Active Occupied Booking
  async function handleRemoveOccupiedService(serviceId: string, servicePrice: number) {
    if (!activeRoom || !activeRoom.bookings?.[0]) return
    const booking = activeRoom.bookings[0]

    setRemovingServiceId(serviceId)
    try {
      const res = await fetch(`/api/manager/bookings/${booking.id}/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          action: 'remove',
          serviceId,
        }),
      })
      const resData = await res.json()

      if (resData.success) {
        showToast('success', `Service removed (-PKR ${servicePrice.toLocaleString()}). Total bill decreased to PKR ${resData.totalAmount?.toLocaleString()}.`)
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Failed to remove service')
      }
    } catch {
      showToast('error', 'Error removing service')
    } finally {
      setRemovingServiceId(null)
    }
  }

  // Save Room Configuration & Category Update
  async function handleSaveRoom(e: React.FormEvent) {
    e.preventDefault()
    if (!activeRoom) return
    setActionLoading(true)
    try {
      const res = await fetch(`/api/manager/rooms/${activeRoom.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(editForm),
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', `Room #${editForm.roomNumber} category & details updated!`)
        setActiveRoom(null)
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Failed to update room')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setActionLoading(false)
    }
  }

  // Delete Room
  async function handleDeleteRoom() {
    if (!activeRoom) return
    if (!confirm(`Are you sure you want to permanently delete Room #${activeRoom.roomNumber}?`)) {
      return
    }
    setActionLoading(true)
    try {
      const res = await fetch(`/api/manager/rooms/${activeRoom.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', `Room #${activeRoom.roomNumber} deleted.`)
        setActiveRoom(null)
        await fetchBuilding()
      } else {
        showToast('error', resData.error || 'Failed to delete room')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-500 font-medium">
        <p>Loading 2D Building Schematic...</p>
      </div>
    )
  }

  const floors = data?.floors || []
  const filteredFloors = floors
    .filter((f) => selectedFloor === 'all' || f.floorNumber === selectedFloor)
    .map((f) => ({
      ...f,
      rooms: f.rooms.filter((r) => {
        const isBooked = r.status === 'occupied' || r.status === 'booked' || (r.bookings && r.bookings.length > 0)
        if (statusFilter === 'vacant') return !isBooked
        if (statusFilter === 'booked') return isBooked
        return true
      }),
    }))

  const stats = data?.stats || { totalRooms: 0, vacantCount: 0, bookedCount: 0, occupancyRate: 0 }

  const activeBooking = activeRoom?.bookings?.[0]
  const activeServices: AddonService[] = activeBooking?.guest?.preferences?.services || []
  const activeServicesTotal = activeServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0)
  const bookerInfo = activeBooking?.guest?.preferences?.bookerInfo

  const emailValid = isValidEmail(bookForm.guestEmail)
  const hasDining = data?.hotel?.hasDining === true

  return (
    <div className="space-y-6 font-sans">
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl shadow-xl border text-white font-bold text-sm flex items-center gap-2.5 animate-fade-in ${
            toastMessage.type === 'success' ? 'bg-emerald-900 border-emerald-600' : 'bg-rose-900 border-rose-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* TOP CONTROL PANEL */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {data?.hotel?.name || 'Hotel Building'} — 2D Floor Plan
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Click any room box to view guest details, booker account, or manage room category.
            </p>
          </div>

          {/* COLOR LEGEND */}
          <div className="flex items-center gap-4 text-sm font-semibold">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-green-50 text-green-800 border border-green-200">
              <span className="w-3 h-3 rounded-full bg-green-500 shadow-sm" />
              <span>Green = Free / Vacant ({stats.vacantCount})</span>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-red-50 text-red-800 border border-red-200">
              <span className="w-3 h-3 rounded-full bg-red-500 shadow-sm" />
              <span>Red = Booked ({stats.bookedCount})</span>
            </div>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-600">Filter Floor:</span>
            <button
              type="button"
              onClick={() => setSelectedFloor('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedFloor === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Floors
            </button>
            {floors.map((f) => (
              <button
                key={f.floorNumber}
                type="button"
                onClick={() => setSelectedFloor(f.floorNumber)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  selectedFloor === f.floorNumber ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Floor {f.floorNumber}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-600">Status:</span>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('vacant')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'vacant' ? 'bg-green-600 text-white shadow-sm' : 'bg-green-50 text-green-800 hover:bg-green-100'
              }`}
            >
              Free Only
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('booked')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                statusFilter === 'booked' ? 'bg-red-600 text-white shadow-sm' : 'bg-red-50 text-red-800 hover:bg-red-100'
              }`}
            >
              Booked Only
            </button>
          </div>
        </div>
      </div>

      {/* 2D BUILDING SCHEMATIC */}
      <div className="bg-gray-50 rounded-2xl p-6 border border-gray-300 shadow-sm space-y-6">
        {/* ROOF BANNER */}
        <div className="bg-slate-900 text-white text-center py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest shadow-sm">
          🏢 BUILDING ROOF — {data?.hotel?.name || 'Luxury Hotel'}
        </div>

        {/* FLOORS LIST */}
        <div className="space-y-4">
          {filteredFloors.map((floor) => (
            <div key={floor.floorNumber} className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm space-y-3">
              {/* FLOOR LABEL */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="font-bold text-gray-800 text-sm">{floor.floorName}</span>
                <span className="text-xs text-gray-500 font-semibold">{floor.rooms.length} Rooms</span>
              </div>

              {/* ROOM BOXES ROW */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {floor.rooms.map((room) => {
                  const isCleaning = room.status === 'cleaning'
                  const isBooked =
                    !isCleaning &&
                    (room.status === 'occupied' ||
                      room.status === 'booked' ||
                      (room.bookings && room.bookings.length > 0))
                  const booking = room.bookings?.[0]

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => handleOpenRoom(room)}
                      className={`p-4 rounded-xl text-left border-2 transition-all hover:scale-[1.02] shadow-sm flex flex-col justify-between cursor-pointer ${
                        isCleaning
                          ? 'bg-sky-50 border-sky-500 text-sky-950 hover:bg-sky-100'
                          : isBooked
                          ? 'bg-red-50 border-red-500 text-red-950 hover:bg-red-100'
                          : 'bg-green-50 border-green-500 text-green-950 hover:bg-green-100'
                      }`}
                    >
                      {/* TOP: ROOM NUMBER & STATUS BADGE */}
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg font-bold">Room #{room.roomNumber}</span>
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded text-white ${
                            isCleaning ? 'bg-sky-600' : isBooked ? 'bg-red-600' : 'bg-green-600'
                          }`}
                        >
                          {isCleaning ? 'CLEANING' : isBooked ? 'BOOKED' : 'FREE'}
                        </span>
                      </div>

                      {/* MIDDLE: ROOM TYPE & PROMINENT GUEST NIGHTLY PRICE */}
                      <div className="text-xs space-y-1 mb-3">
                        <p className="font-bold text-gray-800">{room.roomType.name}</p>
                        <div className="inline-block px-2 py-0.5 bg-white/80 rounded border border-gray-300/70 text-emerald-900 font-extrabold text-xs">
                          PKR {room.roomType.basePrice.toLocaleString()}<span className="text-[10px] font-normal text-gray-600">/night</span>
                        </div>
                      </div>

                      {/* BOTTOM: 2D ROOM CARD SHOWS ONLY CURRENT GUEST NAME */}
                      <div className="pt-2 border-t border-black/10 text-xs flex items-center justify-between">
                        {isBooked && booking ? (
                          <span className="font-extrabold text-red-900 truncate">
                            👤 {booking.guest.firstName} {booking.guest.lastName}
                          </span>
                        ) : isCleaning ? (
                          <span className="text-sky-800 font-bold">🧹 Being cleaned</span>
                        ) : (
                          <span className="text-green-800 font-bold">Ready to Book</span>
                        )}
                        <span className="text-gray-500 font-bold text-[10px]">Click to Edit ➔</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* GROUND FOUNDATION */}
        <div className="bg-gray-300 text-gray-700 text-center py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider">
          Ground Level / Entrance & Lobby
        </div>
      </div>

      {/* ROOM DETAILS & EDIT MODAL */}
      {activeRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-[2.5rem] max-w-xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-5">
            {/* MODAL HEADER WITH DYNAMIC NIGHTLY PRICE BADGE */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">
                    Floor {activeRoom.floor} • Suite Unit
                  </span>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    PKR {currentNightlyPrice.toLocaleString()} / night
                  </span>
                </div>
                <h3 className="text-2xl font-bold font-serif text-slate-900 mt-1">
                  Room #{activeRoom.roomNumber}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* ROOM FLOOR REPOSITIONING CONTROL */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-base">🔄</span>
                <div>
                  <p className="font-bold text-slate-800">Room Floor Position</p>
                  <p className="text-[11px] text-slate-500">Move room to another floor level</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={activeRoom.floor}
                  onChange={async (e) => {
                    const newFloorVal = Number(e.target.value)
                    if (isNaN(newFloorVal)) return
                    try {
                      const res = await fetch('/api/manager/rooms/reposition', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${localStorage.getItem('token')}`,
                        },
                        body: JSON.stringify({ roomId: activeRoom.id, newFloor: newFloorVal }),
                      })
                      const data = await res.json()
                      if (data.success) {
                        alert(data.message)
                        setActiveRoom(null)
                        fetchBuilding()
                      } else {
                        alert(data.error || 'Failed to move room')
                      }
                    } catch {
                      alert('Error moving room floor position')
                    }
                  }}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((f) => (
                    <option key={f} value={f}>
                      Move to Floor {f} {f === 1 ? '(Ground Level)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* HOUSEKEEPING: room is being cleaned after check-out */}
            {activeRoom.status === 'cleaning' && (
              <div className="p-4 bg-sky-50 border border-sky-300 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <div className="text-xs text-sky-950">
                  <p className="font-bold text-sm">🧹 Cleaning in progress</p>
                  <p>The room becomes bookable again once housekeeping is done.</p>
                </div>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => frontDeskAction({ action: 'room_cleaned', roomId: activeRoom.id }, `Room #${activeRoom.roomNumber} is clean and available.`)}
                  className="py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm cursor-pointer disabled:opacity-50"
                >
                  Mark cleaned
                </button>
              </div>
            )}

            {/* ROOM DETAILS & BOOKING SECTION */}
            {activeRoom.status === 'occupied' || (activeRoom.bookings && activeRoom.bookings.length > 0) ? (
              <div className="p-5 bg-rose-50/80 border border-rose-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-950 text-sm flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    Current In-House Guest Details
                  </span>
                  <span className="text-[10px] bg-rose-200 text-rose-900 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">OCCUPIED</span>
                </div>

                {activeBooking ? (
                  <div className="text-xs text-slate-800 space-y-2.5 bg-white p-4 rounded-xl border border-rose-100 shadow-sm">
                    <div className="flex justify-between items-center border-b pb-2">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{activeBooking.guest.firstName} {activeBooking.guest.lastName}</p>
                        <p className="text-slate-500">{activeBooking.guest.email}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Total Bill Due</span>
                        <p className="font-black text-sm text-emerald-800">PKR {activeBooking.totalAmount?.toLocaleString()}</p>
                      </div>
                    </div>

                    {/* BOOKER ACCOUNT TRANSPARENCY */}
                    <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-950">
                      <span className="font-bold text-[10px] uppercase block text-amber-800">Booked By / Reservation Source:</span>
                      <span className="font-bold text-xs">
                        {bookerInfo?.name || 'Self / Online Guest'} {bookerInfo?.email ? `(${bookerInfo.email})` : ''}
                      </span>
                      {bookerInfo?.roleName && (
                        <span className="text-[10px] ml-1 bg-amber-200 text-amber-900 px-2 py-0.5 rounded font-extrabold">
                          {bookerInfo.roleName}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <p><strong>Phone:</strong> {activeBooking.guest.phone || 'N/A'}</p>
                      <p><strong>Stay Period:</strong> {new Date(activeBooking.checkIn).toLocaleDateString()} to {new Date(activeBooking.checkOut).toLocaleDateString()}</p>
                    </div>

                    {/* CONDITIONAL FOOD SERVICE (ONLY SHOW IF HASDINING) */}
                    {hasDining && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Active Guest Add-on Services:</span>
                          <span className="text-[10px] font-bold text-emerald-700">Services Total: +PKR {activeServicesTotal.toLocaleString()}</span>
                        </div>

                        {activeServices.length > 0 ? (
                          <div className="space-y-1.5">
                            {activeServices.map((srv) => (
                              <div
                                key={srv.id}
                                className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-900">{srv.name}</span>
                                  <span className="text-[11px] text-emerald-700 font-bold">(+PKR {Number(srv.price || 0).toLocaleString()})</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveOccupiedService(srv.id, Number(srv.price || 0))}
                                  disabled={removingServiceId === srv.id}
                                  className="text-rose-600 hover:text-rose-800 font-bold text-[11px] px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 transition-colors"
                                >
                                  {removingServiceId === srv.id ? 'Removing...' : 'Remove (-Charge)'}
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-[11px]">No add-on services currently assigned.</p>
                        )}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* ADD NEW SERVICE (ONLY IF HASDINING) */}
                {hasDining && (
                  <form onSubmit={handleAddOccupiedService} className="p-4 bg-amber-50/90 border border-amber-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
                        <span>🛎️ Add Guest Service & Charge Amount</span>
                      </span>
                      <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold uppercase">+Auto Total Adjust</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 text-[10px] uppercase mb-1">Service Description *</label>
                        <input
                          type="text"
                          placeholder="e.g. Airport Transfer, Extra Bed"
                          value={occupiedServiceName}
                          onChange={(e) => setOccupiedServiceName(e.target.value)}
                          className="w-full p-2.5 bg-white border border-amber-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 text-[10px] uppercase mb-1">Service Charge Amount (PKR) *</label>
                        <input
                          type="number"
                          placeholder="e.g. 3500"
                          value={occupiedServicePrice}
                          onChange={(e) => setOccupiedServicePrice(e.target.value)}
                          className="w-full p-2.5 bg-white border border-amber-300 rounded-xl text-xs font-bold text-emerald-900 outline-none focus:ring-2 focus:ring-amber-500"
                          min="0"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={addingOccupiedService}
                      className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all cursor-pointer"
                    >
                      {addingOccupiedService ? 'Adding & Updating Total...' : `➕ Add Service (+PKR ${Number(occupiedServicePrice || 0).toLocaleString()})`}
                    </button>
                  </form>
                )}

                {/* RECEPTIONIST MANDATORY CHECKOUT REMARKS */}
                {userRole === 'receptionist' && (
                  <div className="space-y-1.5 p-3.5 bg-rose-100/70 border border-rose-300 rounded-xl text-xs">
                    <label className="block font-bold text-rose-950 uppercase tracking-wider text-[11px]">
                      Receptionist Check-Out Remarks * (Required)
                    </label>
                    <textarea
                      placeholder="Write check-out remarks (e.g. Key returned on time, room handed over cleanly)..."
                      value={checkoutRemarks}
                      onChange={(e) => setCheckoutRemarks(e.target.value)}
                      rows={2}
                      className="w-full p-2.5 bg-white border border-rose-300 rounded-xl text-xs text-slate-900 font-medium outline-none focus:ring-2 focus:ring-rose-500"
                      required
                    />
                  </div>
                )}

                {/* CHECK-IN BUTTON (guest has arrived) */}
                {activeBooking &&
                  activeBooking.status !== 'checked_in' &&
                  new Date(activeBooking.checkIn).toISOString().slice(0, 10) <= new Date().toLocaleDateString('en-CA') && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        frontDeskAction(
                          { action: 'check_in', bookingId: activeBooking.id },
                          `${activeBooking.guest.firstName} checked in to Room #${activeRoom.roomNumber}.`
                        )
                      }
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      🛎️ Check In Guest (arrived)
                    </button>
                  )}

                {/* CHECKOUT BUTTON */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleRemoveUser}
                    disabled={actionLoading || (userRole === 'receptionist' && !checkoutRemarks.trim())}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {actionLoading ? 'Processing Checkout...' : 'Check-Out Guest / Make Available (🟢)'}
                  </button>
                </div>
              </div>
            ) : (
              /* IF FREE (GREEN): SHOW BOOK GUEST FORM */
              <div className="p-5 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-sm flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Assign Guest to Suite
                  </span>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">VACANT</span>
                </div>

                <form onSubmit={handleBookUser} className="space-y-4 text-xs">
                  {/* GUEST DETAILS */}
                  <div className="space-y-2.5">
                    <p className="font-bold text-slate-800">1. Guest Contact Information:</p>
                    
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="First Name *"
                        value={bookForm.guestFirstName}
                        onChange={(e) => setBookForm({ ...bookForm, guestFirstName: e.target.value })}
                        className="p-3 border border-emerald-200 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Last Name *"
                        value={bookForm.guestLastName}
                        onChange={(e) => setBookForm({ ...bookForm, guestLastName: e.target.value })}
                        className="p-3 border border-emerald-200 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </div>

                    <div>
                      <div className="relative">
                        <input
                          type="email"
                          placeholder="Guest Email Address * (e.g. guest@example.com)"
                          value={bookForm.guestEmail}
                          onChange={(e) => setBookForm({ ...bookForm, guestEmail: e.target.value })}
                          className={`w-full p-3 border rounded-xl bg-white text-sm font-medium outline-none transition-all ${
                            bookForm.guestEmail.trim().length > 0
                              ? emailValid
                                ? 'border-emerald-500 ring-2 ring-emerald-100'
                                : 'border-rose-500 ring-2 ring-rose-100 text-rose-900'
                              : 'border-emerald-200 focus:ring-2 focus:ring-emerald-500'
                          }`}
                          required
                        />
                        {bookForm.guestEmail.trim().length > 0 && (
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold">
                            {emailValid ? (
                              <span className="text-emerald-600">✓ Valid Format</span>
                            ) : (
                              <span className="text-rose-600">⚠️ Invalid Email Format</span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <input
                        type="tel"
                        placeholder="Phone Number (Optional)"
                        value={bookForm.guestPhone}
                        onChange={(e) => setBookForm({ ...bookForm, guestPhone: e.target.value })}
                        className="w-full p-3 border border-emerald-200 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* STAY DATES */}
                  <div className="space-y-2 pt-2 border-t border-emerald-100">
                    <p className="font-bold text-slate-800">2. Reservation Dates ({bookNights} Night{bookNights > 1 ? 's' : ''}):</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Check-In Date</label>
                        <input
                          type="date"
                          value={bookForm.checkInDate}
                          onChange={(e) => setBookForm({ ...bookForm, checkInDate: e.target.value })}
                          className="w-full p-2.5 border border-emerald-200 rounded-xl bg-white text-xs font-medium outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Check-Out Date</label>
                        <input
                          type="date"
                          value={bookForm.checkOutDate}
                          onChange={(e) => setBookForm({ ...bookForm, checkOutDate: e.target.value })}
                          className="w-full p-2.5 border border-emerald-200 rounded-xl bg-white text-xs font-medium outline-none"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* ADD-ON SERVICES BUILDER (ONLY SHOW IF HASDINING) */}
                  {hasDining && (
                    <div className="space-y-2.5 pt-2 border-t border-emerald-100">
                      <p className="font-bold text-slate-800">3. Select Add-on Services for Guest (Optional):</p>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Service Name"
                          value={newServiceName}
                          onChange={(e) => setNewServiceName(e.target.value)}
                          className="sm:col-span-2 p-2.5 border border-emerald-200 rounded-xl bg-white text-xs font-medium outline-none"
                        />
                        <div className="flex gap-1">
                          <input
                            type="number"
                            placeholder="Price (PKR)"
                            value={newServicePrice}
                            onChange={(e) => setNewServicePrice(e.target.value)}
                            className="w-full p-2.5 border border-emerald-200 rounded-xl bg-white text-xs font-bold text-emerald-900 outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleAddPendingService}
                            className="px-3 bg-emerald-700 text-white rounded-xl font-bold text-xs hover:bg-emerald-800"
                          >
                            +Add
                          </button>
                        </div>
                      </div>

                      {pendingServices.length > 0 && (
                        <div className="space-y-1.5 bg-white p-3 rounded-xl border border-emerald-200">
                          {pendingServices.map((srv) => (
                            <div key={srv.id} className="flex items-center justify-between text-xs p-1.5 bg-emerald-50 rounded-lg">
                              <span className="font-bold text-slate-800">{srv.name} — <span className="text-emerald-700">+PKR {srv.price.toLocaleString()}</span></span>
                              <button
                                type="button"
                                onClick={() => handleRemovePendingService(srv.id)}
                                className="text-rose-600 font-bold hover:underline text-[11px]"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* DYNAMIC LIVE PRICING BREAKDOWN (RECALCULATES ON CATEGORY CHANGE) */}
                  <div className="p-3.5 bg-white rounded-xl border border-emerald-200 space-y-1 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Category Rate ({bookNights} Night{bookNights > 1 ? 's' : ''} @ PKR {currentNightlyPrice.toLocaleString()}/night):</span>
                      <span className="font-bold text-slate-900">PKR {bookBaseRoomTotal.toLocaleString()}</span>
                    </div>
                    {hasDining && bookPendingServicesTotal > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Selected Add-on Services:</span>
                        <span>+PKR {bookPendingServicesTotal.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-black text-slate-900 border-t pt-1.5 mt-1">
                      <span>Total Reservation Cost:</span>
                      <span className="text-emerald-800 font-black">PKR {bookGrandTotal.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* SUBMIT BUTTON */}
                  <button
                    type="submit"
                    disabled={actionLoading || !emailValid}
                    className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl uppercase tracking-wider text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {actionLoading ? 'Creating Reservation...' : `Assign Guest & Confirm (PKR ${bookGrandTotal.toLocaleString()})`}
                  </button>
                </form>
              </div>
            )}

            {/* EDIT ROOM CONFIGURATION FORM WITH DYNAMIC CATEGORY PRICING RECALCULATION */}
            <form onSubmit={handleSaveRoom} className="space-y-4 border-t border-slate-100 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">Update Room Unit Configuration</h4>
                <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Category Price: PKR {currentNightlyPrice.toLocaleString()}/night
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Room Number *</label>
                  <input
                    type="text"
                    value={editForm.roomNumber}
                    onChange={(e) => setEditForm({ ...editForm, roomNumber: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Floor Level</label>
                  <input
                    type="number"
                    value={editForm.floor}
                    disabled
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-100 text-slate-500 text-sm font-bold cursor-not-allowed outline-none"
                  />
                </div>
              </div>

              {/* DYNAMIC ROOM CATEGORY DROPDOWN - UPDATES PRICE & TOTAL IMMEDIATELY */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Room Category / Type *</label>
                <select
                  value={editForm.roomTypeId}
                  onChange={(e) => setEditForm({ ...editForm, roomTypeId: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-emerald-500 rounded-xl bg-emerald-50/40 text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {data?.roomTypes?.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name} — PKR {rt.basePrice.toLocaleString()}/night
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                  Selecting a category dynamically updates the nightly price to PKR {currentNightlyPrice.toLocaleString()}/night and recalculates total reservation costs!
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Manual Status Override</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="available">🟢 Available</option>
                  <option value="occupied">🔴 Occupied</option>
                  <option value="cleaning">🟡 Cleaning</option>
                  <option value="maintenance">🟠 Maintenance</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleDeleteRoom}
                  disabled={actionLoading}
                  className="text-rose-600 hover:text-rose-800 font-bold text-xs hover:underline cursor-pointer"
                >
                  Delete Room Unit
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveRoom(null)}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
                  >
                    {actionLoading ? 'Saving Configuration...' : 'Save Configuration'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
