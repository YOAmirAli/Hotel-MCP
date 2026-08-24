"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Booking {
  id: number
  checkIn: string
  checkOut: string
  totalAmount: number
  status: string
  paymentStatus: string
  createdAt: string
  guest?: {
    firstName: string
    lastName: string
    email?: string
    phone?: string
    preferences?: any
  }
  room: {
    roomNumber: string
    floor: number
    roomType: {
      name: string
      description: string
      basePrice: number
      imageUrl?: string
      hotel: {
        id: number
        name: string
        city: string
        address: string
        imageUrl?: string
      }
    }
  }
}

export default function MyBookingsPage() {
  const router = useRouter()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "upcoming" | "completed" | "cancelled">("all")
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [userName, setUserName] = useState("")

  const fetchBookings = async () => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/login")
      return
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]))
      setUserName(payload.firstName || payload.email?.split("@")[0] || "User")
    } catch {
      router.push("/login")
      return
    }

    try {
      setLoading(true)
      const res = await fetch("/api/user/bookings", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setBookings(data.data)
      } else {
        setBookings([])
      }
    } catch (err) {
      console.error("Failed to fetch user bookings:", err)
      setMessage({ type: "error", text: "Failed to load your bookings. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()
  }, [])

  const handleCancelBooking = async (bookingId: number) => {
    if (!confirm("Are you sure you want to cancel this reservation?")) return

    setCancellingId(bookingId)
    setMessage(null)

    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "cancelled" }),
      })

      const data = await res.json()
      if (res.ok || data.success) {
        setMessage({ type: "success", text: "Booking cancelled successfully." })
        fetchBookings()
      } else {
        setMessage({ type: "error", text: data.error || "Failed to cancel booking." })
      }
    } catch (err) {
      console.error("Error cancelling booking:", err)
      setMessage({ type: "error", text: "Network error while cancelling booking." })
    } finally {
      setCancellingId(null)
    }
  }

  const filteredBookings = bookings.filter((b) => {
    if (filter === "upcoming") return b.status === "confirmed" || b.status === "pending" || b.status === "checked_in"
    if (filter === "completed") return b.status === "checked_out"
    if (filter === "cancelled") return b.status === "cancelled"
    return true
  })

  const totalSpent = bookings.reduce((acc, b) => acc + (b.status === "confirmed" || b.status === "checked_out" ? b.totalAmount : 0), 0)
  const activeCount = bookings.filter((b) => b.status === "confirmed" || b.status === "pending" || b.status === "checked_in").length

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-10 py-8 animate-fade-in-scale">
      {/* BREADCRUMB HEADER */}
      <div className="glass-card border-gradient-emerald relative rounded-2xl px-6 py-4 mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3 text-sm">
          <Link href="/" className="text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">home</span>
            Home
          </Link>
          <span className="material-symbols-outlined text-slate-300 text-[16px]">chevron_right</span>
          <Link href="/dashboard" className="text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">space_dashboard</span>
            Dashboard
          </Link>
          <span className="material-symbols-outlined text-slate-300 text-[16px]">chevron_right</span>
          <span className="font-bold text-slate-800">My Room Bookings</span>
        </div>

        <Link
          href="/rooms"
          className="hidden sm:inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-4 py-2 rounded-full transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          Book New Room
        </Link>
      </div>

      {/* HEADER BANNER */}
      <div className="relative rounded-[2rem] overflow-hidden mb-10 card-shadow-strong bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 p-8 md:p-12 text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 bg-emerald-400/15 backdrop-blur-md text-emerald-300 text-xs font-bold tracking-[0.2em] uppercase px-4 py-1.5 rounded-full border border-emerald-400/30 mb-4">
              <span className="material-symbols-filled text-[16px]">hotel</span>
              Personal Reservations
            </div>
            <h1 className="font-serif-title text-3xl md:text-5xl font-bold mb-2">
              My Room Records
            </h1>
            <p className="text-white/70 text-sm md:text-base max-w-xl font-light">
              Welcome back, <span className="text-emerald-300 font-semibold">{userName}</span>. Track, manage, and view details of all your past and upcoming stays.
            </p>
          </div>

          {/* Quick Stats Badges */}
          <div className="flex flex-wrap gap-4 shrink-0">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-3.5 text-center min-w-[120px]">
              <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mb-1">Total Bookings</p>
              <p className="font-serif-title text-2xl font-bold text-white">{bookings.length}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-3.5 text-center min-w-[120px]">
              <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mb-1">Active Stays</p>
              <p className="font-serif-title text-2xl font-bold text-emerald-400">{activeCount}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-3.5 text-center min-w-[140px]">
              <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest mb-1">Total Invested</p>
              <p className="font-serif-title text-2xl font-bold text-amber-300">Rs. {totalSpent.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* NOTIFICATION MESSAGES */}
      {message && (
        <div
          className={`mb-6 p-4 rounded-2xl border flex items-center justify-between text-sm ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">
              {message.type === "success" ? "check_circle" : "error"}
            </span>
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* FILTER TABS */}
      <div className="flex flex-wrap items-center gap-2 mb-8 border-b border-slate-200/80 pb-4">
        {[
          { id: "all", label: "All Bookings", count: bookings.length },
          {
            id: "upcoming",
            label: "Upcoming & Active",
            count: bookings.filter((b) => b.status === "confirmed" || b.status === "pending" || b.status === "checked_in").length,
          },
          { id: "completed", label: "Completed", count: bookings.filter((b) => b.status === "checked_out").length },
          { id: "cancelled", label: "Cancelled", count: bookings.filter((b) => b.status === "cancelled").length },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as any)}
            className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
              filter === tab.id
                ? "bg-slate-900 text-white shadow-md"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] ${
                filter === tab.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* BOOKINGS LISTING */}
      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card rounded-3xl p-6 border border-slate-200/60 animate-pulse">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-48 h-36 bg-slate-200 rounded-2xl shrink-0" />
                <div className="flex-1 space-y-4">
                  <div className="h-6 bg-slate-200 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-200 rounded w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="glass-card rounded-[2rem] p-12 text-center border border-slate-200/70 max-w-2xl mx-auto my-8">
          <div className="w-24 h-24 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/10">
            <span className="material-symbols-outlined text-[48px]">calendar_month</span>
          </div>
          <h2 className="font-serif-title text-2xl md:text-3xl font-bold text-slate-900 mb-3">
            {filter === "all" ? "No Reservations Found" : `No ${filter} Bookings`}
          </h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-8 font-medium leading-relaxed">
            {filter === "all"
              ? "You haven't booked any luxury rooms yet. Experience world-class hospitality by booking your stay today."
              : `You have no bookings matching the "${filter}" filter.`}
          </p>
          <Link
            href="/rooms"
            className="btn-premium inline-flex items-center gap-3 bg-gradient-to-r from-emerald-500 to-teal-700 hover:from-emerald-400 hover:to-teal-600 text-white px-8 py-4 rounded-full font-bold text-sm shadow-xl shadow-emerald-500/30 transition-all"
          >
            <span className="material-symbols-filled text-[18px]">explore</span>
            Explore Rooms & Book Now
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredBookings.map((booking) => {
            const checkInDate = new Date(booking.checkIn)
            const checkOutDate = new Date(booking.checkOut)
            const nights = Math.max(
              1,
              Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))
            )
            const hotel = booking.room?.roomType?.hotel
            const roomType = booking.room?.roomType

            const canCancel = booking.status === "pending" || booking.status === "confirmed"

            return (
              <div
                key={booking.id}
                className="glass-card rounded-[2rem] overflow-hidden border border-slate-200/80 hover:border-emerald-300/60 card-shadow-soft transition-all duration-300"
              >
                <div className="flex flex-col lg:flex-row items-stretch">
                  {/* Hotel Image / Banner */}
                  <div className="relative w-full lg:w-72 h-56 lg:h-auto shrink-0 bg-slate-900 overflow-hidden">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 hover:scale-105"
                      style={{
                        backgroundImage: `url(${
                          roomType?.imageUrl || hotel?.imageUrl || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&fit=crop"
                        })`,
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-slate-950/40" />

                    <div className="absolute top-4 left-4">
                      <span className="inline-flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1.5 rounded-full border border-white/20">
                        <span className="material-symbols-outlined text-[14px]">confirmation_number</span>
                        ID: #{booking.id}
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 lg:hidden">
                      <p className="text-white font-bold text-lg leading-tight">{hotel?.name || "LuxeStay Resort"}</p>
                      <p className="text-white/80 text-xs">{hotel?.city || "Islamabad"}</p>
                    </div>
                  </div>

                  {/* Booking Details */}
                  <div className="flex-1 p-6 md:p-8 flex flex-col justify-between">
                    <div>
                      {/* Top Meta & Status */}
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div>
                          <p className="hidden lg:block text-xs font-bold text-emerald-700 tracking-wider uppercase mb-1">
                            {hotel?.city || "Luxury Destination"}
                          </p>
                          <h3 className="font-serif-title text-2xl font-bold text-slate-900 leading-tight">
                            {hotel?.name || "LuxeStay Hotel"}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase ${
                              booking.status === "confirmed"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : booking.status === "checked_in"
                                ? "bg-sky-100 text-sky-800 border border-sky-300"
                                : booking.status === "checked_out"
                                ? "bg-slate-100 text-slate-700 border border-slate-300"
                                : booking.status === "cancelled"
                                ? "bg-rose-100 text-rose-800 border border-rose-300"
                                : "bg-amber-100 text-amber-800 border border-amber-300"
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                booking.status === "confirmed"
                                  ? "bg-emerald-500"
                                  : booking.status === "checked_in"
                                  ? "bg-sky-500 animate-pulse"
                                  : booking.status === "cancelled"
                                  ? "bg-rose-500"
                                  : "bg-amber-500"
                              }`}
                            />
                            {booking.status.replace("_", " ")}
                          </span>
                        </div>
                      </div>

                      {/* Room & Dates Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 mb-4">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Room Reserved</p>
                          <p className="font-bold text-slate-900 text-base">
                            Room {booking.room?.roomNumber || "—"}
                          </p>
                          <p className="text-xs text-emerald-700 font-semibold">{roomType?.name || "Standard Room"}</p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Check-in / Check-out</p>
                          <p className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[16px] text-emerald-600">event</span>
                            {checkInDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </p>
                          <p className="text-xs text-slate-500 font-medium">
                            To {checkOutDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} ({nights} Night{nights > 1 ? "s" : ""})
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Guest & Payment</p>
                          {booking.guest && (
                            <p className="text-xs font-bold text-slate-900 mb-1">
                              {booking.guest.firstName} {booking.guest.lastName}
                            </p>
                          )}
                          <span
                            className={`inline-block text-xs font-bold px-2.5 py-1 rounded-md ${
                              booking.paymentStatus === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {booking.paymentStatus?.toUpperCase() || "UNPAID"}
                          </span>
                        </div>
                      </div>

                      {/* Guest Note & Recipient Info if present */}
                      {booking.guest?.preferences && (
                        <div className="mb-4 p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[16px] text-emerald-700">
                              {booking.guest.preferences.bookingFor === "someone_else" ? "group" : "person"}
                            </span>
                            <span className="font-bold text-emerald-900">
                              {booking.guest.preferences.bookingFor === "someone_else"
                                ? `Reserved on behalf of: ${booking.guest.firstName} ${booking.guest.lastName}`
                                : "Reserved for Self"}
                            </span>
                          </div>
                          {(booking.guest.preferences.bookingComment || booking.guest.preferences.notes) && (
                            <span className="text-emerald-800 italic">
                              "{booking.guest.preferences.bookingComment || booking.guest.preferences.notes}"
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Pricing & Actions Footer */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-slate-200/60">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Total Amount</p>
                        <p className="font-serif-title text-2xl font-bold text-emerald-800">
                          Rs. {booking.totalAmount.toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <Link
                          href={`/rooms`}
                          className="flex-1 sm:flex-initial text-center text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-5 py-2.5 rounded-full transition-all"
                        >
                          Explore More Rooms
                        </Link>

                        {canCancel && (
                          <button
                            onClick={() => handleCancelBooking(booking.id)}
                            disabled={cancellingId === booking.id}
                            className="flex-1 sm:flex-initial text-center text-xs font-bold text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 px-5 py-2.5 rounded-full transition-all disabled:opacity-50"
                          >
                            {cancellingId === booking.id ? "Cancelling..." : "Cancel Stay"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}