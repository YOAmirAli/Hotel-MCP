"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatPrice } from '@/lib/utils/currency'

interface BookingItem {
  id: number
  checkIn: string
  checkOut: string
  totalAmount: number
  status: string
  createdAt: string
  room?: {
    roomNumber: string
    roomType?: {
      name: string
    }
  }
}

interface RegistrationItem {
  id: number
  hotelName: string
  city: string
  status: string
  submittedAt: string
}

interface User {
  id: number
  email: string
  firstName: string
  lastName: string
  phone: string | null
  role: string
  isEmailVerified: boolean
  createdAt: string
  updatedAt?: string
  hotel: {
    id: number
    name: string
    city?: string
    address?: string
    phone?: string
    email?: string
    status?: string
  } | null
  guest?: {
    id: number
    bookings?: BookingItem[]
  } | null
  hotelRegistrations?: RegistrationItem[]
}

const roleBadgeColors: Record<string, { bg: string; text: string; label: string }> = {
  admin: { bg: 'bg-rose-100 border-rose-300', text: 'text-rose-900', label: '👑 Administrator' },
  hotel_manager: { bg: 'bg-blue-100 border-blue-300', text: 'text-blue-900', label: '🏨 Hotel Manager' },
  staff: { bg: 'bg-amber-100 border-amber-300', text: 'text-amber-900', label: '👔 Staff' },
  guest: { bg: 'bg-emerald-100 border-emerald-300', text: 'text-emerald-900', label: '👤 Guest' },
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [filterRole, setFilterRole] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [masterHistory, setMasterHistory] = useState<any>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  // Create User Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false)
  const [newUserForm, setNewUserForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'guest',
  })
  const [creatingUser, setCreatingUser] = useState(false)
  const [createUserError, setCreateUserError] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleSelectUser = async (u: User) => {
    setSelectedUser(u)
    setMasterHistory(null)
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/admin/users/${u.id}/history`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setMasterHistory(data)
      }
    } catch (e) {
      console.error('Error fetching master history:', e)
    } finally {
      setHistoryLoading(false)
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    setCreatingUser(true)
    setCreateUserError('')

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(newUserForm),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `User ${newUserForm.firstName} ${newUserForm.lastName} created!`)
        setNewUserForm({ firstName: '', lastName: '', email: '', phone: '', password: '', role: 'guest' })
        setShowAddUserModal(false)
        await fetchUsers()
      } else {
        setCreateUserError(data.error || 'Failed to create user')
      }
    } catch {
      setCreateUserError('Error creating user')
    } finally {
      setCreatingUser(false)
    }
  }

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchUsers() {
    try {
      const res = await fetch('/api/admin/users', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        setUsers(data.data)
        // If user modal is open, keep selected user updated
        if (selectedUser) {
          const updated = data.data.find((u: User) => u.id === selectedUser.id)
          if (updated) setSelectedUser(updated)
        }
      }
    } catch (error) {
      console.error(error)
      showToast('error', 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  async function handleRoleChange(userId: number, newRole: string) {
    if (newRole === 'admin') {
      showToast('error', 'Admin role cannot be assigned to other users.')
      return
    }

    setActionLoading(true)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          id: userId,
          role: newRole,
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `User role updated to ${newRole.replace('_', ' ')}`)
        await fetchUsers()
      } else {
        showToast('error', data.error || 'Failed to update role')
      }
    } catch {
      showToast('error', 'Failed to update role')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleDelete(userId: number) {
    const target = users.find((u) => u.id === userId)
    if (target?.role === 'admin') {
      showToast('error', 'Administrator accounts cannot be deleted.')
      return
    }

    if (!confirm(`Are you sure you want to delete user ${target?.firstName} ${target?.lastName} (${target?.email})?`)) {
      return
    }

    setActionLoading(true)
    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', 'User deleted successfully')
        if (selectedUser?.id === userId) {
          setSelectedUser(null)
        }
        await fetchUsers()
      } else {
        showToast('error', data.error || 'Failed to delete user')
      }
    } catch {
      showToast('error', 'Failed to delete user')
    } finally {
      setActionLoading(false)
    }
  }

  const filteredUsers = users.filter((user) => {
    const matchesRole = filterRole === 'all' || user.role === filterRole
    const searchLower = searchQuery.toLowerCase()
    const matchesSearch =
      !searchQuery ||
      user.firstName.toLowerCase().includes(searchLower) ||
      user.lastName.toLowerCase().includes(searchLower) ||
      user.email.toLowerCase().includes(searchLower) ||
      (user.phone && user.phone.includes(searchLower)) ||
      (user.hotel && user.hotel.name.toLowerCase().includes(searchLower))
    return matchesRole && matchesSearch
  })

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] bg-white rounded-[2.5rem] border border-slate-200 shadow-sm">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-emerald-600 rounded-full animate-spin mb-3" />
        <p className="text-slate-500 font-medium text-xs">Loading registered users...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* TOAST ALERT */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl shadow-xl text-white text-xs font-bold transition-all flex items-center gap-2 ${
            toastMessage.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif-title text-slate-900">
            Manage Registered Users
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            View user profiles, inspect booking activities, manage manager assignments, and adjust account roles.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setShowAddUserModal(true)
              setCreateUserError('')
            }}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>➕ Add New User</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80 shadow-sm">
            <span>Total:</span>
            <span className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg">{users.length} Users</span>
          </div>
        </div>
      </div>

      {/* SEARCH & FILTERS BAR */}
      <div className="bg-white p-4 sm:p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-center">
          <div className="relative flex-1 w-full sm:max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">
              search
            </span>
            <input
              type="text"
              placeholder="Search user by name, email, phone, or hotel..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="w-full sm:w-auto px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">All Roles ({users.length})</option>
              <option value="guest">Guests ({users.filter((u) => u.role === 'guest').length})</option>
              <option value="hotel_manager">Hotel Managers ({users.filter((u) => u.role === 'hotel_manager').length})</option>
              <option value="staff">Staff ({users.filter((u) => u.role === 'staff').length})</option>
              <option value="admin">Admins ({users.filter((u) => u.role === 'admin').length})</option>
            </select>
          </div>
        </div>
      </div>

      {/* USERS TABLE */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4">User Profile</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Hotel Assignment</th>
                <th className="px-6 py-4">Joined Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center text-slate-400">
                    No users matching your query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const badge = roleBadgeColors[user.role] || {
                    bg: 'bg-slate-100 border-slate-200',
                    text: 'text-slate-800',
                    label: user.role,
                  }

                  return (
                    <tr
                      key={user.id}
                      onClick={() => setSelectedUser(user)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* User Info */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300/80 text-slate-800 font-bold flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            {user.firstName ? user.firstName[0]?.toUpperCase() : 'U'}
                            {user.lastName ? user.lastName[0]?.toUpperCase() : ''}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                                {user.firstName} {user.lastName}
                              </p>
                              {user.isEmailVerified && (
                                <span className="material-symbols-filled text-emerald-600 text-[14px]" title="Email Verified">
                                  verified
                                </span>
                              )}
                            </div>
                            <p className="text-slate-500 font-medium text-[11px]">{user.email}</p>
                            {user.phone && <p className="text-slate-400 text-[10px]">📞 {user.phone}</p>}
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${badge.bg} ${badge.text}`}>
                          {badge.label}
                        </span>
                      </td>

                      {/* Hotel */}
                      <td className="px-6 py-4 text-slate-600 font-medium">
                        {user.hotel ? (
                          <div className="flex items-center gap-1 text-slate-900 font-semibold">
                            <span>🏨</span>
                            <span>{user.hotel.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Joined Date */}
                      <td className="px-6 py-4 text-slate-500 font-medium">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td
                        className="px-6 py-4 text-right"
                        onClick={(e) => e.stopPropagation()} // don't trigger modal when interacting with dropdown
                      >
                        <div className="flex items-center justify-end gap-2">
                          {/* Role Selector: Cannot select admin! */}
                          {user.role === 'admin' ? (
                            <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-black uppercase">
                              Admin (Locked)
                            </span>
                          ) : (
                            <select
                              value={user.role}
                              onChange={(e) => handleRoleChange(user.id, e.target.value)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                            >
                              <option value="guest">Guest</option>
                              <option value="hotel_manager">Manager</option>
                              <option value="staff">Staff</option>
                              {/* NO ADMIN OPTION */}
                            </select>
                          )}

                          {/* View Details Button */}
                          <button
                            type="button"
                            onClick={() => handleSelectUser(user)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                            title="View full user details & master multi-hotel history"
                          >
                            <span>Details</span>
                            <span>➔</span>
                          </button>

                          {/* Delete Button */}
                          {user.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleDelete(user.id)}
                              disabled={actionLoading}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                              title="Delete user"
                            >
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong>{filteredUsers.length}</strong> of <strong>{users.length}</strong> registered users
          </span>
          <span className="text-[11px] text-slate-400">Click on any user row to inspect full profile & history</span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* USER DETAILS MODAL / DRAWER                                   */}
      {/* ------------------------------------------------------------- */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white max-w-2xl w-full rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden space-y-0 animate-scale-up">
            
            {/* Modal Header */}
            <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 to-slate-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white font-black text-xl flex items-center justify-center shadow-lg">
                  {selectedUser.firstName ? selectedUser.firstName[0]?.toUpperCase() : 'U'}
                  {selectedUser.lastName ? selectedUser.lastName[0]?.toUpperCase() : ''}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif-title font-bold text-xl sm:text-2xl text-white">
                      {selectedUser.firstName} {selectedUser.lastName}
                    </h3>
                    {selectedUser.isEmailVerified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                        ✓ Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 font-mono mt-0.5">{selectedUser.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-sm transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              
              {/* BASIC DETAILS GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Account Role</span>
                  <p className="text-sm font-bold text-slate-900 capitalize">
                    {selectedUser.role === 'admin'
                      ? '👑 System Administrator'
                      : selectedUser.role === 'hotel_manager'
                      ? '🏨 Hotel Manager'
                      : selectedUser.role === 'staff'
                      ? '👔 Hotel Staff'
                      : '👤 Guest'}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Phone / WhatsApp</span>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedUser.phone || 'No phone provided'}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Registration Date</span>
                  <p className="text-sm font-bold text-slate-900">
                    {new Date(selectedUser.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Verification</span>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedUser.isEmailVerified ? '🟢 Verified Account' : '🟡 Unverified'}
                  </p>
                </div>
              </div>

              {/* HOTEL AFFILIATION (FOR MANAGERS) */}
              {selectedUser.hotel && (
                <div className="p-5 bg-blue-50/60 rounded-2xl border border-blue-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-blue-900 tracking-wider">
                      🏨 Managed Hotel Property
                    </span>
                    <Link
                      href={`/admin/hotels/${selectedUser.hotel.id}`}
                      className="text-xs font-bold text-blue-700 hover:text-blue-900 underline"
                    >
                      View Hotel Property ➔
                    </Link>
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-slate-900">{selectedUser.hotel.name}</h4>
                    <p className="text-xs text-slate-600">
                      📍 {selectedUser.hotel.city || 'Islamabad'}, {selectedUser.hotel.address || 'Address registered'}
                    </p>
                    {selectedUser.hotel.phone && (
                      <p className="text-xs text-slate-500 mt-1">📞 Hotel Phone: {selectedUser.hotel.phone}</p>
                    )}
                  </div>
                </div>
              )}

              {/* REQUIREMENT 2: MULTI-HOTEL MASTER BOOKING & FEEDBACK AUDIT (ADMIN SCOPE) */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                    <span>🌐 Multi-Hotel Master Booking & Feedback Audit</span>
                  </span>
                  {masterHistory && (
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                      {masterHistory.hotelsCount || 0} Unique Hotel{masterHistory.hotelsCount === 1 ? '' : 's'} Booked
                    </span>
                  )}
                </div>

                {historyLoading ? (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs animate-pulse">
                    Loading cross-hotel master booking records & feedbacks...
                  </div>
                ) : masterHistory?.multiHotelBookings && masterHistory.multiHotelBookings.length > 0 ? (
                  <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                    {masterHistory.multiHotelBookings.map((b: any) => (
                      <div key={b.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <div>
                            <span className="font-extrabold text-sm text-slate-900 block">{b.hotelName}</span>
                            <span className="text-[11px] text-slate-500 font-medium">📍 {b.hotelCity} • Suite #{b.roomNumber} ({b.roomTypeName})</span>
                          </div>
                          <div className="text-right">
                            <span className="font-black text-emerald-800 text-xs block">PKR {b.totalAmount.toLocaleString()}</span>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                              {b.status}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-between text-[11px] text-slate-600">
                          <span>📅 Stay: {new Date(b.checkIn).toLocaleDateString()} to {new Date(b.checkOut).toLocaleDateString()}</span>
                          {b.bookerInfo?.roleName && (
                            <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              Booked by: {b.bookerInfo.roleName}
                            </span>
                          )}
                        </div>

                        {b.checkoutRemarks && (
                          <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-950">
                            <span className="font-bold uppercase text-[10px] block text-rose-800">Check-Out Remarks:</span>
                            <span>"{b.checkoutRemarks}"</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs font-medium">
                    No multi-hotel booking history recorded for this user across properties yet.
                  </div>
                )}
              </div>

              {/* ROLE MANAGEMENT ACTIONS */}
              {selectedUser.role !== 'admin' && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <span className="text-xs font-bold uppercase text-slate-400 tracking-wider block">
                    Quick Role Assignment
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Promote or adjust this user's role. Note: Admin role cannot be granted.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={actionLoading || selectedUser.role === 'hotel_manager'}
                      onClick={() => handleRoleChange(selectedUser.id, 'hotel_manager')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        selectedUser.role === 'hotel_manager'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      🏨 Make Hotel Manager
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading || selectedUser.role === 'guest'}
                      onClick={() => handleRoleChange(selectedUser.id, 'guest')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        selectedUser.role === 'guest'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      👤 Make Guest
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading || selectedUser.role === 'staff'}
                      onClick={() => handleRoleChange(selectedUser.id, 'staff')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        selectedUser.role === 'staff'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      👔 Make Staff
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              {selectedUser.role !== 'admin' ? (
                <button
                  type="button"
                  onClick={() => handleDelete(selectedUser.id)}
                  disabled={actionLoading}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  🗑️ Delete User Account
                </button>
              ) : (
                <span className="text-xs font-bold text-rose-800">
                  Protected Administrator Account
                </span>
              )}

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW USER MODAL */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  User Management
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 mt-1">Create New User Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {createUserError && (
              <div className="p-3 bg-rose-100 border border-rose-300 text-rose-900 text-xs rounded-xl font-bold">
                {createUserError}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ali"
                    value={newUserForm.firstName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, firstName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Khan"
                    value={newUserForm.lastName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, lastName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Account Role *</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-bold"
                  >
                    <option value="guest">👤 Guest</option>
                    <option value="hotel_manager">🏨 Hotel Manager</option>
                    <option value="receptionist">🛎️ Receptionist</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+92 300 1234567"
                    value={newUserForm.phone}
                    onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Account Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Password for login..."
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer"
                >
                  {creatingUser ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
