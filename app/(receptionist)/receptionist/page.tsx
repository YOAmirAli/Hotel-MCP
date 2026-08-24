"use client"

import { useState, useEffect } from 'react'

interface GuestItem {
  id: number
  firstName: string
  lastName: string
  email: string
  phone?: string | null
}

interface ActiveBooking {
  id: number
  checkIn: string
  checkOut: string
  totalAmount: number
  status: string
  guest: GuestItem
}

interface RoomItem {
  id: number
  roomNumber: string
  floor: number
  status: string // available, occupied, maintenance
  maintenanceNotes?: string | null
  activeBooking?: ActiveBooking | null
  roomTypeName: string
  basePrice: number
  capacity: number
}

interface BookingItem {
  id: number
  checkIn: string
  checkOut: string
  totalAmount: number
  status: string
  guest: GuestItem
  room?: {
    roomNumber: string
    roomType?: {
      name: string
    }
  }
}

interface HotelStats {
  id: number
  name: string
  city: string
  address: string
  totalFloors: number
  totalRooms: number
  availableRooms: number
  occupiedRooms: number
  maintenanceRooms: number
}

export default function ReceptionistDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [hotelStats, setHotelStats] = useState<HotelStats | null>(null)
  const [rooms, setRooms] = useState<RoomItem[]>([])
  const [activeBookings, setActiveBookings] = useState<BookingItem[]>([])
  const [selectedFloor, setSelectedFloor] = useState<number | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Selected Room for Edit / Booking Modal
  const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(null)
  const [modalTab, setModalTab] = useState<'status' | 'booking' | 'edit_dates'>('status')

  // Status & Maintenance Form State
  const [targetStatus, setTargetStatus] = useState<string>('available')
  const [maintenanceNotesInput, setMaintenanceNotesInput] = useState('')
  const [updatingRoom, setUpdatingRoom] = useState(false)
  const [roomActionMsg, setRoomActionMsg] = useState('')
  const [roomActionError, setRoomActionError] = useState('')

  // Walk-in Booking Form State
  const [bookingForm, setBookingForm] = useState({
    guestFirstName: '',
    guestLastName: '',
    guestEmail: '',
    guestPhone: '',
    checkIn: new Date().toISOString().split('T')[0],
    checkOut: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    paymentMethod: 'cash',
  })

  // Edit Booking Dates Form State
  const [editCheckIn, setEditCheckIn] = useState('')
  const [editCheckOut, setEditCheckOut] = useState('')

  // Mandatory Guest Removal Modal State
  const [selectedGuestForRemoval, setSelectedGuestForRemoval] = useState<{ id: number; name: string; email: string } | null>(null)
  const [removalReason, setRemovalReason] = useState('')
  const [removingGuest, setRemovingGuest] = useState(false)
  const [removalError, setRemovalError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const res = await fetch('/api/receptionist/data', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to load front desk data')
        return
      }

      setHotelStats(data.hotel)
      setRooms(data.rooms || [])
      setActiveBookings(data.activeBookings || [])
    } catch {
      setError('Network error while loading data')
    } finally {
      setLoading(false)
    }
  }

  // Open Room Control Modal when receptionist clicks ANY room card
  function openRoomModal(room: RoomItem) {
    setSelectedRoom(room)
    setTargetStatus(room.status)
    setMaintenanceNotesInput(room.maintenanceNotes || '')
    setRoomActionMsg('')
    setRoomActionError('')

    const today = new Date().toISOString().split('T')[0]
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

    setBookingForm({
      guestFirstName: '',
      guestLastName: '',
      guestEmail: '',
      guestPhone: '',
      checkIn: today,
      checkOut: tomorrow,
      paymentMethod: 'cash',
    })

    if (room.activeBooking) {
      setEditCheckIn(room.activeBooking.checkIn.split('T')[0])
      setEditCheckOut(room.activeBooking.checkOut.split('T')[0])
      setModalTab('status')
    } else {
      setModalTab(room.status === 'available' ? 'booking' : 'status')
    }
  }

  // Handle Room Status Update
  async function handleSaveRoomStatus(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom) return

    if (targetStatus === 'maintenance' && (!maintenanceNotesInput || maintenanceNotesInput.trim().length < 4)) {
      setRoomActionError('Mandatory Requirement: Please provide a detailed maintenance description.')
      return
    }

    setUpdatingRoom(true)
    setRoomActionError('')
    setRoomActionMsg('')

    try {
      const res = await fetch('/api/receptionist/data', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          action: 'update_status',
          roomId: selectedRoom.id,
          status: targetStatus,
          maintenanceNotes: maintenanceNotesInput.trim(),
        }),
      })

      const data = await res.json()

      if (data.success) {
        setRoomActionMsg(data.message)
        setTimeout(async () => {
          setSelectedRoom(null)
          await loadData()
        }, 1000)
      } else {
        setRoomActionError(data.error || 'Failed to update room status')
      }
    } catch {
      setRoomActionError('Network error while updating status.')
    } finally {
      setUpdatingRoom(false)
    }
  }

  // Handle Guest Check Out & Release Room
  async function handleCheckoutGuest() {
    if (!selectedRoom) return

    if (!confirm(`Check out guest from Room #${selectedRoom.roomNumber} and release status to VACANT / Available?`)) {
      return
    }

    setUpdatingRoom(true)
    setRoomActionError('')
    setRoomActionMsg('')

    try {
      const res = await fetch('/api/receptionist/data', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          action: 'checkout',
          roomId: selectedRoom.id,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setRoomActionMsg(data.message)
        setTimeout(async () => {
          setSelectedRoom(null)
          await loadData()
        }, 1000)
      } else {
        setRoomActionError(data.error || 'Failed to check out guest')
      }
    } catch {
      setRoomActionError('Error checking out guest.')
    } finally {
      setUpdatingRoom(false)
    }
  }

  // Handle Edit Reservation Dates with Strict Validation
  async function handleUpdateBookingDates(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom?.activeBooking) return

    const start = new Date(editCheckIn)
    const end = new Date(editCheckOut)

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setRoomActionError('Please enter valid dates.')
      return
    }

    if (end <= start) {
      setRoomActionError('Invalid Booking Dates: Check-out date must be AFTER Check-in date.')
      return
    }

    setUpdatingRoom(true)
    setRoomActionError('')
    setRoomActionMsg('')

    try {
      const res = await fetch('/api/receptionist/data', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          action: 'update_booking_dates',
          bookingId: selectedRoom.activeBooking.id,
          checkIn: editCheckIn,
          checkOut: editCheckOut,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setRoomActionMsg(data.message)
        setTimeout(async () => {
          setSelectedRoom(null)
          await loadData()
        }, 1000)
      } else {
        setRoomActionError(data.error || 'Failed to update booking dates')
      }
    } catch {
      setRoomActionError('Network error while updating dates.')
    } finally {
      setUpdatingRoom(false)
    }
  }

  // Handle Walk-In Booking
  async function handleBookRoom(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom) return

    const checkInDate = new Date(bookingForm.checkIn)
    const checkOutDate = new Date(bookingForm.checkOut)

    if (checkOutDate <= checkInDate) {
      setRoomActionError('Invalid Booking Dates: Check-out date must be AFTER the Check-in date.')
      return
    }

    setUpdatingRoom(true)
    setRoomActionError('')
    setRoomActionMsg('')

    try {
      const res = await fetch('/api/receptionist/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          roomId: selectedRoom.id,
          ...bookingForm,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setRoomActionMsg(data.message)
        setTimeout(async () => {
          setSelectedRoom(null)
          await loadData()
        }, 1200)
      } else {
        setRoomActionError(data.error || 'Failed to book room')
      }
    } catch {
      setRoomActionError('Network error while booking room.')
    } finally {
      setUpdatingRoom(false)
    }
  }

  // Handle Guest Removal by Receptionist with mandatory reason
  async function handleRemoveGuest(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedGuestForRemoval) return

    if (!removalReason || removalReason.trim().length < 5) {
      setRemovalError('Mandatory Requirement: Receptionists must provide a detailed explanation/description for removing a guest.')
      return
    }

    setRemovingGuest(true)
    setRemovalError('')

    try {
      const res = await fetch(`/api/guests/${selectedGuestForRemoval.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ reason: removalReason.trim() }),
      })

      const data = await res.json()

      if (data.success) {
        setSelectedGuestForRemoval(null)
        setRemovalReason('')
        await loadData()
      } else {
        setRemovalError(data.error || 'Failed to remove guest')
      }
    } catch {
      setRemovalError('Error removing guest.')
    } finally {
      setRemovingGuest(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3 text-slate-700">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Loading Live Room Inventory...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 bg-rose-50 border border-rose-200 text-rose-800 rounded-3xl max-w-xl mx-auto my-12 text-center space-y-3">
        <h3 className="font-extrabold text-lg">Access Notification</h3>
        <p className="text-sm font-medium">{error}</p>
      </div>
    )
  }

  // Filter rooms by floor and search query
  const filteredRooms = rooms.filter((r) => {
    const matchesFloor = selectedFloor === 'all' || r.floor === selectedFloor
    const matchesSearch =
      searchQuery === '' ||
      r.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.roomTypeName.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFloor && matchesSearch
  })

  // Get list of unique floors
  const floors = Array.from(new Set(rooms.map((r) => r.floor))).sort((a, b) => a - b)

  const formatPrice = (amount: number) => `Rs ${amount.toLocaleString()}`

  return (
    <div className="space-y-8 animate-fade-in">
      {/* FRONT DESK HEADER & LIVE KPI STRIP (LIGHT MODE) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-black uppercase tracking-wider">
            Front Desk Room Control
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            {hotelStats?.name || 'Hotel Property'}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            📍 {hotelStats?.address}, {hotelStats?.city} • {hotelStats?.totalFloors} Building Floors
          </p>
        </div>

        {/* LIVE KPI BREAKDOWN STRIP */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 text-center min-w-[100px]">
            <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-600" /> Vacant
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-0.5">{hotelStats?.availableRooms || 0}</p>
          </div>

          <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 text-center min-w-[100px]">
            <p className="text-[10px] font-bold text-rose-800 uppercase tracking-wider flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-600" /> Occupied
            </p>
            <p className="text-2xl font-black text-rose-700 mt-0.5">{hotelStats?.occupiedRooms || 0}</p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-center min-w-[110px]">
            <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-600" /> Maintenance
            </p>
            <p className="text-2xl font-black text-amber-700 mt-0.5">{hotelStats?.maintenanceRooms || 0}</p>
          </div>

          <div className="bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3 text-center min-w-[100px]">
            <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Total Rooms</p>
            <p className="text-2xl font-black text-slate-800 mt-0.5">{hotelStats?.totalRooms || 0}</p>
          </div>
        </div>
      </div>

      {/* ROOM INVENTORY & LIVE FLOOR GRID */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
              <span>🛏️ Room Inventory & Live Status Grid</span>
            </h3>
            <p className="text-xs text-slate-500">
              💡 <strong className="text-slate-700">Click ANY room card below</strong> to edit room status, book walk-ins, edit reservation dates, or check out guests.
            </p>
          </div>

          {/* Controls: Search & Floor Tabs */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search room # or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3.5 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-500 font-medium"
            />

            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSelectedFloor('all')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  selectedFloor === 'all' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Floors
              </button>
              {floors.map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => setSelectedFloor(fl)}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    selectedFloor === fl ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Floor {fl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ROOM GRID CARDS (CLICK ANY ROOM TO EDIT & CONTROL) */}
        {filteredRooms.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm font-medium">
            No room units match the selected floor or search criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredRooms.map((room) => {
              const isVacant = room.status === 'available'
              const isMaintenance = room.status === 'maintenance' || room.status === 'out_of_service'
              const isOccupied = room.status === 'occupied'
              const activeBooking = room.activeBooking

              return (
                <div
                  key={room.id}
                  onClick={() => openRoomModal(room)}
                  className={`rounded-2xl p-4 border transition-all cursor-pointer transform hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between space-y-3 ${
                    isVacant
                      ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-500'
                      : isMaintenance
                      ? 'bg-amber-50/60 border-amber-200 hover:border-amber-500'
                      : 'bg-rose-50/40 border-rose-200 hover:border-rose-500'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">
                        FL-{room.floor}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                          isVacant
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : isMaintenance
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {isVacant ? 'VACANT' : isMaintenance ? 'MAINTENANCE' : 'OCCUPIED'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-1">
                      <h4 className="font-extrabold text-xl text-slate-900">
                        {room.roomNumber}
                      </h4>
                      <span className="text-[10px] font-extrabold text-slate-500 bg-white/80 px-2 py-0.5 rounded-lg border border-slate-200">
                        ✏️ Click to Edit
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-1 font-medium">{room.roomTypeName}</p>
                    <p className="text-xs font-extrabold text-emerald-700 mt-1">{formatPrice(room.basePrice)}/nt</p>

                    {/* OCCUPANT GUEST DETAILS IF OCCUPIED */}
                    {isOccupied && activeBooking && (
                      <div className="mt-2 p-2.5 bg-rose-100/70 border border-rose-200 rounded-xl text-[11px] space-y-0.5">
                        <p className="font-extrabold text-rose-950 truncate">
                          👤 {activeBooking.guest.firstName} {activeBooking.guest.lastName}
                        </p>
                        <p className="text-[10px] text-rose-800 font-mono">
                          📅 {new Date(activeBooking.checkIn).toLocaleDateString()} ➔ {new Date(activeBooking.checkOut).toLocaleDateString()}
                        </p>
                      </div>
                    )}

                    {/* MAINTENANCE NOTES IF IN MAINTENANCE */}
                    {isMaintenance && room.maintenanceNotes && (
                      <div className="mt-2 p-2 bg-amber-100/70 border border-amber-300 rounded-lg text-[11px] text-amber-900 font-medium italic">
                        🔧 "{room.maintenanceNotes}"
                      </div>
                    )}
                  </div>

                  {/* ROOM CARD FOOTER ACTION */}
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] font-bold">
                    {isVacant ? (
                      <span className="text-emerald-700 uppercase tracking-wider">+ Click to Book Guest</span>
                    ) : isOccupied ? (
                      <span className="text-rose-700 uppercase tracking-wider">Click to Edit / Check Out</span>
                    ) : (
                      <span className="text-amber-800 uppercase tracking-wider">Click to Edit / Clear Maintenance</span>
                    )}
                    <span className="text-slate-400">➔</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* FRONT DESK RECENT BOOKINGS TABLE */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
            <span>📋 Front Desk Bookings & Reservations</span>
          </h3>
          <span className="text-xs text-slate-500 font-bold">{activeBookings.length} Total Bookings</span>
        </div>

        {activeBookings.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs">
            No active guest bookings recorded for this hotel yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-100 text-slate-600 uppercase font-mono text-[10px]">
                <tr>
                  <th className="p-3">Guest Name</th>
                  <th className="p-3">Room #</th>
                  <th className="p-3">Dates</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {activeBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <p className="font-extrabold text-slate-900">{b.guest.firstName} {b.guest.lastName}</p>
                      <p className="text-[10px] text-slate-500">{b.guest.email}</p>
                    </td>
                    <td className="p-3 font-mono font-extrabold text-emerald-700">
                      {b.room?.roomNumber || 'Unassigned'}
                    </td>
                    <td className="p-3 font-mono text-[11px]">
                      {new Date(b.checkIn).toLocaleDateString()} ➔ {new Date(b.checkOut).toLocaleDateString()}
                    </td>
                    <td className="p-3 font-extrabold text-slate-900">{formatPrice(b.totalAmount)}</td>
                    <td className="p-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {b.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGuestForRemoval({
                            id: (b.guest as any).id,
                            name: `${b.guest.firstName} ${b.guest.lastName}`,
                            email: b.guest.email,
                          })
                          setRemovalReason('')
                          setRemovalError('')
                        }}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Remove Guest
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MASTER ROOM EDIT & CONTROL MODAL */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5 animate-slide-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                    Front Desk Room Control
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      selectedRoom.status === 'available'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : selectedRoom.status === 'maintenance'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {selectedRoom.status === 'available' ? 'VACANT' : selectedRoom.status === 'maintenance' ? 'MAINTENANCE' : 'OCCUPIED'}
                  </span>
                </div>

                <h3 className="font-extrabold text-2xl text-slate-900 mt-1">
                  Edit Room #{selectedRoom.roomNumber}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {selectedRoom.roomTypeName} • Floor {selectedRoom.floor} • {formatPrice(selectedRoom.basePrice)}/night
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Action Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setModalTab('status')}
                className={`flex-1 py-1.5 rounded-lg transition-all ${
                  modalTab === 'status' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ⚙️ Status & Maintenance
              </button>
              {selectedRoom.status === 'available' ? (
                <button
                  type="button"
                  onClick={() => setModalTab('booking')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    modalTab === 'booking' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  + Express Walk-In Booking
                </button>
              ) : selectedRoom.activeBooking ? (
                <button
                  type="button"
                  onClick={() => setModalTab('edit_dates')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    modalTab === 'edit_dates' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  📅 Edit Booking Dates
                </button>
              ) : null}
            </div>

            {/* Feedback Notifications */}
            {roomActionError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-bold">
                ⚠️ {roomActionError}
              </div>
            )}

            {roomActionMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-bold">
                ✅ {roomActionMsg}
              </div>
            )}

            {/* TAB 1: STATUS & MAINTENANCE CONTROL */}
            {modalTab === 'status' && (
              <form onSubmit={handleSaveRoomStatus} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                    Select Target Room Status *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetStatus('available')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        targetStatus === 'available'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-extrabold ring-2 ring-emerald-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="block text-base">🟢</span>
                      <span className="text-xs">VACANT</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetStatus('occupied')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        targetStatus === 'occupied'
                          ? 'bg-rose-50 border-rose-500 text-rose-900 font-extrabold ring-2 ring-rose-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="block text-base">🔴</span>
                      <span className="text-xs">OCCUPIED</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetStatus('maintenance')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        targetStatus === 'maintenance'
                          ? 'bg-amber-50 border-amber-500 text-amber-900 font-extrabold ring-2 ring-amber-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="block text-base">🟡</span>
                      <span className="text-xs">MAINTENANCE</span>
                    </button>
                  </div>
                </div>

                {targetStatus === 'maintenance' && (
                  <div>
                    <label className="block text-xs font-extrabold text-amber-900 uppercase tracking-wider mb-1.5">
                      Reason & Description for Maintenance *
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Mandatory notes for Manager & Admin (e.g. AC leaking, plumbing repair, painting walls)..."
                      value={maintenanceNotesInput}
                      onChange={(e) => setMaintenanceNotesInput(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-amber-500 font-medium"
                    />
                  </div>
                )}

                {/* OCCUPANT INFO & CHECKOUT BUTTON IF OCCUPIED */}
                {selectedRoom.activeBooking && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-rose-200 pb-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-900">
                        Current Room Occupant
                      </span>
                      <span className="text-xs font-bold text-rose-800">
                        {formatPrice(selectedRoom.activeBooking.totalAmount)}
                      </span>
                    </div>

                    <div className="text-xs space-y-1 text-slate-800">
                      <p className="font-extrabold text-slate-900">
                        👤 {selectedRoom.activeBooking.guest.firstName} {selectedRoom.activeBooking.guest.lastName}
                      </p>
                      <p className="text-slate-600">📧 {selectedRoom.activeBooking.guest.email}</p>
                      <p className="font-mono text-[11px] text-rose-900 font-bold">
                        📅 {new Date(selectedRoom.activeBooking.checkIn).toLocaleDateString()} ➔ {new Date(selectedRoom.activeBooking.checkOut).toLocaleDateString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCheckoutGuest}
                      disabled={updatingRoom}
                      className="w-full py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-xl text-xs uppercase shadow-sm cursor-pointer"
                    >
                      🚪 Check Out Guest & Release Room to VACANT
                    </button>
                  </div>
                )}

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    disabled={updatingRoom}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingRoom}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
                  >
                    {updatingRoom ? 'Saving...' : 'Save Room Status'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: EDIT BOOKING DATES */}
            {modalTab === 'edit_dates' && selectedRoom.activeBooking && (
              <form onSubmit={handleUpdateBookingDates} className="space-y-4">
                <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs rounded-xl font-medium">
                  Modifying reservation dates for <strong>{selectedRoom.activeBooking.guest.firstName} {selectedRoom.activeBooking.guest.lastName}</strong>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Check-In Date *</label>
                    <input
                      type="date"
                      required
                      value={editCheckIn}
                      onChange={(e) => {
                        const newIn = e.target.value
                        const nextDay = new Date(new Date(newIn).getTime() + 86400000).toISOString().split('T')[0]
                        const updatedOut = editCheckOut <= newIn ? nextDay : editCheckOut
                        setEditCheckIn(newIn)
                        setEditCheckOut(updatedOut)
                      }}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Check-Out Date *</label>
                    <input
                      type="date"
                      required
                      min={editCheckIn}
                      value={editCheckOut}
                      onChange={(e) => setEditCheckOut(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    disabled={updatingRoom}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingRoom}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
                  >
                    {updatingRoom ? 'Updating Dates...' : 'Update Booking Dates'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 3: WALK-IN EXPRESS BOOKING */}
            {modalTab === 'booking' && (
              <form onSubmit={handleBookRoom} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Guest first name"
                      value={bookingForm.guestFirstName}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestFirstName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Guest last name"
                      value={bookingForm.guestLastName}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestLastName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Guest Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="guest@example.com"
                      value={bookingForm.guestEmail}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestEmail: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+92 300 1234567"
                      value={bookingForm.guestPhone}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestPhone: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                </div>

                {/* DATES WITH STRICT CHECK-OUT VALIDATION */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Check-In Date *</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.checkIn}
                      onChange={(e) => {
                        const newCheckIn = e.target.value
                        const nextDay = new Date(new Date(newCheckIn).getTime() + 86400000).toISOString().split('T')[0]
                        const updatedCheckOut = bookingForm.checkOut <= newCheckIn ? nextDay : bookingForm.checkOut
                        setBookingForm({ ...bookingForm, checkIn: newCheckIn, checkOut: updatedCheckOut })
                      }}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Check-Out Date *</label>
                    <input
                      type="date"
                      required
                      min={bookingForm.checkIn}
                      value={bookingForm.checkOut}
                      onChange={(e) => setBookingForm({ ...bookingForm, checkOut: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">Payment Method</label>
                  <select
                    value={bookingForm.paymentMethod}
                    onChange={(e) => setBookingForm({ ...bookingForm, paymentMethod: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-emerald-500 cursor-pointer font-medium"
                  >
                    <option value="cash">💵 Cash Received at Front Desk</option>
                    <option value="card">💳 Credit / Debit Card Terminal</option>
                    <option value="transfer">🏦 Online Bank Transfer</option>
                  </select>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    disabled={updatingRoom}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingRoom}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {updatingRoom ? 'Booking Room...' : 'Confirm Walk-In Booking →'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MANDATORY GUEST REMOVAL MODAL */}
      {selectedGuestForRemoval && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-rose-300 shadow-2xl space-y-5 animate-slide-up">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-800 bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-300">
                  Mandatory Audit Requirement
                </span>
                <h3 className="font-extrabold text-xl text-slate-900 mt-1">Remove Guest Record</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {selectedGuestForRemoval.name} ({selectedGuestForRemoval.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuestForRemoval(null)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            {removalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-bold">
                ⚠️ {removalError}
              </div>
            )}

            <form onSubmit={handleRemoveGuest} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-rose-900 uppercase tracking-wider mb-1.5">
                  Reason & Explanation for Removal *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Mandatory description: Please explain why this guest is being removed (e.g. early checkout request, damaged room property, non-payment)..."
                  value={removalReason}
                  onChange={(e) => setRemovalReason(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-rose-500 font-medium placeholder:text-slate-400"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  ⚠️ This explanation will be logged and dispatched to your Hotel Manager & Admin.
                </p>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedGuestForRemoval(null)}
                  disabled={removingGuest}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={removingGuest || removalReason.trim().length < 5}
                  className="flex-1 py-3 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-xl text-xs uppercase shadow-md disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {removingGuest ? 'Removing Guest...' : 'Confirm Guest Removal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
