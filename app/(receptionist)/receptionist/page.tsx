"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatPrice } from '@/lib/utils/currency'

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

interface StaffMessageItem {
  id: number
  category: string
  subject: string
  message: string
  status: string
  senderRole?: string
  senderName?: string
  reply?: string
  repliedAt?: string
  createdAt: string
}

export default function ReceptionistDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [hotelStats, setHotelStats] = useState<HotelStats | null>(null)
  const [rooms, setRooms] = useState<RoomItem[]>([])
  const [activeBookings, setActiveBookings] = useState<BookingItem[]>([])
  const [selectedFloor, setSelectedFloor] = useState<number | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Selected Room for Edit / Booking Modal
  const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(null)
  const [modalTab, setModalTab] = useState<'status' | 'booking' | 'edit_dates' | 'add_services'>('status')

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
    applyDiscount: false,
    requestedDiscount: '15',
    discountReason: '',
  })

  // Edit Booking Dates Form State
  const [editCheckIn, setEditCheckIn] = useState('')
  const [editCheckOut, setEditCheckOut] = useState('')

  // Add Service / Food Order Form State
  const [availableFoodItems, setAvailableFoodItems] = useState<any[]>([])
  const [standardServices, setStandardServices] = useState<any[]>([])
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [customServiceName, setCustomServiceName] = useState('')
  const [customServicePrice, setCustomServicePrice] = useState('')
  const [selectedFoodId, setSelectedFoodId] = useState('')
  const [foodQuantity, setFoodQuantity] = useState(1)
  const [foodInstructions, setFoodInstructions] = useState('')
  const [addingServiceLoading, setAddingServiceLoading] = useState(false)

  // Manager Queries & Messages State
  const [showManagerMessagesModal, setShowManagerMessagesModal] = useState(false)
  const [managerMessages, setManagerMessages] = useState<StaffMessageItem[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [newMsgCategory, setNewMsgCategory] = useState('general')
  const [newMsgSubject, setNewMsgSubject] = useState('')
  const [newMsgContent, setNewMsgContent] = useState('')
  const [sendingMsg, setSendingMsg] = useState(false)
  const [receptionistReplyInput, setReceptionistReplyInput] = useState<{ [id: number]: string }>({})
  const [replyingMsgId, setReplyingMsgId] = useState<number | null>(null)
  const [receptionistMsgTab, setReceptionistMsgTab] = useState<'inbox' | 'sent' | 'compose'>('inbox')

  // Mandatory Guest Removal Modal State
  const [selectedGuestForRemoval, setSelectedGuestForRemoval] = useState<{ id: number; name: string; email: string } | null>(null)
  const [removalReason, setRemovalReason] = useState('')
  const [removingGuest, setRemovingGuest] = useState(false)
  const [removalError, setRemovalError] = useState('')

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 4000)
  }

  useEffect(() => {
    loadData()
    fetchServicesAndFood()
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

  async function fetchServicesAndFood() {
    try {
      const res = await fetch('/api/receptionist/services', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setAvailableFoodItems(data.foodItems || [])
        setStandardServices(data.standardServices || [])
      }
    } catch (e) {
      console.error('Error loading services:', e)
    }
  }

  async function fetchManagerMessages() {
    setLoadingMessages(true)
    try {
      const res = await fetch('/api/receptionist/messages', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setManagerMessages(data.data || [])
      }
    } catch (e) {
      console.error('Error fetching manager messages:', e)
    } finally {
      setLoadingMessages(false)
    }
  }

  async function handleSendQueryToManager(e: React.FormEvent) {
    e.preventDefault()
    if (!newMsgSubject.trim() || !newMsgContent.trim()) return

    setSendingMsg(true)
    try {
      const res = await fetch('/api/receptionist/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          category: newMsgCategory,
          subject: newMsgSubject.trim(),
          message: newMsgContent.trim(),
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Message sent to Hotel Manager!')
        setNewMsgSubject('')
        setNewMsgContent('')
        setReceptionistMsgTab('sent')
        await fetchManagerMessages()
      } else {
        showToast('error', data.error || 'Failed to send query to manager')
      }
    } catch {
      showToast('error', 'Error sending query to manager')
    } finally {
      setSendingMsg(false)
    }
  }

  async function handleSendReplyToManager(messageId: number) {
    const text = receptionistReplyInput[messageId]
    if (!text || !text.trim()) return

    setReplyingMsgId(messageId)
    try {
      const res = await fetch('/api/receptionist/messages', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ messageId, reply: text.trim() }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', 'Reply dispatched to Hotel Manager!')
        setReceptionistReplyInput((prev) => ({ ...prev, [messageId]: '' }))
        await fetchManagerMessages()
      } else {
        showToast('error', data.error || 'Failed to send reply')
      }
    } catch {
      showToast('error', 'Error sending reply')
    } finally {
      setReplyingMsgId(null)
    }
  }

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
      applyDiscount: false,
      requestedDiscount: '15',
      discountReason: '',
    })

    if (room.activeBooking) {
      setEditCheckIn(new Date(room.activeBooking.checkIn).toISOString().split('T')[0])
      setEditCheckOut(new Date(room.activeBooking.checkOut).toISOString().split('T')[0])
    }

    setModalTab('status')
  }

  async function handleSaveRoomStatus(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom) return

    setUpdatingRoom(true)
    setRoomActionMsg('')
    setRoomActionError('')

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
          maintenanceNotes: targetStatus === 'maintenance' ? maintenanceNotesInput : null,
        }),
      })
      const data = await res.json()

      if (data.success) {
        setRoomActionMsg(`Room #${selectedRoom.roomNumber} updated to ${targetStatus.toUpperCase()}!`)
        showToast('success', `Room #${selectedRoom.roomNumber} status updated!`)
        await loadData()
        setTimeout(() => setSelectedRoom(null), 1200)
      } else {
        setRoomActionError(data.error || 'Failed to update room status')
      }
    } catch {
      setRoomActionError('Network error updating room status')
    } finally {
      setUpdatingRoom(false)
    }
  }

  async function handleBookRoom(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom) return

    setUpdatingRoom(true)
    setRoomActionMsg('')
    setRoomActionError('')

    try {
      const res = await fetch(`/api/manager/rooms/${selectedRoom.id}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(bookingForm),
      })
      const data = await res.json()

      if (data.success) {
        showToast('success', `Room #${selectedRoom.roomNumber} booked for ${bookingForm.guestFirstName}!`)
        await loadData()
        setTimeout(() => setSelectedRoom(null), 1200)
      } else {
        setRoomActionError(data.error || 'Failed to book room')
      }
    } catch {
      setRoomActionError('Network error creating booking')
    } finally {
      setUpdatingRoom(false)
    }
  }

  async function handleAddAddonService(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom?.activeBooking) return

    let name = customServiceName.trim()
    let price = Number(customServicePrice) || 0

    if (selectedServiceId) {
      const std = standardServices.find((s) => s.id === selectedServiceId)
      if (std) {
        name = std.name
        price = std.price
      }
    }

    if (!name || price <= 0) {
      showToast('error', 'Please select or enter a valid service name and price')
      return
    }

    setAddingServiceLoading(true)
    try {
      const res = await fetch('/api/receptionist/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          bookingId: selectedRoom.activeBooking.id,
          serviceName: name,
          servicePrice: price,
          type: 'service',
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Service added to guest bill!')
        setCustomServiceName('')
        setCustomServicePrice('')
        setSelectedServiceId('')
        await loadData()
      } else {
        showToast('error', data.error || 'Failed to add service')
      }
    } catch {
      showToast('error', 'Error adding service')
    } finally {
      setAddingServiceLoading(false)
    }
  }

  async function handleAddFoodOrderToRoom(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRoom?.activeBooking || !selectedFoodId) return

    const foodItem = availableFoodItems.find((f) => String(f.id) === String(selectedFoodId))
    if (!foodItem) {
      showToast('error', 'Please select a valid dining dish')
      return
    }

    setAddingServiceLoading(true)
    try {
      const res = await fetch('/api/receptionist/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          bookingId: selectedRoom.activeBooking.id,
          type: 'food_order',
          foodItems: [
            {
              id: foodItem.id,
              name: foodItem.name,
              price: foodItem.price,
              quantity: Number(foodQuantity) || 1,
            },
          ],
          instructions: foodInstructions || `Room service order placed by front desk receptionist.`,
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Food order placed for room!')
        setSelectedFoodId('')
        setFoodQuantity(1)
        setFoodInstructions('')
      } else {
        showToast('error', data.error || 'Failed to place food order')
      }
    } catch {
      showToast('error', 'Error placing food order')
    } finally {
      setAddingServiceLoading(false)
    }
  }

  async function frontDesk(body: Record<string, unknown>) {
    const res = await fetch('/api/front-desk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(body),
    })
    return res.json()
  }

  async function handleCheckInGuest() {
    if (!selectedRoom?.activeBooking) return
    setUpdatingRoom(true)
    try {
      const data = await frontDesk({ action: 'check_in', bookingId: selectedRoom.activeBooking.id })
      if (data.success) {
        showToast('success', `${selectedRoom.activeBooking.guest.firstName} checked in to Room #${selectedRoom.roomNumber}.`)
        await loadData()
        setSelectedRoom(null)
      } else {
        showToast('error', data.error || 'Failed to check in guest')
      }
    } catch {
      showToast('error', 'Error checking in guest')
    } finally {
      setUpdatingRoom(false)
    }
  }

  async function handleMarkCleaned() {
    if (!selectedRoom) return
    setUpdatingRoom(true)
    try {
      const data = await frontDesk({ action: 'room_cleaned', roomId: selectedRoom.id })
      if (data.success) {
        showToast('success', `Room #${selectedRoom.roomNumber} is clean and available.`)
        await loadData()
        setSelectedRoom(null)
      } else {
        showToast('error', data.error || 'Failed to update room')
      }
    } catch {
      showToast('error', 'Error updating room')
    } finally {
      setUpdatingRoom(false)
    }
  }

  async function handleCheckoutGuest() {
    if (!selectedRoom?.activeBooking) return
    const remarks = window.prompt(
      `Check out ${selectedRoom.activeBooking.guest.firstName} ${selectedRoom.activeBooking.guest.lastName} from Room #${selectedRoom.roomNumber}?\n\nCheck-out remarks (required):`,
      ''
    )
    if (remarks === null) return
    if (!remarks.trim()) {
      showToast('error', 'Check-out remarks are required.')
      return
    }

    setUpdatingRoom(true)
    try {
      const data = await frontDesk({ action: 'check_out', roomId: selectedRoom.id, remarks: remarks.trim() })

      if (data.success) {
        showToast('success', `Guest checked out! Room #${selectedRoom.roomNumber} is now being cleaned.`)
        await loadData()
        setSelectedRoom(null)
      } else {
        showToast('error', data.error || 'Failed to check out guest')
      }
    } catch {
      showToast('error', 'Error checking out guest')
    } finally {
      setUpdatingRoom(false)
    }
  }

  async function handleRemoveGuest(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedGuestForRemoval || !removalReason.trim()) return

    setRemovingGuest(true)
    setRemovalError('')

    try {
      const res = await fetch(`/api/guests/${selectedGuestForRemoval.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ reason: removalReason }),
      })
      const data = await res.json()

      if (data.success) {
        showToast('success', `Guest ${selectedGuestForRemoval.name} removed successfully`)
        setSelectedGuestForRemoval(null)
        setRemovalReason('')
        await loadData()
      } else {
        setRemovalError(data.error || 'Failed to remove guest')
      }
    } catch {
      setRemovalError('Error removing guest record')
    } finally {
      setRemovingGuest(false)
    }
  }

  const filteredRooms = rooms.filter((r) => {
    if (selectedFloor !== 'all' && r.floor !== selectedFloor) return false
    if (searchQuery && !r.roomNumber.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  const totalFloors = hotelStats?.totalFloors || 3
  const floorNumbers = Array.from({ length: totalFloors }, (_, i) => i + 1)

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900 pb-16">
      
      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 animate-bounce">
          <div className={`px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2.5 border ${
            toastMessage.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-500'
              : 'bg-rose-900 text-white border-rose-500'
          }`}>
            <span>{toastMessage.type === 'success' ? '✓' : '⚠️'}</span>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* TOP RECEPTIONIST HEADER BAR */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 border-b border-slate-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center font-black text-white text-lg shadow-md">
              🛎️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  Front Desk Active
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {hotelStats?.name || 'LuxeStay Hotel'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                Receptionist Management Console
              </h1>
            </div>
          </div>

          {/* TOP ACTION ICONS */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowManagerMessagesModal(true)
                fetchManagerMessages()
              }}
              title="Message Hotel Manager / View Queries"
              className="relative w-10 h-10 rounded-2xl bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 flex items-center justify-center transition-all shadow-xs cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              {managerMessages.filter((m) => m.status === 'pending').length > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-400 border-2 border-slate-900 rounded-full animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={loadData}
              title="Refresh Front Desk Data"
              className="w-10 h-10 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center justify-center transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        
        {/* KPI OVERVIEW CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800 block">🟢 Vacant Ready</span>
            <p className="text-3xl font-black text-emerald-800">{hotelStats?.availableRooms || 0}</p>
            <span className="text-[11px] text-slate-500 font-medium">Ready for immediate walk-in</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-800 block">🔴 Occupied</span>
            <p className="text-3xl font-black text-rose-800">{hotelStats?.occupiedRooms || 0}</p>
            <span className="text-[11px] text-slate-500 font-medium">Guests currently staying</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-800 block">🟡 Maintenance</span>
            <p className="text-3xl font-black text-amber-800">{hotelStats?.maintenanceRooms || 0}</p>
            <span className="text-[11px] text-slate-500 font-medium">Under repair or cleaning</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block">Total Hotel Units</span>
            <p className="text-3xl font-black text-slate-900">{hotelStats?.totalRooms || 0}</p>
            <span className="text-[11px] text-slate-500 font-medium">{hotelStats?.totalFloors || 3} Floors total</span>
          </div>
        </div>

        {/* 2D REAL-TIME ROOM OCCUPANCY GRID */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Live Hotel Rooms Grid & Occupancy
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any room to update status, book walk-ins, add dining orders/services, or print guest invoice.
              </p>
            </div>

            {/* Floor and Search Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedFloor('all')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    selectedFloor === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Floors
                </button>
                {floorNumbers.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSelectedFloor(f)}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      selectedFloor === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Floor {f}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                <span className="text-slate-400 text-xs">🔍</span>
                <input
                  type="text"
                  placeholder="Room #..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-24 text-xs font-bold text-slate-900 outline-none bg-transparent"
                />
              </div>
            </div>
          </div>

          {/* ROOM CARDS */}
          {filteredRooms.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs bg-slate-50 rounded-2xl">
              No rooms found matching your filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRooms.map((room) => {
                const isVacant = room.status === 'available'
                const isCleaning = room.status === 'cleaning'
                const isOccupied = !isCleaning && (room.status === 'occupied' || !!room.activeBooking)
                const isMaintenance = room.status === 'maintenance'

                return (
                  <div
                    key={room.id}
                    onClick={() => openRoomModal(room)}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 hover:shadow-md ${
                      isVacant
                        ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-400'
                        : isCleaning
                        ? 'bg-sky-50/40 border-sky-200 hover:border-sky-400'
                        : isOccupied
                        ? 'bg-rose-50/40 border-rose-200 hover:border-rose-400'
                        : 'bg-amber-50/40 border-amber-300 hover:border-amber-400'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-base text-slate-900">
                          Room #{room.roomNumber}
                        </span>
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            isVacant
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : isCleaning
                              ? 'bg-sky-100 text-sky-900 border border-sky-300'
                              : isOccupied
                              ? 'bg-rose-100 text-rose-900 border border-rose-300'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          ● {isVacant ? 'VACANT' : isCleaning ? 'CLEANING' : isOccupied ? 'OCCUPIED' : 'MAINTENANCE'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600">
                        <p className="font-bold text-slate-800">{room.roomTypeName}</p>
                        <p className="text-[11px] text-slate-500">Floor {room.floor} • {formatPrice(room.basePrice)}/night</p>
                      </div>

                      {/* OCCUPANT INFO PREVIEW */}
                      {isOccupied && room.activeBooking && (
                        <div className="p-3 bg-white rounded-xl border border-rose-200/80 space-y-1 text-xs">
                          <p className="font-extrabold text-slate-900">
                            👤 {room.activeBooking.guest.firstName} {room.activeBooking.guest.lastName}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            📅 {new Date(room.activeBooking.checkIn).toLocaleDateString()} ➔ {new Date(room.activeBooking.checkOut).toLocaleDateString()}
                          </p>
                        </div>
                      )}

                      {/* MAINTENANCE NOTES */}
                      {isMaintenance && room.maintenanceNotes && (
                        <div className="p-2.5 bg-amber-100/70 border border-amber-300 rounded-xl text-[11px] text-amber-950 font-medium italic">
                          🔧 "{room.maintenanceNotes}"
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-black/5 flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-700">
                        {isVacant ? '+ Book Walk-In Guest' : isCleaning ? '🧹 Mark Cleaned' : isOccupied ? '⚙️ Control & Invoice' : '⚙️ Manage Room'}
                      </span>
                      <span className="text-slate-400">➔</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* FRONT DESK RESERVATIONS TABLE WITH PRINT INVOICE BUTTONS */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                Front Desk Bookings & Official Invoices
              </h3>
              <p className="text-xs text-slate-500">Inspect guest stays and generate official PDF tax invoices.</p>
            </div>
            <span className="text-xs text-slate-500 font-bold">{activeBookings.length} Total Bookings</span>
          </div>

          {activeBookings.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs bg-slate-50 rounded-2xl">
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
                    <th className="p-3">Total Amount</th>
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
                      <td className="p-3 font-mono font-extrabold text-emerald-800">
                        {b.room?.roomNumber || 'Room Unit'}
                      </td>
                      <td className="p-3 font-mono text-[11px]">
                        {new Date(b.checkIn).toLocaleDateString()} ➔ {new Date(b.checkOut).toLocaleDateString()}
                      </td>
                      <td className="p-3 font-black text-slate-900">{formatPrice(b.totalAmount)}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-900 border border-emerald-300">
                          {b.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2">
                        <a
                          href={`/booking/invoice/${b.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold shadow-xs transition-all"
                        >
                          <span>📄 Print Invoice</span>
                        </a>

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
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-[11px] font-bold transition-all cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* MASTER ROOM EDIT / CONTROL MODAL */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-xl w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-900 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Front Desk Room Control
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      selectedRoom.status === 'available'
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : selectedRoom.status === 'cleaning'
                        ? 'bg-sky-100 text-sky-900 border border-sky-300'
                        : selectedRoom.status === 'maintenance'
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-rose-100 text-rose-900 border border-rose-300'
                    }`}
                  >
                    {selectedRoom.status.toUpperCase()}
                  </span>
                </div>

                <h3 className="font-extrabold text-2xl text-slate-900 mt-1">
                  Room #{selectedRoom.roomNumber}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {selectedRoom.roomTypeName} • Floor {selectedRoom.floor} • {formatPrice(selectedRoom.basePrice)}/night
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Modal Action Tabs */}
            <div className="flex flex-wrap bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => setModalTab('status')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  modalTab === 'status' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ⚙️ Status
              </button>

              {selectedRoom.status === 'available' ? (
                <button
                  type="button"
                  onClick={() => setModalTab('booking')}
                  className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                    modalTab === 'booking' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  + Walk-In Booking
                </button>
              ) : selectedRoom.activeBooking ? (
                <>
                  <button
                    type="button"
                    onClick={() => setModalTab('add_services')}
                    className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                      modalTab === 'add_services' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    🍽️ Add Food & Services
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalTab('edit_dates')}
                    className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                      modalTab === 'edit_dates' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    📅 Edit Dates
                  </button>
                </>
              ) : null}
            </div>

            {/* TAB 1: STATUS & MAINTENANCE CONTROL */}
            {modalTab === 'status' && (
              <form onSubmit={handleSaveRoomStatus} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                    Select Target Room Status *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetStatus('available')}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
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
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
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
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        targetStatus === 'maintenance'
                          ? 'bg-amber-50 border-amber-500 text-amber-900 font-extrabold ring-2 ring-amber-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="block text-base">🟡</span>
                      <span className="text-xs">MAINTENANCE</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetStatus('cleaning')}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        targetStatus === 'cleaning'
                          ? 'bg-sky-50 border-sky-500 text-sky-900 font-extrabold ring-2 ring-sky-500/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                      }`}
                    >
                      <span className="block text-base">🧹</span>
                      <span className="text-xs">CLEANING</span>
                    </button>
                  </div>

                  {selectedRoom.status === 'cleaning' && (
                    <button
                      type="button"
                      onClick={handleMarkCleaned}
                      disabled={updatingRoom}
                      className="mt-3 w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      🧹 Cleaning done: make room available
                    </button>
                  )}
                </div>

                {targetStatus === 'maintenance' && (
                  <div>
                    <label className="block text-xs font-extrabold text-amber-900 uppercase tracking-wider mb-1.5">
                      Reason for Maintenance *
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Notes for manager (e.g. AC servicing, plumbing fix)..."
                      value={maintenanceNotesInput}
                      onChange={(e) => setMaintenanceNotesInput(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-300 text-slate-900 rounded-xl text-xs outline-none focus:border-amber-500 font-medium"
                    />
                  </div>
                )}

                {/* CURRENT OCCUPANT ACTIONS & INVOICE */}
                {selectedRoom.activeBooking && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-rose-200 pb-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-900">
                        Current Room Occupant
                      </span>
                      <span className="text-xs font-black text-rose-900">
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

                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedRoom.activeBooking.status !== 'checked_in' &&
                        new Date(selectedRoom.activeBooking.checkIn).toISOString().slice(0, 10) <=
                          new Date().toLocaleDateString('en-CA') && (
                          <button
                            type="button"
                            onClick={handleCheckInGuest}
                            disabled={updatingRoom}
                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-xs cursor-pointer disabled:opacity-60"
                          >
                            🛎️ Check In Guest (arrived)
                          </button>
                        )}
                      <a
                        href={`/booking/invoice/${selectedRoom.activeBooking.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl text-xs uppercase shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <span>📄 Print PDF Invoice</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCheckoutGuest}
                        disabled={updatingRoom}
                        className="flex-1 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-xl text-xs uppercase shadow-xs cursor-pointer"
                      >
                        🚪 Check Out
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingRoom}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
                  >
                    {updatingRoom ? 'Saving...' : 'Save Room Status'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: ADD FOOD & GUEST SERVICES */}
            {modalTab === 'add_services' && selectedRoom.activeBooking && (
              <div className="space-y-5 text-xs">
                {/* 1. Add In-Room Dining Dish */}
                <form onSubmit={handleAddFoodOrderToRoom} className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                  <h4 className="font-extrabold text-amber-950 text-sm flex items-center gap-1.5">
                    <span>🍽️ Order In-Room Dining Dish</span>
                  </h4>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">Select Menu Item *</label>
                    <select
                      value={selectedFoodId}
                      onChange={(e) => setSelectedFoodId(e.target.value)}
                      className="w-full p-2.5 bg-white border border-amber-300 rounded-xl text-xs font-bold text-slate-900 outline-none"
                    >
                      <option value="">-- Choose from Dining Menu --</option>
                      {availableFoodItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({formatPrice(item.price)}) [{item.category}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={foodQuantity}
                        onChange={(e) => setFoodQuantity(Number(e.target.value) || 1)}
                        className="w-full p-2 bg-white border border-amber-300 rounded-xl text-xs font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">Special Notes</label>
                      <input
                        type="text"
                        placeholder="e.g. Extra spicy, no onions"
                        value={foodInstructions}
                        onChange={(e) => setFoodInstructions(e.target.value)}
                        className="w-full p-2 bg-white border border-amber-300 rounded-xl text-xs outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={addingServiceLoading || !selectedFoodId}
                    className="w-full py-2 bg-amber-800 hover:bg-amber-900 text-white font-extrabold rounded-xl text-xs uppercase shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {addingServiceLoading ? 'Placing Order...' : '+ Place Dining Order'}
                  </button>
                </form>

                {/* 2. Add Stay Service (Laundry, Transfer, Extra Bed) */}
                <form onSubmit={handleAddAddonService} className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                  <h4 className="font-extrabold text-emerald-950 text-sm flex items-center gap-1.5">
                    <span>🛎️ Add Guest Service to Stay Bill</span>
                  </h4>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-emerald-900 mb-1">Select Standard Service</label>
                    <select
                      value={selectedServiceId}
                      onChange={(e) => {
                        setSelectedServiceId(e.target.value)
                        const std = standardServices.find((s) => s.id === e.target.value)
                        if (std) {
                          setCustomServiceName(std.name)
                          setCustomServicePrice(String(std.price))
                        }
                      }}
                      className="w-full p-2.5 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-slate-900 outline-none"
                    >
                      <option value="">-- Or Enter Custom Service Below --</option>
                      {standardServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({formatPrice(s.price)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-emerald-900 mb-1">Service Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Airport Transfer"
                        value={customServiceName}
                        onChange={(e) => setCustomServiceName(e.target.value)}
                        className="w-full p-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-emerald-900 mb-1">Price (PKR) *</label>
                      <input
                        type="number"
                        placeholder="3500"
                        value={customServicePrice}
                        onChange={(e) => setCustomServicePrice(e.target.value)}
                        className="w-full p-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={addingServiceLoading || !customServiceName.trim()}
                    className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs uppercase shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {addingServiceLoading ? 'Adding Service...' : '+ Add Service to Bill'}
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: WALK-IN EXPRESS BOOKING */}
            {modalTab === 'booking' && (
              <form onSubmit={handleBookRoom} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Guest first name"
                      value={bookingForm.guestFirstName}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestFirstName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Guest last name"
                      value={bookingForm.guestLastName}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestLastName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1">Guest Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="guest@example.com"
                      value={bookingForm.guestEmail}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestEmail: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+92 300 1234567"
                      value={bookingForm.guestPhone}
                      onChange={(e) => setBookingForm({ ...bookingForm, guestPhone: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1">Check-In Date *</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.checkIn}
                      onChange={(e) => setBookingForm({ ...bookingForm, checkIn: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1">Check-Out Date *</label>
                    <input
                      type="date"
                      required
                      min={bookingForm.checkIn}
                      value={bookingForm.checkOut}
                      onChange={(e) => setBookingForm({ ...bookingForm, checkOut: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updatingRoom}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
                  >
                    {updatingRoom ? 'Booking Room...' : 'Confirm Walk-In Booking'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* DIRECT LINE / MESSAGES TO HOTEL MANAGER MODAL */}
      {showManagerMessagesModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-xl w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-900 border border-indigo-200 flex items-center justify-center font-bold text-xl">
                  💬
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200">
                    Manager Communication
                  </span>
                  <h3 className="font-extrabold text-lg text-slate-900 mt-0.5">Front Desk Messages</h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowManagerMessagesModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Navigation Tabs Bar */}
            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => setReceptionistMsgTab('inbox')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  receptionistMsgTab === 'inbox' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📥 Inbox ({managerMessages.filter((m) => m.senderRole === 'hotel_manager').length})
              </button>
              <button
                type="button"
                onClick={() => setReceptionistMsgTab('sent')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  receptionistMsgTab === 'sent' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📤 Sent ({managerMessages.filter((m) => m.senderRole !== 'hotel_manager').length})
              </button>
              <button
                type="button"
                onClick={() => setReceptionistMsgTab('compose')}
                className={`py-2 px-3 rounded-xl transition-all ${
                  receptionistMsgTab === 'compose' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-200 text-indigo-900 hover:bg-indigo-50'
                }`}
              >
                ➕ New Message
              </button>
            </div>

            {/* TAB 1 & 2: INBOX OR SENT CHAT MESSAGES */}
            {receptionistMsgTab !== 'compose' && (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {(() => {
                  const targetList =
                    receptionistMsgTab === 'inbox'
                      ? managerMessages.filter((m) => m.senderRole === 'hotel_manager')
                      : managerMessages.filter((m) => m.senderRole !== 'hotel_manager')

                  if (loadingMessages) {
                    return <p className="text-xs text-slate-400 p-4 text-center">Loading conversation history...</p>
                  }

                  if (targetList.length === 0) {
                    return (
                      <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs italic">
                        {receptionistMsgTab === 'inbox' ? 'No incoming manager messages in inbox.' : 'No sent messages recorded.'}
                      </div>
                    )
                  }

                  return targetList.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs hover:border-indigo-300 transition-all text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center">
                            {msg.senderName ? msg.senderName[0]?.toUpperCase() : 'M'}
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-900 text-xs block">{msg.senderName || 'Hotel Manager'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                            msg.status === 'resolved' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {msg.status}
                        </span>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
                        <h4 className="font-extrabold text-slate-900 text-xs">{msg.subject}</h4>
                        <p className="text-slate-700 font-medium">{msg.message}</p>
                      </div>

                      {msg.reply && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] space-y-0.5">
                          <span className="font-bold text-emerald-900 text-[10px] block">Manager Reply:</span>
                          <p className="text-emerald-950 font-bold italic">"{msg.reply}"</p>
                        </div>
                      )}

                      {/* Quick Reply Box */}
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Type reply to Manager..."
                            value={receptionistReplyInput[msg.id] || ''}
                            onChange={(e) => setReceptionistReplyInput({ ...receptionistReplyInput, [msg.id]: e.target.value })}
                            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:border-indigo-500 font-medium"
                          />
                          <button
                            type="button"
                            disabled={replyingMsgId === msg.id || !receptionistReplyInput[msg.id]?.trim()}
                            onClick={() => handleSendReplyToManager(msg.id)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer disabled:opacity-40"
                          >
                            {replyingMsgId === msg.id ? 'Sending...' : 'Reply'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                })()}
              </div>
            )}

            {/* TAB 3: COMPOSE NEW MESSAGE FORM */}
            {receptionistMsgTab === 'compose' && (
              <form onSubmit={handleSendQueryToManager} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 text-xs">
                <h4 className="font-extrabold text-slate-900 text-sm">Compose Message to Hotel Manager</h4>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Subject Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Urgent plumbing issue in Room 102 / VIP Request"
                    value={newMsgSubject}
                    onChange={(e) => setNewMsgSubject(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Message Content *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Type your question or query directly for the hotel manager..."
                    value={newMsgContent}
                    onChange={(e) => setNewMsgContent(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs outline-none font-medium"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReceptionistMsgTab('inbox')}
                    className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {sendingMsg ? 'Sending...' : 'Send Message ➔'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MANDATORY GUEST REMOVAL MODAL */}
      {selectedGuestForRemoval && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-rose-300 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-900 bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Mandatory Audit Requirement
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 mt-1">Remove Guest Record</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuestForRemoval(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {removalError && (
              <div className="p-3 bg-rose-100 border border-rose-300 text-rose-900 text-xs rounded-xl font-bold">
                {removalError}
              </div>
            )}

            <form onSubmit={handleRemoveGuest} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-rose-900 uppercase mb-1">Reason for Removal *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Explain why this guest is being removed..."
                  value={removalReason}
                  onChange={(e) => setRemovalReason(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedGuestForRemoval(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={removingGuest || removalReason.trim().length < 5}
                  className="flex-1 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                >
                  {removingGuest ? 'Removing...' : 'Confirm Removal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
