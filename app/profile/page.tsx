"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function UniversalProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Profile Form State
  const [form, setForm] = useState({
    id: 0,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    avatarUrl: "",
    role: "guest",
    hotelName: "",
    isTwoFactorEnabled: true,
  })

  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  // Password Change Form State
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  })

  // Delete Account State
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletionReason, setDeletionReason] = useState("")
  const [deleting, setDeleting] = useState(false)

  const showToast = (type: "success" | "error", text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 4000)
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault()
    if (form.role === 'hotel_manager' && !deletionReason.trim()) {
      showToast("error", "Reason for account deletion is required for Hotel Managers.")
      return
    }

    setDeleting(true)
    try {
      const res = await fetch("/api/user/profile", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ deletionReason }),
      })
      const data = await res.json()
      if (data.success) {
        localStorage.removeItem("token")
        document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;"
        alert(data.message || "Account permanently deleted.")
        router.push("/auth/login")
      } else {
        showToast("error", data.error || "Failed to delete account.")
      }
    } catch {
      showToast("error", "Error deleting account.")
    } finally {
      setDeleting(false)
    }
  }

  async function handleAvatarFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingAvatar(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("folder", "avatars")

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()

      if (data.success && data.url) {
        setForm((prev) => ({ ...prev, avatarUrl: data.url }))
        showToast("success", "Local image uploaded successfully!")
      } else {
        // Fallback to Base64 FileReader if upload endpoint has an issue
        const reader = new FileReader()
        reader.onload = (event) => {
          if (event.target?.result) {
            setForm((prev) => ({ ...prev, avatarUrl: event.target!.result as string }))
            showToast("success", "Profile image selected from local device!")
          }
        }
        reader.readAsDataURL(file)
      }
    } catch (err) {
      console.error("Error uploading avatar:", err)
      const reader = new FileReader()
      reader.onload = (event) => {
        if (event.target?.result) {
          setForm((prev) => ({ ...prev, avatarUrl: event.target!.result as string }))
          showToast("success", "Profile image selected from local device!")
        }
      }
      reader.readAsDataURL(file)
    } finally {
      setUploadingAvatar(false)
    }
  }

  useEffect(() => {
    fetchUserProfile()
  }, [])

  async function fetchUserProfile() {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
      return
    }

    try {
      const res = await fetch("/api/user/profile", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()

      if (data.success && data.user) {
        setForm({
          id: data.user.id,
          firstName: data.user.firstName || "",
          lastName: data.user.lastName || "",
          email: data.user.email || "",
          phone: data.user.phone || "",
          avatarUrl: data.user.avatarUrl || "",
          role: data.user.role || "guest",
          hotelName: data.user.hotelName || "",
          isTwoFactorEnabled: data.user.isTwoFactorEnabled === true,
        })
      } else {
        showToast("error", data.error || "Failed to load account profile")
      }
    } catch {
      showToast("error", "Error connecting to server")
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          phone: form.phone,
          avatarUrl: form.avatarUrl,
          email: form.email,
          isTwoFactorEnabled: form.isTwoFactorEnabled,
        }),
      })

      const data = await res.json()

      if (data.success) {
        showToast("success", data.message || "Account profile updated successfully!")

        // If JWT token payload needs update, update local token or info
        const userObj = JSON.parse(localStorage.getItem("user") || "{}")
        userObj.firstName = form.firstName
        userObj.lastName = form.lastName
        userObj.avatarUrl = form.avatarUrl
        localStorage.setItem("user", JSON.stringify(userObj))
        window.dispatchEvent(new Event("auth-change"))
      } else {
        showToast("error", data.error || "Failed to save profile changes")
      }
    } catch {
      showToast("error", "Network error updating profile")
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()

    if (!passwords.currentPassword) {
      showToast("error", "Current password is required")
      return
    }

    if (passwords.newPassword.length < 6) {
      showToast("error", "New password must be at least 6 characters long")
      return
    }

    if (passwords.newPassword !== passwords.confirmNewPassword) {
      showToast("error", "New passwords do not match")
      return
    }

    setSaving(true)

    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      })

      const data = await res.json()

      if (data.success) {
        showToast("success", "Password updated successfully!")
        setPasswords({ currentPassword: "", newPassword: "", confirmNewPassword: "" })
      } else {
        showToast("error", data.error || "Failed to update password")
      }
    } catch {
      showToast("error", "Error updating password")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 px-4 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Loading Profile Console...</p>
        </div>
      </div>
    )
  }

  const roleLabelMap: Record<string, string> = {
    guest: "Guest Account",
    hotel_manager: "Hotel Manager",
    receptionist: "Front Desk Receptionist",
    staff: "Hotel Staff",
    admin: "Platform Super Admin",
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-16 px-4 md:px-8 font-sans">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl shadow-xl border text-white font-bold text-sm flex items-center gap-2.5 animate-fade-in ${
            toastMessage.type === "success" ? "bg-emerald-900 border-emerald-600" : "bg-rose-900 border-rose-600"
          }`}
        >
          <span>{toastMessage.type === "success" ? "✓" : "⚠️"}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* AVATAR BADGE */}
            <div className="relative shrink-0">
              {form.avatarUrl ? (
                <img
                  src={form.avatarUrl}
                  alt={form.firstName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shadow-md"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-bold text-2xl flex items-center justify-center shadow-md">
                  {form.firstName ? form.firstName[0]?.toUpperCase() : "U"}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  {roleLabelMap[form.role] || form.role}
                </span>
                {form.hotelName && form.hotelName !== "N/A" && (
                  <span className="text-[10px] font-bold text-slate-500">🏢 {form.hotelName}</span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-1">
                Account Settings & Security
              </h1>
              <p className="text-slate-500 text-xs font-medium mt-0.5">
                Manage your personal info, email address, profile picture, and login security credentials.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all self-start md:self-center"
          >
            ← Back
          </button>
        </div>

        {/* 1. PERSONAL INFORMATION & AVATAR FORM */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm space-y-5">
          <div className="border-b pb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>👤 Personal Information & Avatar</span>
            </h2>
            <span className="text-xs text-slate-400 font-medium">Public & Account Profile</span>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="name@example.com"
                />
                <p className="text-[11px] text-slate-500 mt-1">Updating your email address will update your login username.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone Number (Optional)</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="+92 300 1234567"
                />
              </div>
            </div>

            {/* AVATAR IMAGE LOCAL FILE UPLOAD & URL SECTION */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Profile Avatar Picture (Local Device Upload or Web Link)
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  id="avatarFileInput"
                  accept="image/*"
                  onChange={handleAvatarFileUpload}
                  className="hidden"
                />
                <label
                  htmlFor="avatarFileInput"
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-2"
                >
                  <span>📁</span>
                  <span>{uploadingAvatar ? "Uploading File..." : "Choose Image from Device / Storage"}</span>
                </label>

                {form.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, avatarUrl: "" })}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition-all cursor-pointer"
                  >
                    Clear Avatar Picture
                  </button>
                )}
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Or Paste Direct Image Web Link (URL):
                </span>
                <input
                  type="url"
                  value={form.avatarUrl}
                  onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
                />
              </div>
            </div>

            {/* 🔐 2FA SECURITY TOGGLE */}
            <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                  2-Factor Login Security (2FA)
                </h4>
                <p className="text-xs text-emerald-800 font-medium mt-0.5">
                  Sends an OTP email verification code whenever you log into your account.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setForm({ ...form, isTwoFactorEnabled: !form.isTwoFactorEnabled })}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  form.isTwoFactorEnabled
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                }`}
              >
                {form.isTwoFactorEnabled ? "✓ 2FA ENABLED" : "DISABLED"}
              </button>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {saving ? "Saving Changes..." : "Save Profile Changes"}
              </button>
            </div>
          </form>
        </div>

        {/* 2. CHANGE PASSWORD FORM */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm space-y-5">
          <div className="border-b pb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>🔑 Change Password</span>
            </h2>
            <span className="text-xs text-slate-400 font-medium">Security Credentials</span>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Current Password *</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="Enter current password"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">New Password *</label>
                <input
                  type="password"
                  required
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Min 6 characters"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  value={passwords.confirmNewPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmNewPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Repeat new password"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {saving ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>

        {/* 3. DANGER ZONE - PERMANENT ACCOUNT DELETION */}
        <div className="bg-rose-50 border-2 border-rose-200 rounded-3xl p-6 md:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-rose-200/60 pb-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-rose-200 text-rose-950 border border-rose-300">
                Danger Zone
              </span>
              <h2 className="text-lg font-bold text-rose-950 mt-1">Permanently Delete Account</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer self-start sm:self-center"
            >
              ⚠️ Delete My Account Permanently
            </button>
          </div>
          <p className="text-xs text-rose-900 leading-relaxed font-medium">
            Once deleted, your account details and personal records will be permanently erased. {form.role === 'hotel_manager' ? 'As a Hotel Manager, you are required to provide a deletion reason before confirming account removal.' : 'For receptionists and guests, providing a deletion reason is optional.'}
          </p>
        </div>
      </div>

      {/* DELETE ACCOUNT MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-200">
                  Permanent Account Removal
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 mt-1">Confirm Account Deletion</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDeleteAccount} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reason for Account Deletion {form.role === 'hotel_manager' ? '* (Required for Managers)' : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  required={form.role === 'hotel_manager'}
                  value={deletionReason}
                  onChange={(e) => setDeletionReason(e.target.value)}
                  placeholder={form.role === 'hotel_manager' ? 'Please state why you are deleting your manager account...' : 'Tell us why you are leaving (optional)...'}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 text-xs font-medium"
                />
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 text-[11px] rounded-xl font-medium leading-relaxed">
                Warning: This action cannot be undone. All your profile credentials will be permanently erased.
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting}
                  className="px-6 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Confirm Permanent Deletion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
