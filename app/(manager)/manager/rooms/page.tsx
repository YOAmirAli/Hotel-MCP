"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ImageUpload from '@/components/ui/ImageUpload'

interface RoomType {
  id: number
  name: string
  basePrice: number
  capacity: number
  imageUrl?: string
  amenities?: string[]
  rooms: { id: number; roomNumber: string; floor: number; status: string; maintenanceNotes?: string }[]
}

export default function ManagerRoomsPage() {
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(true)
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [savingCategory, setSavingCategory] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Add Room Unit to Category State
  const [selectedCategoryForRoom, setSelectedCategoryForRoom] = useState<number | null>(null)
  const [newRoomNumber, setNewRoomNumber] = useState('')
  const [newRoomFloor, setNewRoomFloor] = useState('1')
  const [addingUnit, setAddingUnit] = useState(false)

  // Floor Repositioning State
  const [repositioningRoom, setRepositioningRoom] = useState<{ id: number; roomNumber: string; floor: number } | null>(null)
  const [newFloorTarget, setNewFloorTarget] = useState('1')
  const [submittingReposition, setSubmittingReposition] = useState(false)

  // Status Change State
  const [updatingRoomId, setUpdatingRoomId] = useState<number | null>(null)

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    basePrice: '',
    capacity: '2',
    roomNumber: '',
    floor: '1',
    imageUrl: '',
  })

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function loadRoomTypes() {
    setLoading(true)
    try {
      const res = await fetch('/api/manager/room-types', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setRoomTypes(data.data)
      }
    } catch {
      showToast('error', 'Failed to load room inventory')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRoomTypes()
  }, [])

  async function handleAddRoomType(e: React.FormEvent) {
    e.preventDefault()
    setSavingCategory(true)
    try {
      const rtRes = await fetch('/api/manager/room-types', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          name: categoryForm.name,
          basePrice: Number(categoryForm.basePrice),
          capacity: Number(categoryForm.capacity),
          imageUrl: categoryForm.imageUrl,
        }),
      })
      const rtData = await rtRes.json()
      if (!rtRes.ok) throw new Error(rtData.error)

      if (categoryForm.roomNumber) {
        await fetch('/api/manager/rooms', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            roomTypeId: rtData.data.id,
            roomNumber: categoryForm.roomNumber,
            floor: Number(categoryForm.floor),
          }),
        })
      }

      showToast('success', `Room category "${categoryForm.name}" created successfully!`)
      setCategoryForm({ name: '', basePrice: '', capacity: '2', roomNumber: '', floor: '1', imageUrl: '' })
      setShowCategoryForm(false)
      await loadRoomTypes()
    } catch (err: any) {
      showToast('error', err.message || 'Failed to add room category')
    } finally {
      setSavingCategory(false)
    }
  }

  async function handleAddRoomUnit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedCategoryForRoom || !newRoomNumber.trim()) return

    setAddingUnit(true)
    try {
      const res = await fetch('/api/manager/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          roomTypeId: selectedCategoryForRoom,
          roomNumber: newRoomNumber.trim(),
          floor: Number(newRoomFloor),
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `Room #${newRoomNumber} added successfully!`)
        setSelectedCategoryForRoom(null)
        setNewRoomNumber('')
        setNewRoomFloor('1')
        await loadRoomTypes()
      } else {
        showToast('error', data.error || 'Failed to add room unit')
      }
    } catch {
      showToast('error', 'Error creating room unit')
    } finally {
      setAddingUnit(false)
    }
  }

  async function handleQuickStatusChange(roomId: number, status: string) {
    setUpdatingRoomId(roomId)
    try {
      const res = await fetch('/api/manager/rooms', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ roomId, status }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || `Room status updated to ${status}!`)
        await loadRoomTypes()
      } else {
        showToast('error', data.error || 'Failed to update status')
      }
    } catch {
      showToast('error', 'Error updating room status')
    } finally {
      setUpdatingRoomId(null)
    }
  }

  async function handleDeleteRoom(roomId: number, roomNumber: string) {
    if (!confirm(`Are you sure you want to remove Room #${roomNumber} from inventory?`)) return

    try {
      const res = await fetch(`/api/manager/rooms?id=${roomId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || `Room #${roomNumber} removed!`)
        await loadRoomTypes()
      } else {
        showToast('error', data.error || 'Failed to remove room')
      }
    } catch {
      showToast('error', 'Error removing room')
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
        showToast('success', data.message || 'Room repositioned successfully!')
        setRepositioningRoom(null)
        await loadRoomTypes()
      } else {
        showToast('error', data.error || 'Failed to reposition room')
      }
    } catch {
      showToast('error', 'Error repositioning room')
    } finally {
      setSubmittingReposition(false)
    }
  }

  const filteredRoomTypes = roomTypes.map((rt) => ({
    ...rt,
    rooms: rt.rooms.filter((r) =>
      searchQuery ? r.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) : true
    ),
  })).filter((rt) =>
    searchQuery ? rt.name.toLowerCase().includes(searchQuery.toLowerCase()) || rt.rooms.length > 0 : true
  )

  const totalUnits = roomTypes.reduce((sum, rt) => sum + rt.rooms.length, 0)
  const vacantUnits = roomTypes.reduce((sum, rt) => sum + rt.rooms.filter(r => r.status === 'available').length, 0)
  const occupiedUnits = roomTypes.reduce((sum, rt) => sum + rt.rooms.filter(r => r.status === 'occupied').length, 0)

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* TOAST NOTIFICATION */}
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

      {/* HEADER BAR */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Room Inventory & Unit Allocation
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            Manage Room Categories & Units
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Configure suite categories, nightly tariffs, real-time room statuses, and floor allocations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCategoryForm(true)}
            className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>+ Add Suite Category</span>
          </button>
        </div>
      </div>

      {/* SUMMARY STATS & SEARCH BAR */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Suite Tiers</span>
          <p className="text-2xl font-black text-slate-900">{roomTypes.length} Categories</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Room Units</span>
          <p className="text-2xl font-black text-slate-900">{totalUnits} Units</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Vacant & Ready</span>
          <p className="text-2xl font-black text-emerald-800">{vacantUnits} Units</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider">Occupied Units</span>
          <p className="text-2xl font-black text-rose-800">{occupiedUnits} Units</p>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
        <span className="text-slate-400 text-base pl-2">🔍</span>
        <input
          type="text"
          placeholder="Search by Room Number (e.g. RM-101) or Category Name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-xs font-bold text-slate-900 outline-none bg-transparent"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="text-xs text-slate-400 hover:text-slate-700 font-bold px-2"
          >
            ✕
          </button>
        )}
      </div>

      {/* CREATE CATEGORY MODAL */}
      {showCategoryForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleAddRoomType}
            className="bg-white max-w-lg w-full rounded-3xl p-6 md:p-8 shadow-2xl border border-slate-200 space-y-4 text-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                  New Suite Category
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 mt-1">Create Room Category</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoryForm(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Royal Margalla Suite"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Nightly Rate (PKR) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="25000"
                    value={categoryForm.basePrice}
                    onChange={(e) => setCategoryForm({ ...categoryForm, basePrice: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Guest Capacity *
                  </label>
                  <input
                    type="number"
                    required
                    value={categoryForm.capacity}
                    onChange={(e) => setCategoryForm({ ...categoryForm, capacity: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-slate-50 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                    min="1"
                  />
                </div>
              </div>

              <div>
                <ImageUpload
                  label="Room Category Photo"
                  folder="rooms"
                  value={categoryForm.imageUrl}
                  onChange={(url) => setCategoryForm({ ...categoryForm, imageUrl: url })}
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <p className="font-bold text-slate-800 text-xs">Optional: Add Initial Room Unit</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Room Number (e.g. 101)"
                    value={categoryForm.roomNumber}
                    onChange={(e) => setCategoryForm({ ...categoryForm, roomNumber: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Floor (e.g. 1)"
                    value={categoryForm.floor}
                    onChange={(e) => setCategoryForm({ ...categoryForm, floor: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs outline-none"
                    min="1"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCategoryForm(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  {savingCategory ? 'Creating...' : 'Create Category'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ADD ROOM UNIT MODAL */}
      {selectedCategoryForRoom && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleAddRoomUnit}
            className="bg-white max-w-sm w-full rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 text-slate-900"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                  New Unit
                </span>
                <h3 className="font-extrabold text-base mt-1">Add Room Unit</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategoryForRoom(null)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Room Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RM-104"
                  value={newRoomNumber}
                  onChange={(e) => setNewRoomNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Floor Level *</label>
                <select
                  value={newRoomFloor}
                  onChange={(e) => setNewRoomFloor(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((f) => (
                    <option key={f} value={f}>
                      Floor {f} {f === 1 ? '(Ground Level)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setSelectedCategoryForRoom(null)}
                className="w-1/2 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingUnit}
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs uppercase shadow-md cursor-pointer"
              >
                {addingUnit ? 'Adding...' : '+ Add Unit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FLOOR REPOSITIONING MODAL */}
      {repositioningRoom && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleRepositionRoom}
            className="bg-white max-w-sm w-full rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 text-slate-900"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  Reposition Room Unit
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
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs uppercase shadow-md cursor-pointer"
              >
                {submittingReposition ? 'Moving...' : 'Confirm Move'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ROOM CATEGORIES & UNITS GRID */}
      {filteredRoomTypes.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 space-y-3">
          <p className="font-bold text-slate-700 text-base">No Matching Room Categories Found</p>
          <button
            type="button"
            onClick={() => { setSearchQuery(''); setShowCategoryForm(true) }}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider cursor-pointer"
          >
            + Add First Room Category
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredRoomTypes.map((rt) => (
            <div key={rt.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                    {rt.imageUrl ? (
                      <img src={rt.imageUrl} alt={rt.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-bold">
                        No Photo
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-lg text-slate-900">{rt.name}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
                        👥 {rt.capacity} Guests Max
                      </span>
                    </div>
                    <p className="text-emerald-800 font-extrabold text-sm mt-0.5">
                      PKR {rt.basePrice.toLocaleString()} <span className="text-slate-400 font-normal text-xs">/ night</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-start md:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryForRoom(rt.id)
                      setNewRoomNumber('')
                      setNewRoomFloor('1')
                    }}
                    className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold uppercase transition-all shadow-xs cursor-pointer"
                  >
                    + Add Room Unit
                  </button>
                </div>
              </div>

              {/* ROOM UNITS LIST FOR THIS CATEGORY */}
              <div className="space-y-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block">
                  Assigned Room Units ({rt.rooms.length} Units):
                </span>

                {rt.rooms.length === 0 ? (
                  <p className="text-slate-400 text-xs italic">No units assigned to this category yet. Click "+ Add Room Unit".</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {rt.rooms.map((r) => (
                      <div
                        key={r.id}
                        className={`p-4 rounded-2xl border transition-all text-xs flex flex-col justify-between space-y-3 ${
                          r.status === 'available'
                            ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                            : r.status === 'occupied'
                            ? 'bg-rose-50/50 border-rose-200 text-rose-950'
                            : 'bg-amber-50/50 border-amber-200 text-amber-950'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-extrabold text-sm text-slate-900 block">Room #{r.roomNumber}</span>
                            <span className="text-[10px] text-slate-500 font-bold">Floor Level {r.floor}</span>
                          </div>

                          {/* QUICK STATUS DROPDOWN */}
                          <select
                            value={r.status}
                            disabled={updatingRoomId === r.id}
                            onChange={(e) => handleQuickStatusChange(r.id, e.target.value)}
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase tracking-wider outline-none border cursor-pointer ${
                              r.status === 'available'
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : r.status === 'occupied'
                                ? 'bg-rose-100 text-rose-900 border-rose-300'
                                : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                          >
                            <option value="available">🟢 Available</option>
                            <option value="occupied">🔴 Occupied</option>
                            <option value="maintenance">🟡 Maintenance</option>
                            <option value="cleaning">🧹 Cleaning</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-black/5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setRepositioningRoom({ id: r.id, roomNumber: r.roomNumber, floor: r.floor })
                              setNewFloorTarget(String(r.floor))
                            }}
                            className="font-bold text-slate-700 hover:text-emerald-800 underline cursor-pointer"
                          >
                            🔄 Move Floor
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(r.id, r.roomNumber)}
                            className="font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                          >
                            🗑️ Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}