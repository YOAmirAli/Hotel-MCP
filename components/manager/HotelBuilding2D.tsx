"use client"

import { useState, useEffect } from 'react'

interface GuestInfo {
  id: number
  firstName: string
  lastName: string
  email: string
  phone?: string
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

export default function HotelBuilding2D() {
  const [data, setData] = useState<BuildingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedFloor, setSelectedFloor] = useState<number | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'vacant' | 'booked'>('all')

  // Active room for modal
  const [activeRoom, setActiveRoom] = useState<RoomUnit | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Booking Form State
  const [bookForm, setBookForm] = useState({
    guestFirstName: '',
    guestLastName: '',
    guestEmail: '',
    guestPhone: '',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
  })

  // Edit Room Form State
  const [editForm, setEditForm] = useState({
    roomNumber: '',
    floor: 1,
    roomTypeId: 1,
    status: 'available',
  })

  // Service Dispatch State
  const [selectedService, setSelectedService] = useState('food_dining')
  const [serviceNotes, setServiceNotes] = useState('')
  const [dispatchingService, setDispatchingService] = useState(false)

  useEffect(() => {
    fetchBuilding()
  }, [])

  async function handleDispatchService(e: React.FormEvent) {
    e.preventDefault()
    if (!activeRoom || !data?.hotel) return

    const booking = activeRoom.bookings?.[0]
    const guestName = booking ? `${booking.guest.firstName} ${booking.guest.lastName}` : 'Room Guest'
    const guestEmail = booking ? booking.guest.email : 'guest@hotel.com'

    setDispatchingService(true)
    try {
      const res = await fetch('/api/food-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          hotelId: data.hotel.id,
          guestName,
          guestEmail,
          roomNumber: activeRoom.roomNumber,
          instructions: serviceNotes || `Manager assigned service: ${selectedService}`,
          items: [
            {
              name: selectedService === 'food_dining'
                ? '🍽️ Gourmet Dining / Room Service'
                : selectedService === 'wifi'
                ? '📶 High-Speed Premium Fiber WiFi Pass'
                : selectedService === 'laundry'
                ? '☕ Express Butler & Laundry Service'
                : '🧖 Spa & Massage Pass',
              price: 0,
              quantity: 1,
            },
          ],
        }),
      })

      const json = await res.json()
      if (json.success) {
        showToast('success', `Service dispatched to Room #${activeRoom.roomNumber}!`)
        setServiceNotes('')
      } else {
        showToast('error', json.error || 'Failed to dispatch service')
      }
    } catch {
      showToast('error', 'Error dispatching service')
    } finally {
      setDispatchingService(false)
    }
  }

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchBuilding() {
    try {
      const res = await fetch('/api/manager/building', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const json = await res.json()
      if (json.success) {
        setData(json)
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
  }

  // Remove User / Release Room (Turn Green)
  async function handleRemoveUser() {
    if (!activeRoom) return
    if (!confirm(`Are you sure you want to remove the user from Room #${activeRoom.roomNumber} and make it Free (Green)?`)) {
      return
    }
    setActionLoading(true)
    try {
      const res = await fetch(`/api/manager/rooms/${activeRoom.id}/book`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', `User removed from Room #${activeRoom.roomNumber}. Room is now FREE (Green).`)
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

  // Book a User (Turn Red)
  async function handleBookUser(e: React.FormEvent) {
    e.preventDefault()
    if (!activeRoom) return
    setActionLoading(true)
    try {
      const res = await fetch(`/api/manager/rooms/${activeRoom.id}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(bookForm),
      })
      const resData = await res.json()
      if (resData.success) {
        showToast('success', `Room #${activeRoom.roomNumber} is now BOOKED (Red) for ${bookForm.guestFirstName}.`)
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

  // Save Room Details (Edit room number, floor, type, status)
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
        showToast('success', `Room #${editForm.roomNumber} details updated!`)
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
      <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-500">
        <p>Loading 2D Building...</p>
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

  return (
    <div className="space-y-6">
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

      {/* TOP SIMPLE CONTROL PANEL */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {data?.hotel?.name || 'Hotel Building'} — 2D Floor Plan
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Click any room box to edit its details, assign a guest, or remove a user.
            </p>
          </div>

          {/* SIMPLE COLOR LEGEND */}
          <div className="flex items-center gap-4 text-sm font-semibold">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 text-green-800 border border-green-200">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              <span>Green = Free / Vacant ({stats.vacantCount})</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 text-red-800 border border-red-200">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span>Red = Booked ({stats.bookedCount})</span>
            </div>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-600">Filter Floor:</span>
            <button
              onClick={() => setSelectedFloor('all')}
              className={`px-3 py-1 rounded-md font-medium ${
                selectedFloor === 'all' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Floors
            </button>
            {floors.map((f) => (
              <button
                key={f.floorNumber}
                onClick={() => setSelectedFloor(f.floorNumber)}
                className={`px-3 py-1 rounded-md font-medium ${
                  selectedFloor === f.floorNumber ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Floor {f.floorNumber}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-600">Status:</span>
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-md font-medium ${
                statusFilter === 'all' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('vacant')}
              className={`px-3 py-1 rounded-md font-medium ${
                statusFilter === 'vacant' ? 'bg-green-600 text-white' : 'bg-green-50 text-green-700 hover:bg-green-100'
              }`}
            >
              Free Only
            </button>
            <button
              onClick={() => setStatusFilter('booked')}
              className={`px-3 py-1 rounded-md font-medium ${
                statusFilter === 'booked' ? 'bg-red-600 text-white' : 'bg-red-50 text-red-700 hover:bg-red-100'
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
        <div className="bg-gray-800 text-white text-center py-2 rounded-xl text-xs font-bold uppercase tracking-widest">
          🏢 Building Roof — {data?.hotel?.name || 'Hotel'}
        </div>

        {/* FLOORS LIST */}
        <div className="space-y-4">
          {filteredFloors.map((floor) => (
            <div key={floor.floorNumber} className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm space-y-3">
              {/* FLOOR LABEL */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <span className="font-bold text-gray-800 text-sm">{floor.floorName}</span>
                <span className="text-xs text-gray-500 font-medium">{floor.rooms.length} Rooms</span>
              </div>

              {/* ROOM BOXES ROW */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {floor.rooms.map((room) => {
                  const isBooked =
                    room.status === 'occupied' ||
                    room.status === 'booked' ||
                    (room.bookings && room.bookings.length > 0)
                  const booking = room.bookings?.[0]

                  return (
                    <button
                      key={room.id}
                      onClick={() => handleOpenRoom(room)}
                      className={`p-4 rounded-xl text-left border-2 transition-all hover:scale-[1.02] shadow-sm flex flex-col justify-between ${
                        isBooked
                          ? 'bg-red-50 border-red-500 text-red-950 hover:bg-red-100'
                          : 'bg-green-50 border-green-500 text-green-950 hover:bg-green-100'
                      }`}
                    >
                      {/* TOP: ROOM NUMBER & BADGE */}
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg font-bold">Room #{room.roomNumber}</span>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded text-white ${
                            isBooked ? 'bg-red-600' : 'bg-green-600'
                          }`}
                        >
                          {isBooked ? 'BOOKED' : 'FREE'}
                        </span>
                      </div>

                      {/* MIDDLE: ROOM TYPE */}
                      <div className="text-xs space-y-1 mb-3">
                        <p className="font-semibold text-gray-800">{room.roomType.name}</p>
                        <p className="text-gray-600">PKR {room.roomType.basePrice.toLocaleString()}/night</p>
                      </div>

                      {/* BOTTOM: OCCUPIED BY OR CLICK INSTRUCTION */}
                      <div className="pt-2 border-t border-black/10 text-xs flex items-center justify-between">
                        {isBooked && booking ? (
                          <span className="font-bold text-red-800 truncate">
                            👤 {booking.guest.firstName} {booking.guest.lastName}
                          </span>
                        ) : (
                          <span className="text-green-800 font-medium">Ready to Book</span>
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
        <div className="bg-gray-300 text-gray-700 text-center py-2 rounded-xl text-xs font-bold">
          Ground Level / Entrance & Lobby
        </div>
      </div>

      {/* LUXURY ROOM DETAILS & EDIT MODAL */}
      {activeRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-[2.5rem] max-w-xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-6">
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Floor {activeRoom.floor} • Room Unit
                </span>
                <h3 className="text-2xl font-bold font-serif-title text-slate-900 mt-1">
                  Room #{activeRoom.roomNumber}
                </h3>
                <p className="text-xs text-slate-500 font-medium">{activeRoom.roomType.name} (PKR {activeRoom.roomType.basePrice.toLocaleString()}/night)</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            {/* IF BOOKED (RED): SHOW GUEST INFO & REMOVE USER BUTTON */}
            {activeRoom.status === 'occupied' || (activeRoom.bookings && activeRoom.bookings.length > 0) ? (
              <div className="p-5 bg-rose-50/80 border border-rose-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-950 text-sm flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    Current In-House Guest Details
                  </span>
                  <span className="text-[10px] bg-rose-200 text-rose-900 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">OCCUPIED</span>
                </div>

                {activeRoom.bookings && activeRoom.bookings.length > 0 ? (
                  <div className="text-xs text-slate-800 space-y-1.5 bg-white/70 p-3.5 rounded-xl border border-rose-100">
                    <p><strong>Guest Name:</strong> {activeRoom.bookings[0].guest.firstName} {activeRoom.bookings[0].guest.lastName}</p>
                    <p><strong>Email:</strong> {activeRoom.bookings[0].guest.email}</p>
                    <p><strong>Phone:</strong> {activeRoom.bookings[0].guest.phone || 'N/A'}</p>
                    <p><strong>Check-In:</strong> {new Date(activeRoom.bookings[0].checkIn).toLocaleDateString()}</p>
                    <p><strong>Check-Out:</strong> {new Date(activeRoom.bookings[0].checkOut).toLocaleDateString()}</p>
                    <p><strong>Total Amount:</strong> PKR {activeRoom.bookings[0].totalAmount?.toLocaleString()}</p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">Room is currently marked as occupied.</p>
                )}

                {/* REMOVE USER BUTTON */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleRemoveUser}
                    disabled={actionLoading}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm"
                  >
                    {actionLoading ? 'Processing Checkout...' : 'Check-Out Guest / Make Available (🟢)'}
                  </button>
                </div>

                {/* ASSIGN AVAILABLE HOTEL SERVICES FORM */}
                <form onSubmit={handleDispatchService} className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-3 mt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
                      <span>🛠️ Assign Hotel Services to Guest</span>
                    </span>
                    <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-extrabold uppercase">AVAILABLE SERVICES</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    <label className={`p-2.5 rounded-xl border cursor-pointer text-center transition-all ${
                      selectedService === 'food_dining' ? 'bg-amber-100 border-amber-500 font-extrabold text-amber-950 shadow-xs' : 'bg-white border-amber-200 text-slate-700'
                    }`}>
                      <input
                        type="radio"
                        name="service"
                        value="food_dining"
                        checked={selectedService === 'food_dining'}
                        onChange={(e) => setSelectedService(e.target.value)}
                        className="sr-only"
                      />
                      🍽️ Food & Dining
                    </label>

                    <label className={`p-2.5 rounded-xl border cursor-pointer text-center transition-all ${
                      selectedService === 'wifi' ? 'bg-amber-100 border-amber-500 font-extrabold text-amber-950 shadow-xs' : 'bg-white border-amber-200 text-slate-700'
                    }`}>
                      <input
                        type="radio"
                        name="service"
                        value="wifi"
                        checked={selectedService === 'wifi'}
                        onChange={(e) => setSelectedService(e.target.value)}
                        className="sr-only"
                      />
                      📶 Premium WiFi
                    </label>

                    <label className={`p-2.5 rounded-xl border cursor-pointer text-center transition-all ${
                      selectedService === 'laundry' ? 'bg-amber-100 border-amber-500 font-extrabold text-amber-950 shadow-xs' : 'bg-white border-amber-200 text-slate-700'
                    }`}>
                      <input
                        type="radio"
                        name="service"
                        value="laundry"
                        checked={selectedService === 'laundry'}
                        onChange={(e) => setSelectedService(e.target.value)}
                        className="sr-only"
                      />
                      ☕ Laundry Service
                    </label>

                    <label className={`p-2.5 rounded-xl border cursor-pointer text-center transition-all ${
                      selectedService === 'spa' ? 'bg-amber-100 border-amber-500 font-extrabold text-amber-950 shadow-xs' : 'bg-white border-amber-200 text-slate-700'
                    }`}>
                      <input
                        type="radio"
                        name="service"
                        value="spa"
                        checked={selectedService === 'spa'}
                        onChange={(e) => setSelectedService(e.target.value)}
                        className="sr-only"
                      />
                      🧖 Spa & Massage
                    </label>
                  </div>

                  <input
                    type="text"
                    placeholder="Instructions / Custom Service Notes (optional)..."
                    value={serviceNotes}
                    onChange={(e) => setServiceNotes(e.target.value)}
                    className="w-full p-2.5 bg-white border border-amber-200 text-slate-900 rounded-xl text-xs outline-none focus:border-amber-500 font-medium"
                  />

                  <button
                    type="submit"
                    disabled={dispatchingService}
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    {dispatchingService ? 'Dispatching...' : '⚡ Dispatch Service to Room Guest'}
                  </button>
                </form>
              </div>
            ) : (
              /* IF FREE (GREEN): SHOW BOOK GUEST FORM */
              <div className="p-5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-sm flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Room is Ready for Booking
                  </span>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">VACANT</span>
                </div>

                <form onSubmit={handleBookUser} className="space-y-3 text-xs">
                  <p className="font-bold text-slate-700">Assign / Book a Guest for this Suite:</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="First Name *"
                      value={bookForm.guestFirstName}
                      onChange={(e) => setBookForm({ ...bookForm, guestFirstName: e.target.value })}
                      className="p-3 border border-emerald-200 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Last Name *"
                      value={bookForm.guestLastName}
                      onChange={(e) => setBookForm({ ...bookForm, guestLastName: e.target.value })}
                      className="p-3 border border-emerald-200 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="email"
                      placeholder="Email Address *"
                      value={bookForm.guestEmail}
                      onChange={(e) => setBookForm({ ...bookForm, guestEmail: e.target.value })}
                      className="p-3 border border-emerald-200 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      value={bookForm.guestPhone}
                      onChange={(e) => setBookForm({ ...bookForm, guestPhone: e.target.value })}
                      className="p-3 border border-emerald-200 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl uppercase tracking-wider text-xs shadow-md transition-all"
                  >
                    {actionLoading ? 'Creating Reservation...' : 'Assign Guest to Room (Turn Red 🔴)'}
                  </button>
                </form>
              </div>
            )}

            {/* EDIT ROOM DETAILS FORM */}
            <form onSubmit={handleSaveRoom} className="space-y-4 border-t border-slate-100 pt-4 text-xs">
              <h4 className="font-bold text-slate-900 text-sm">Update Room Unit Configuration</h4>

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
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Floor Level (Fixed on Reg.)</label>
                  <input
                    type="number"
                    value={editForm.floor}
                    disabled
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-100 text-slate-500 text-sm font-bold cursor-not-allowed outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Room Category / Type</label>
                <select
                  value={editForm.roomTypeId}
                  onChange={(e) => setEditForm({ ...editForm, roomTypeId: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {data?.roomTypes?.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name} — PKR {rt.basePrice.toLocaleString()}/night
                    </option>
                  ))}
                </select>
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
                  className="text-rose-600 hover:text-rose-800 font-bold text-xs hover:underline"
                >
                  Delete Room Unit
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveRoom(null)}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md"
                  >
                    {actionLoading ? 'Saving...' : 'Save Changes'}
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
