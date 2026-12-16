"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface HotelOption {
  id: number
  name: string
  city?: string
}

export default function RegisterReceptionistPage() {
  const router = useRouter()
  const [hotels, setHotels] = useState<HotelOption[]>([])
  const [loadingHotels, setLoadingHotels] = useState(true)

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    hotelId: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    async function loadHotels() {
      try {
        const res = await fetch('/api/hotels')
        const data = await res.json()
        if (data.hotels) {
          setHotels(data.hotels)
          if (data.hotels.length > 0) {
            setForm((prev) => ({ ...prev, hotelId: String(data.hotels[0].id) }))
          }
        }
      } catch (err) {
        console.error('Failed to load hotels for receptionist signup:', err)
      } finally {
        setLoadingHotels(false)
      }
    }
    loadHotels()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.firstName || !form.lastName || !form.email || !form.password || !form.hotelId) {
      setError('Please fill in all required fields.')
      return
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      const res = await fetch('/api/auth/register-receptionist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          hotelId: Number(form.hotelId),
        }),
      })

      const data = await res.json()

      if (data.success) {
        setSuccess(true)
        setSuccessMessage(data.message)
      } else {
        setError(data.error || 'Failed to submit receptionist application.')
      }
    } catch {
      setError('Network error occurred. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col justify-between py-10 px-4 sm:px-6 relative overflow-hidden font-sans">
      {/* Background Decor */}
      <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-emerald-600/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-teal-600/10 rounded-full blur-[150px] pointer-events-none" />

      {/* HEADER */}
      <div className="max-w-xl w-full mx-auto text-center relative z-10">
        <Link href="/" className="inline-block group cursor-pointer">
          <span className="font-serif text-3xl sm:text-4xl font-extrabold text-white tracking-tight group-hover:text-emerald-400 transition-colors">
            LuxeStay
          </span>
        </Link>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.25em] mt-1">
          Front Desk Staff & Receptionist Registration
        </p>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-xl w-full mx-auto my-8 relative z-10">
        <div className="bg-slate-900/90 backdrop-blur-2xl border border-slate-700/80 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6">
          {success ? (
            <div className="text-center py-6 space-y-5 animate-fade-in">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-2xl flex items-center justify-center text-white text-3xl shadow-lg shadow-emerald-500/30 mx-auto">
                📋
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/80 px-3.5 py-1 rounded-full border border-emerald-800/60 inline-block">
                  Application Pending Manager Review
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-2">
                  Application Submitted!
                </h2>
              </div>

              <div className="p-4 bg-emerald-950/50 border border-emerald-500/30 rounded-2xl text-emerald-200 text-xs text-left space-y-2 leading-relaxed">
                <p className="font-bold text-emerald-300 flex items-center gap-1.5 text-sm">
                  <span>🔔 Hotel Manager Notified</span>
                </p>
                <p className="text-slate-300">{successMessage}</p>
                <p className="text-slate-300">
                  Once your manager accepts your application, you will be able to log in to the Receptionist Portal to book rooms and manage guest arrivals.
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <Link
                  href="/login"
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center shadow-lg cursor-pointer"
                >
                  Go to Login Screen
                </Link>
                <Link
                  href="/"
                  className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase tracking-wider transition-all text-center cursor-pointer"
                >
                  Return to Home
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                  <span>🛎️ Front Desk Receptionist</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Apply for Receptionist Account
                </h2>
                <p className="text-slate-400 text-xs leading-relaxed max-w-md mx-auto">
                  Select your hotel property and create your receptionist credentials. Your Hotel Manager will review and accept your request.
                </p>
              </div>

              {error && (
                <div className="p-3.5 bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs rounded-xl flex items-center gap-2.5 font-medium animate-shake">
                  <span className="material-symbols-outlined text-lg shrink-0 text-rose-400">error</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Select Hotel */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Select Your Hotel Property *
                  </label>
                  {loadingHotels ? (
                    <div className="p-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-400">
                      Loading active hotel properties...
                    </div>
                  ) : hotels.length === 0 ? (
                    <div className="p-3 bg-rose-950/40 border border-rose-800 rounded-xl text-xs text-rose-300">
                      No registered hotels available. Please ask your administrator/manager to register the hotel first.
                    </div>
                  ) : (
                    <select
                      value={form.hotelId}
                      onChange={(e) => setForm({ ...form, hotelId: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm font-semibold outline-none focus:border-emerald-400 transition-all cursor-pointer"
                    >
                      {hotels.map((h) => (
                        <option key={h.id} value={h.id}>
                          🏢 {h.name} {h.city ? `(${h.city})` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* First & Last Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      First Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ali"
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm outline-none focus:border-emerald-400 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Khan"
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm outline-none focus:border-emerald-400 transition-all"
                    />
                  </div>
                </div>

                {/* Email & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="receptionist@hotel.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm outline-none focus:border-emerald-400 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="+92 300 1234567"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm outline-none focus:border-emerald-400 transition-all"
                    />
                  </div>
                </div>

                {/* Password & Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="At least 8 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm outline-none focus:border-emerald-400 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Repeat password"
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      className="w-full p-3 bg-slate-950 border border-slate-700 text-white rounded-xl text-sm outline-none focus:border-emerald-400 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || hotels.length === 0}
                  className="w-full py-4 px-6 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/30 disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2 mt-4"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <span>Submit Receptionist Application →</span>
                  )}
                </button>
              </form>

              <div className="text-center pt-3 border-t border-slate-800 text-xs text-slate-400">
                Already registered as Receptionist?{' '}
                <Link href="/login" className="text-emerald-400 font-bold hover:underline">
                  Log In Here
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className="max-w-xl w-full mx-auto text-center relative z-10 text-slate-500 text-xs">
        &copy; {new Date().getFullYear()} LuxeStay Front Desk System.
      </div>
    </div>
  )
}
