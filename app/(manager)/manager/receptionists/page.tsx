"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface ReceptionistItem {
  id: number
  firstName: string
  lastName: string
  email: string
  phone?: string
  receptionistStatus: string
  createdAt: string
  avatarUrl?: string
}

export default function ManagerReceptionistsPage() {
  const [receptionists, setReceptionists] = useState<ReceptionistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [filterTab, setFilterTab] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Direct Add Receptionist Form State
  const [showAddModal, setShowAddModal] = useState(false)
  const [newRecForm, setNewRecForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: 'Password123!',
  })
  const [addingRec, setAddingRec] = useState(false)
  const [showModalPassword, setShowModalPassword] = useState(false)

  // Staff Details & Direct Messaging Modal State
  const [selectedStaffModal, setSelectedStaffModal] = useState<ReceptionistItem | null>(null)
  const [staffModalTab, setStaffModalTab] = useState<'details' | 'message'>('details')
  const [msgSubject, setMsgSubject] = useState('')
  const [msgContent, setMsgContent] = useState('')
  const [sendingStaffMsg, setSendingStaffMsg] = useState(false)

  useEffect(() => {
    fetchReceptionists()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 4000)
  }

  const [recEmailError, setRecEmailError] = useState('')

  const handleValidateNewRecEmail = async (emailVal: string) => {
    const emailTrim = emailVal.trim()
    if (!emailTrim) {
      setRecEmailError('')
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailTrim)) {
      setRecEmailError('Invalid email address. Please enter a valid email address.')
      return
    }
    try {
      const res = await fetch(`/api/auth/check-email?email=${encodeURIComponent(emailTrim)}`)
      const data = await res.json()
      if (data.exists) {
        setRecEmailError(`This email address (${emailTrim}) is already registered.`)
      } else {
        setRecEmailError('')
      }
    } catch (e) {}
  }

  async function handleAddReceptionistDirectly(e: React.FormEvent) {
    e.preventDefault()
    if (recEmailError) {
      showToast('error', recEmailError)
      return
    }
    setAddingRec(true)
    try {
      const res = await fetch('/api/manager/receptionists', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(newRecForm),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Receptionist added successfully!')
        setNewRecForm({ firstName: '', lastName: '', email: '', phone: '', password: '' })
        setRecEmailError('')
        setShowAddModal(false)
        await fetchReceptionists()
      } else {
        showToast('error', data.error || 'Failed to add receptionist')
      }
    } catch {
      showToast('error', 'Error creating receptionist')
    } finally {
      setAddingRec(false)
    }
  }

  async function fetchReceptionists() {
    try {
      const res = await fetch('/api/manager/receptionists', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setReceptionists(data.receptionists || [])
      }
    } catch (e) {
      console.error('Error fetching receptionists:', e)
      showToast('error', 'Failed to load receptionist staff applicants')
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(receptionistId: number, action: 'approve' | 'reject') {
    setActionLoadingId(receptionistId)
    try {
      const res = await fetch('/api/manager/receptionists', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ receptionistId, action }),
      })
      const data = await res.json()

      if (data.success) {
        showToast('success', data.message || `Receptionist ${action}d successfully!`)
        await fetchReceptionists()
      } else {
        showToast('error', data.error || 'Failed to update receptionist status')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setActionLoadingId(null)
    }
  }

  async function handleDeleteReceptionist(receptionistId: number, name: string) {
    if (!confirm(`Are you sure you want to remove receptionist "${name}"?`)) return

    try {
      const res = await fetch(`/api/manager/receptionists?id=${receptionistId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', data.message || 'Receptionist removed successfully')
        await fetchReceptionists()
      } else {
        showToast('error', data.error || 'Failed to delete receptionist')
      }
    } catch {
      showToast('error', 'Error deleting receptionist')
    }
  }

  async function handleSendDirectMessageToStaff(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedStaffModal || !msgSubject.trim() || !msgContent.trim()) return

    setSendingStaffMsg(true)
    try {
      const res = await fetch('/api/manager/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          category: 'manager_instruction',
          subject: msgSubject.trim(),
          message: `[Direct Instruction to ${selectedStaffModal.firstName} ${selectedStaffModal.lastName} (${selectedStaffModal.email})]: ${msgContent.trim()}`,
        }),
      })
      const data = await res.json()
      if (data.success || res.ok) {
        showToast('success', `Message dispatched to ${selectedStaffModal.firstName}!`)
        setMsgSubject('')
        setMsgContent('')
        setStaffModalTab('details')
      } else {
        showToast('error', data.error || 'Failed to send message')
      }
    } catch {
      showToast('error', 'Error sending message to staff')
    } finally {
      setSendingStaffMsg(false)
    }
  }

  const pendingList = receptionists.filter((r) => r.receptionistStatus === 'pending')
  const approvedList = receptionists.filter((r) => r.receptionistStatus === 'approved')

  const filteredReceptionists = receptionists.filter((r) => {
    if (filterTab !== 'all' && r.receptionistStatus !== filterTab) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      return (
        r.firstName.toLowerCase().includes(q) ||
        r.lastName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.phone && r.phone.includes(q))
      )
    }
    return true
  })

  if (loading) {
    return (
      <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 font-sans">
        <p className="text-xs uppercase font-bold tracking-widest">Loading receptionist staff console...</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans">
      
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 animate-bounce">
          <div
            className={`px-5 py-3.5 rounded-2xl shadow-2xl border text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2.5 ${
              toastMessage.type === 'success' ? 'bg-emerald-900 border-emerald-500' : 'bg-rose-900 border-rose-500'
            }`}
          >
            <span>{toastMessage.type === 'success' ? '✓' : '⚠️'}</span>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Staff Governance & Approvals
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            Front Desk Receptionists Console
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Manage front desk operations staff, review applicant requests, and assign staff permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>+ Add Receptionist Staff</span>
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Total Staff Registered</span>
          <p className="text-3xl font-black text-slate-900">{receptionists.length}</p>
          <span className="text-xs text-slate-500 font-medium">Linked to your property</span>
        </div>

        <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider">Approved Active Staff</span>
          <p className="text-3xl font-black text-emerald-950">{approvedList.length}</p>
          <span className="text-xs text-emerald-700 font-medium">Front desk login access granted</span>
        </div>

        <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider">Pending Applicants</span>
          <p className="text-3xl font-black text-amber-950">{pendingList.length}</p>
          <span className="text-xs text-amber-700 font-medium">Requires your manager approval</span>
        </div>
      </div>

      {/* SEARCH AND FILTER TABS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'approved', 'pending', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                filterTab === tab
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 w-full sm:w-72">
          <span className="text-slate-400 text-xs">🔍</span>
          <input
            type="text"
            placeholder="Search staff by name, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-medium text-slate-900 outline-none bg-transparent"
          />
        </div>
      </div>

      {/* RECEPTIONISTS LIST */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        {filteredReceptionists.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs font-medium">
            No receptionist staff accounts found matching your filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReceptionists.map((rec) => (
              <div
                key={rec.id}
                className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-300 transition-all"
              >
                <div
                  onClick={() => {
                    setSelectedStaffModal(rec)
                    setStaffModalTab('details')
                  }}
                  className="space-y-2 cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        rec.receptionistStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : rec.receptionistStatus === 'pending'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-rose-100 text-rose-900 border border-rose-300'
                      }`}
                    >
                      ● {rec.receptionistStatus}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(rec.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      {rec.firstName ? rec.firstName[0]?.toUpperCase() : 'R'}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base group-hover:text-emerald-700 transition-colors">
                        {rec.firstName} {rec.lastName}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">{rec.email}</p>
                      <p className="text-[11px] text-slate-500">{rec.phone ? `📞 ${rec.phone}` : 'No phone'}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaffModal(rec)
                      setStaffModalTab('details')
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-900 rounded-xl text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <span>👤 View Details & Message</span>
                  </button>

                  {rec.receptionistStatus === 'pending' ? (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleAction(rec.id, 'approve')}
                        disabled={actionLoadingId === rec.id}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer"
                      >
                        {actionLoadingId === rec.id ? 'Approving...' : '✓ Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(rec.id, 'reject')}
                        disabled={actionLoadingId === rec.id}
                        className="px-2.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-[11px] uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                      >
                        ✕ Reject
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteReceptionist(rec.id, `${rec.firstName} ${rec.lastName}`)}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-800 underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ADD RECEPTIONIST MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                  Front Desk Staff
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 mt-1">Add Receptionist Staff</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddReceptionistDirectly} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={newRecForm.firstName}
                    onChange={(e) => setNewRecForm({ ...newRecForm, firstName: e.target.value })}
                    placeholder="e.g. Sarah"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={newRecForm.lastName}
                    onChange={(e) => setNewRecForm({ ...newRecForm, lastName: e.target.value })}
                    placeholder="e.g. Jenkins"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newRecForm.email}
                  onChange={(e) => {
                    setNewRecForm({ ...newRecForm, email: e.target.value })
                    setRecEmailError('')
                  }}
                  onBlur={(e) => handleValidateNewRecEmail(e.target.value)}
                  placeholder="receptionist@luxestay.com"
                  className={`w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 ${
                    recEmailError ? 'border-rose-500 bg-rose-50/50 text-rose-950 font-semibold' : 'border-slate-300 bg-slate-50'
                  }`}
                />
                {recEmailError && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                    <span>⚠</span>
                    <span>{recEmailError}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={newRecForm.phone}
                  onChange={(e) => setNewRecForm({ ...newRecForm, phone: e.target.value })}
                  placeholder="+92 300 9988776"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Password (Optional)</label>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    value={newRecForm.password}
                    onChange={(e) => setNewRecForm({ ...newRecForm, password: e.target.value })}
                    placeholder="Leave empty to let receptionist set own password..."
                    className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(!showModalPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 text-xs font-bold p-1 cursor-pointer select-none"
                    title={showModalPassword ? "Hide password" : "Show password"}
                  >
                    {showModalPassword ? '👁️' : '🙈'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 font-medium">
                  💡 If set, email will send temporary password. If left empty, receptionist receives password setup instructions.
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingRec}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                >
                  {addingRec ? 'Creating...' : 'Create & Approve Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STAFF PROFILE DETAILS & DIRECT MESSAGING MODAL */}
      {selectedStaffModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5 animate-slide-up text-slate-900">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-sm">
                  {selectedStaffModal.firstName ? selectedStaffModal.firstName[0]?.toUpperCase() : 'S'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        selectedStaffModal.receptionistStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : selectedStaffModal.receptionistStatus === 'pending'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-rose-100 text-rose-900 border border-rose-300'
                      }`}
                    >
                      ● {selectedStaffModal.receptionistStatus}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-xl text-slate-900 mt-0.5">
                    {selectedStaffModal.firstName} {selectedStaffModal.lastName}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStaffModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => setStaffModalTab('details')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  staffModalTab === 'details' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📋 Staff Profile & Details
              </button>
              <button
                type="button"
                onClick={() => setStaffModalTab('message')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all ${
                  staffModalTab === 'message' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                💬 Send Direct Message
              </button>
            </div>

            {/* TAB 1: STAFF DETAILS */}
            {staffModalTab === 'details' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">First Name</span>
                    <span className="font-bold text-slate-900 text-sm">{selectedStaffModal.firstName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Last Name</span>
                    <span className="font-bold text-slate-900 text-sm">{selectedStaffModal.lastName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Email Address</span>
                    <span className="font-bold text-slate-900 font-mono">{selectedStaffModal.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Phone Number</span>
                    <span className="font-bold text-slate-900">{selectedStaffModal.phone || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Assigned Role</span>
                    <span className="font-bold text-emerald-800">Front Desk Receptionist</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Registration Date</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {new Date(selectedStaffModal.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl text-indigo-950 font-medium">
                  💡 You can send direct operational instructions or shift notes to {selectedStaffModal.firstName} by switching to the <strong>Send Direct Message</strong> tab.
                </div>

                <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteReceptionist(selectedStaffModal.id, `${selectedStaffModal.firstName} ${selectedStaffModal.lastName}`)
                      setSelectedStaffModal(null)
                    }}
                    className="text-xs font-bold text-rose-600 hover:text-rose-800 underline"
                  >
                    Remove Staff Member
                  </button>

                  <button
                    type="button"
                    onClick={() => setStaffModalTab('message')}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase shadow-xs"
                  >
                    💬 Message {selectedStaffModal.firstName} ➔
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: SEND DIRECT MESSAGE */}
            {staffModalTab === 'message' && (
              <form onSubmit={handleSendDirectMessageToStaff} className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-slate-600 font-medium">
                    Sending direct manager message to <strong>{selectedStaffModal.firstName} {selectedStaffModal.lastName}</strong> ({selectedStaffModal.email})
                  </p>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 uppercase mb-1">Subject Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP guest arrival in Room 302 / Shift instructions"
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 uppercase mb-1">Direct Message / Instructions *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder={`Write message directly for ${selectedStaffModal.firstName}...`}
                    value={msgContent}
                    onChange={(e) => setMsgContent(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStaffModalTab('details')}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                  >
                    Back to Details
                  </button>
                  <button
                    type="submit"
                    disabled={sendingStaffMsg}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs uppercase shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {sendingStaffMsg ? 'Dispatching...' : `🚀 Dispatch Message ➔`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
