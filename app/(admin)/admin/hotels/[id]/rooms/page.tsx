"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

interface RoomType {
  id: number
  name: string
  basePrice: number
  capacity: number
  rooms: {
    id: number
    roomNumber: string
    floor: number
    status: string
    bookings: {
      id: number
      status: string
      guest: { firstName: string; lastName: string }
      checkIn: string
      checkOut: string
    }[]
  }[]
}

export default function HotelRoomsPage() {
  const params = useParams()
  const router = useRouter()
  const hotelId = params?.id as string
  const now = new Date()

  const [hotelName, setHotelName] = useState('')
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ totalRooms: 0, availableRooms: 0, occupiedRooms: 0, totalBookings: 0 })

  // Repositioning State
  const [repositioningRoom, setRepositioningRoom] = useState<{ id: number; roomNumber: string; floor: number } | null>(null)
  const [newFloorTarget, setNewFloorTarget] = useState('1')
  const [submittingReposition, setSubmittingReposition] = useState(false)

  useEffect(() => {
    if (hotelId) {
      fetchHotelRooms()
    }
  }, [hotelId])

  async function fetchHotelRooms() {
    try {
      const res = await fetch(`/api/admin/hotels/${hotelId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        const hotel = data.data
        setHotelName(hotel.name)
        setRoomTypes(hotel.roomTypes || [])
        setStats(hotel.stats || { totalRooms: 0, availableRooms: 0, occupiedRooms: 0, totalBookings: 0 })
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  async function handleRepositionRoom(e: React.FormEvent) {
    e.preventDefault()
    if (!repositioningRoom) return
    setSubmittingReposition(true)

    try {
      const res = await fetch('/api/manager/rooms/reposition', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          roomId: repositioningRoom.id,
          newFloor: Number(newFloorTarget),
        }),
      })
      const data = await res.json()
      if (data.success) {
        alert(data.message)
        setRepositioningRoom(null)
        await fetchHotelRooms()
      } else {
        alert(data.error || 'Failed to reposition room')
      }
    } catch {
      alert('Error repositioning room')
    } finally {
      setSubmittingReposition(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20">Loading...</div>
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/hotels" className="text-emerald-600 hover:underline text-xs font-bold">
          ← Back to Hotels
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Rooms Management – {hotelName}</h1>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-bold uppercase">Total Physical Units</p>
          <p className="text-2xl font-bold text-gray-900">{stats.totalRooms}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-bold uppercase">Available Rooms</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.availableRooms}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-bold uppercase">Occupied Units</p>
          <p className="text-2xl font-bold text-red-600">{stats.occupiedRooms}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs text-gray-500 font-bold uppercase">Active Bookings</p>
          <p className="text-2xl font-bold text-blue-600">{stats.totalBookings}</p>
        </div>
      </div>

      {/* REPOSITION MODAL */}
      {repositioningRoom && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleRepositionRoom}
            className="bg-white max-w-sm w-full rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 text-slate-900"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Admin Room Repositioning
                </span>
                <h3 className="font-bold text-base mt-1">Move Room #{repositioningRoom.roomNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setRepositioningRoom(null)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Select Target Floor Position *
              </label>
              <select
                value={newFloorTarget}
                onChange={(e) => setNewFloorTarget(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((f) => (
                  <option key={f} value={f}>
                    Floor {f} {f === 1 ? '(Ground Level)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRepositioningRoom(null)}
                className="w-1/2 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReposition}
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs uppercase shadow-md cursor-pointer"
              >
                {submittingReposition ? 'Moving...' : 'Confirm Move'}
              </button>
            </div>
          </form>
        </div>
      )}

      {roomTypes.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500">No rooms added for this hotel yet.</p>
        </div>
      ) : (
        roomTypes.map((rt) => (
          <div key={rt.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-6 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-gray-900">{rt.name}</h3>
                <p className="text-xs text-gray-600 font-medium">
                  {rt.rooms.length} units · PKR {rt.basePrice.toLocaleString()}/night · Capacity: {rt.capacity} guests
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {rt.rooms.filter(r => r.status === 'available').length} Available
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-600 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="px-6 py-3 text-left">Room #</th>
                    <th className="px-6 py-3 text-left">Floor Level</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Current Guest</th>
                    <th className="px-6 py-3 text-left">Check-in / Check-out</th>
                    <th className="px-6 py-3 text-right">Reposition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {rt.rooms.map((room) => {
                    const activeBooking = room.bookings.find(
                      (b) => b.status !== 'cancelled' && new Date(b.checkOut) >= now
                    )
                    return (
                      <tr key={room.id} className="hover:bg-gray-50">
                        <td className="px-6 py-3 font-bold text-gray-900">#{room.roomNumber}</td>
                        <td className="px-6 py-3 text-gray-700 font-semibold">Floor {room.floor}</td>
                        <td className="px-6 py-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              room.status === 'available'
                                ? 'bg-emerald-100 text-emerald-800'
                                : room.status === 'occupied'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {room.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-gray-600">
                          {activeBooking
                            ? `${activeBooking.guest.firstName} ${activeBooking.guest.lastName}`
                            : '-'}
                        </td>
                        <td className="px-6 py-3 text-gray-600">
                          {activeBooking
                            ? `${new Date(activeBooking.checkIn).toLocaleDateString()} → ${new Date(activeBooking.checkOut).toLocaleDateString()}`
                            : '-'}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setRepositioningRoom({ id: room.id, roomNumber: room.roomNumber, floor: room.floor })
                              setNewFloorTarget(String(room.floor))
                            }}
                            className="px-3 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 font-bold rounded-lg text-[11px] transition-colors"
                          >
                            🔄 Move Floor
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
