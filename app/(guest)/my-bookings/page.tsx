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
        hasDining?: boolean
      }
    }
  }
}

export default function MyBookingsPage() {
  const router = useRouter()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "upcoming" | "completed" | "cancelled">("all")
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [userName, setUserName] = useState("")

  // Feedback Review Modal State
  const [feedbackBooking, setFeedbackBooking] = useState<Booking | null>(null)
  const [rating, setRating] = useState<number>(5)
  const [comment, setComment] = useState<string>("")
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false)
  const [submittedFeedbackBookings, setSubmittedFeedbackBookings] = useState<Set<number>>(new Set())

  // Mandatory Cancellation Reason Modal State
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<Booking | null>(null)
  const [cancellationReason, setCancellationReason] = useState("")
  const [submittingCancel, setSubmittingCancel] = useState(false)

  // Add-on Services Modal State
  const [serviceBooking, setServiceBooking] = useState<Booking | null>(null)
  const [selectedServiceName, setSelectedServiceName] = useState("Signature Buffet Breakfast")
  const [selectedServicePrice, setSelectedServicePrice] = useState(3500)
  const [customServiceName, setCustomServiceName] = useState("")
  const [customServicePrice, setCustomServicePrice] = useState("")
  const [submittingService, setSubmittingService] = useState(false)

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

  const handleConfirmCancelBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedBookingForCancel || !cancellationReason.trim()) return

    const bookingId = selectedBookingForCancel.id
    setSubmittingCancel(true)
    setMessage(null)

    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ cancellationReason: cancellationReason.trim() }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setMessage({ type: "success", text: data.message || "Reservation cancelled successfully." })
        setSelectedBookingForCancel(null)
        setCancellationReason("")
        await fetchBookings()
      } else {
        setMessage({ type: "error", text: data.error || "Failed to cancel booking." })
      }
    } catch {
      setMessage({ type: "error", text: "Network error occurred while cancelling booking." })
    } finally {
      setSubmittingCancel(false)
    }
  }

  const handleAddExtraService = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!serviceBooking) return

    const name = selectedServiceName === "custom" ? customServiceName.trim() : selectedServiceName
    const price = selectedServiceName === "custom" ? Number(customServicePrice) : selectedServicePrice

    if (!name || price <= 0) {
      setMessage({ type: "error", text: "Please enter a valid service name and price." })
      return
    }

    setSubmittingService(true)
    setMessage(null)

    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`/api/user/bookings/${serviceBooking.id}/services`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ serviceName: name, price }),
      })
      const data = await res.json()

      if (res.ok && data.success) {
        setMessage({ type: "success", text: data.message || `Service "${name}" added! Stay total updated.` })
        setServiceBooking(null)
        setCustomServiceName("")
        setCustomServicePrice("")
        await fetchBookings()
      } else {
        setMessage({ type: "error", text: data.error || "Failed to add service." })
      }
    } catch {
      setMessage({ type: "error", text: "Error adding service to stay." })
    } finally {
      setSubmittingService(false)
    }
  }

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!feedbackBooking || !comment.trim()) return

    setSubmittingFeedback(true)
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("/api/user/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          hotelId: feedbackBooking.room.roomType.hotel.id,
          rating,
          comment: comment.trim(),
        }),
      })
      const data = await res.json()

      if (data.success) {
        setMessage({ type: "success", text: "Thank you! Your property review and rating have been submitted successfully." })
        setSubmittedFeedbackBookings((prev) => new Set(prev).add(feedbackBooking.id))
        setFeedbackBooking(null)
        setComment("")
        setRating(5)
      } else {
        setMessage({ type: "error", text: data.error || "Failed to submit review." })
      }
    } catch {
      setMessage({ type: "error", text: "Error submitting feedback." })
    } finally {
      setSubmittingFeedback(false)
    }
  }

  const filteredBookings = bookings.filter((b) => {
    if (filter === "upcoming") return b.status === "confirmed" || b.status === "pending" || b.status === "checked_in"
    if (filter === "completed") return b.status === "checked_out" || b.status === "completed"
    if (filter === "cancelled") return b.status === "cancelled"
    return true
  })

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-16 px-4 md:px-8 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* HEADER BANNER */}
        <div className="mb-8 p-8 rounded-[2.5rem] bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-400/20 mb-3 inline-block">
              Guest Reservations
            </span>
            <h1 className="font-serif-title text-3xl md:text-4xl font-bold tracking-tight text-white mb-2">
              My Reservations & Stay History
            </h1>
            <p className="text-slate-300 text-sm max-w-lg font-normal">
              Welcome back, <strong className="text-white font-bold">{userName}</strong>! Review your luxury room reservations, add extra services, or leave property feedback.
            </p>
          </div>

          <Link
            href="/rooms"
            className="relative z-10 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-full shadow-lg transition-all self-start md:self-center shrink-0"
          >
            + Book Another Suite
          </Link>
        </div>

        {/* NOTIFICATION MESSAGE */}
        {message && (
          <div
            className={`p-4 rounded-2xl mb-6 text-sm font-semibold flex items-center justify-between border ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                : "bg-rose-50 text-rose-800 border-rose-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <span>{message.type === "success" ? "✓" : "⚠️"}</span>
              <span>{message.text}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-600 font-bold">
              ✕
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
              count: bookings.filter((b) => ["confirmed", "pending", "checked_in"].includes(b.status)).length,
            },
            { id: "completed", label: "Completed Stays", count: bookings.filter((b) => ["completed", "checked_out"].includes(b.status)).length },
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
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-12 text-center border border-slate-200/70 max-w-2xl mx-auto my-8 space-y-4">
            <h2 className="font-serif-title text-2xl font-bold text-slate-900">
              {filter === "all" ? "No Reservations Found" : `No ${filter} Bookings`}
            </h2>
            <p className="text-slate-500 text-sm">
              You currently have no room reservations matching this filter.
            </p>
            <Link
              href="/rooms"
              className="inline-block px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-md"
            >
              Explore Available Rooms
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
              const isCompleted = booking.status === "completed" || booking.status === "checked_out"
              const canCancel = booking.status === "pending" || booking.status === "confirmed" || booking.status === "checked_in"
              const hasFeedback = submittedFeedbackBookings.has(booking.id)
              const servicesList = (booking.guest?.preferences as any)?.services || []

              return (
                <div
                  key={booking.id}
                  className="bg-white rounded-[2rem] overflow-hidden border border-slate-200/80 hover:border-emerald-300 shadow-sm transition-all"
                >
                  <div className="flex flex-col lg:flex-row items-stretch">
                    {/* Hotel Image */}
                    <div className="relative w-full lg:w-72 h-52 lg:h-auto shrink-0 bg-slate-900 overflow-hidden">
                      <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{
                          backgroundImage: `url(${
                            roomType?.imageUrl || hotel?.imageUrl || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&fit=crop"
                          })`,
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-slate-950/40" />

                      <div className="absolute top-4 left-4">
                        <span className="bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1 rounded-full border border-white/20">
                          ID: #{booking.id}
                        </span>
                      </div>
                    </div>

                    {/* Booking Details */}
                    <div className="flex-1 p-6 md:p-8 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                          <div>
                            <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">
                              {hotel?.city || "Pakistan"}
                            </p>
                            <h3 className="font-serif-title text-2xl font-bold text-slate-900">
                              {hotel?.name || "LuxeStay Hotel"}
                            </h3>
                          </div>

                          <span
                            className={`px-4 py-1.5 rounded-full text-xs font-extrabold tracking-wide uppercase ${
                              isCompleted
                                ? "bg-emerald-100 text-emerald-900 border border-emerald-200"
                                : booking.status === "cancelled"
                                ? "bg-rose-100 text-rose-800 border border-rose-200"
                                : "bg-sky-100 text-sky-900 border border-sky-200"
                            }`}
                          >
                            {booking.status.replace("_", " ")}
                          </span>
                        </div>

                        {/* Room & Dates Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 mb-4 text-xs">
                          <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Room Reserved</p>
                            <p className="font-bold text-slate-900 text-sm">
                              Room #{booking.room?.roomNumber || "—"}
                            </p>
                            <p className="text-xs text-emerald-700 font-bold">{roomType?.name || "Suite"}</p>
                          </div>

                          <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Stay Period</p>
                            <p className="font-bold text-slate-900 text-xs">
                              {checkInDate.toLocaleDateString()} ➔ {checkOutDate.toLocaleDateString()}
                            </p>
                            <p className="text-xs text-slate-500 font-medium">{nights} Night{nights > 1 ? "s" : ""}</p>
                          </div>

                          <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Payment Status</p>
                            <span
                              className={`inline-block text-xs font-bold px-2.5 py-1 rounded-md ${
                                booking.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {booking.paymentStatus?.toUpperCase() || "UNPAID"}
                            </span>
                          </div>
                        </div>

                        {/* ADDED SERVICES BADGES */}
                        {Array.isArray(servicesList) && servicesList.length > 0 && (
                          <div className="mb-4 p-3 bg-amber-50/70 rounded-xl border border-amber-200 text-xs">
                            <span className="font-bold text-amber-950 block mb-1">Add-on Services Included:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {servicesList.map((s: any, idx: number) => (
                                <span key={idx} className="px-2.5 py-1 bg-white text-amber-900 font-bold rounded-lg border border-amber-300 text-[11px]">
                                  ✨ {s.name} (+PKR {Number(s.price).toLocaleString()})
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Pricing & Action Buttons */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Total Stay Amount</p>
                          <p className="font-serif-title text-2xl font-black text-emerald-800">
                            PKR {booking.totalAmount.toLocaleString()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                          {/* DOWNLOAD PDF INVOICE BUTTON */}
                          <Link
                            href={`/booking/invoice/${booking.id}`}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>📥 Download PDF Invoice</span>
                          </Link>

                          {/* ADD EXTRA SERVICES BUTTON */}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                setServiceBooking(booking)
                                setSelectedServiceName("Signature Buffet Breakfast")
                                setSelectedServicePrice(3500)
                              }}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1"
                            >
                              <span>➕ Add Extra Services</span>
                            </button>
                          )}

                          {/* IN-ROOM DINING BUTTON IF HOTEL HAS DINING */}
                          {canCancel && hotel?.hasDining && (
                            <Link
                              href={`/dashboard?hotelId=${hotel.id}`}
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                            >
                              <span>🍔 Order In-Room Food</span>
                            </Link>
                          )}

                          {/* LEAVE REVIEW BUTTON FOR COMPLETED STAYS */}
                          {isCompleted && (
                            <button
                              type="button"
                              onClick={() => {
                                setFeedbackBooking(booking)
                                setRating(5)
                                setComment("")
                              }}
                              disabled={hasFeedback}
                              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all shadow-sm ${
                                hasFeedback
                                  ? "bg-emerald-100 text-emerald-900 border border-emerald-200 opacity-80 cursor-default"
                                  : "bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
                              }`}
                            >
                              {hasFeedback ? "✓ Review Submitted" : "⭐ Leave Property Review"}
                            </button>
                          )}

                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBookingForCancel(booking)
                                setCancellationReason("")
                              }}
                              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-full text-xs font-bold transition-all cursor-pointer"
                            >
                              Cancel Stay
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

      {/* ADD EXTRA SERVICES MODAL */}
      {serviceBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in font-sans">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-5 text-slate-900">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Stay Add-on Services
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Add Services to Booking #{serviceBooking.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setServiceBooking(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddExtraService} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Select Available Hotel Add-on Service *
                </label>
                <div className="space-y-2">
                  {[
                    { name: "Signature Buffet Breakfast", price: 3500, desc: "Daily gourmet breakfast buffet in executive dining room" },
                    { name: "VIP Airport Chauffeur Transfer", price: 5000, desc: "Private VIP luxury chauffeur pickup / drop-off" },
                    { name: "Guaranteed Late Check-out (4:00 PM)", price: 4000, desc: "Extend your room stay until 4:00 PM on check-out day" },
                    { name: "Executive Laundry & Pressing Package", price: 2500, desc: "Express pressing & laundry service (up to 4 items daily)" },
                    { name: "Welcome Fruit Basket & Refreshments", price: 1800, desc: "Fresh seasonal fruit basket & sparkling beverages" },
                  ].map((srv) => (
                    <div
                      key={srv.name}
                      onClick={() => {
                        setSelectedServiceName(srv.name)
                        setSelectedServicePrice(srv.price)
                      }}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                        selectedServiceName === srv.name
                          ? "bg-emerald-50 border-emerald-500 shadow-sm"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div>
                        <p className="font-bold text-slate-900 text-xs">{srv.name}</p>
                        <p className="text-[11px] text-slate-500">{srv.desc}</p>
                      </div>
                      <span className="font-black text-emerald-700 text-xs shrink-0 ml-2">
                        +PKR {srv.price.toLocaleString()}
                      </span>
                    </div>
                  ))}

                  <div
                    onClick={() => setSelectedServiceName("custom")}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                      selectedServiceName === "custom"
                        ? "bg-emerald-50 border-emerald-500 shadow-sm"
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <div>
                      <p className="font-bold text-slate-900 text-xs">✨ Custom Add-on Service</p>
                      <p className="text-[11px] text-slate-500">Specify custom service request & amount</p>
                    </div>
                    <span className="font-bold text-emerald-700 text-xs shrink-0 ml-2">Custom</span>
                  </div>
                </div>
              </div>

              {selectedServiceName === "custom" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-bold text-slate-800 uppercase tracking-wider mb-1">Service Name *</label>
                    <input
                      type="text"
                      required
                      value={customServiceName}
                      onChange={(e) => setCustomServiceName(e.target.value)}
                      placeholder="e.g. Extra Bed / Spa Package"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 uppercase tracking-wider mb-1">Amount (PKR) *</label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={customServicePrice}
                      onChange={(e) => setCustomServicePrice(e.target.value)}
                      placeholder="e.g. 2500"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="p-3 bg-slate-100 rounded-xl flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600">New Stay Total will become:</span>
                <span className="text-emerald-800 text-sm">
                  PKR {(serviceBooking.totalAmount + (selectedServiceName === "custom" ? Number(customServicePrice || 0) : selectedServicePrice)).toLocaleString()}
                </span>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setServiceBooking(null)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingService}
                  className="w-1/2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submittingService ? "Adding..." : "Confirm & Add Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANDATORY CANCELLATION REASON MODAL WITH 70% REFUND POLICY */}
      {selectedBookingForCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in font-sans">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-5 text-slate-900">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  Reservation Cancellation
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Cancel Booking #{selectedBookingForCancel.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingForCancel(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* CANCELLATION POLICY BREAKDOWN NOTICE */}
            <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-300 text-xs space-y-2 text-amber-950">
              <div className="flex items-center gap-2 font-bold text-amber-900 uppercase tracking-wider text-[11px]">
                <span>ℹ️ Cancellation & Refund Policy</span>
              </div>
              <p className="leading-relaxed">
                • <strong>More than 1 hour before check-in</strong>: Eligible for a <strong>100% Full Refund</strong> (PKR {selectedBookingForCancel.totalAmount.toLocaleString()}).<br />
                • <strong>Within 1 hour of check-in</strong>: Eligible for a <strong>70% Refund</strong> (30% cancellation fee applies: PKR {Math.round((selectedBookingForCancel.totalAmount * 70) / 100).toLocaleString()} refund).
              </p>
            </div>

            <form onSubmit={handleConfirmCancelBooking} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 uppercase tracking-wider mb-1">
                  Reason for Cancellation *
                </label>
                <textarea
                  required
                  rows={3}
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="Please state why you need to cancel this reservation (e.g. Schedule change, Emergency, Flight delay)..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedBookingForCancel(null)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Keep Reservation
                </button>
                <button
                  type="submit"
                  disabled={submittingCancel}
                  className="w-1/2 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submittingCancel ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FEEDBACK REVIEW MODAL */}
      {feedbackBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                  Guest Feedback & Review
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Rate Stay at {feedbackBooking.room.roomType.hotel.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackBooking(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-2">Overall Rating (1 to 5 Stars) *</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-2xl transition-transform hover:scale-125 ${
                        star <= rating ? "text-amber-400" : "text-slate-300"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="ml-2 font-bold text-slate-900 text-sm">{rating} / 5 Stars</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Your Review & Comments *</label>
                <textarea
                  placeholder="Share your experience regarding room cleanliness, service, hospitality, or amenities..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFeedbackBooking(null)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="w-1/2 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md"
                >
                  {submittingFeedback ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}