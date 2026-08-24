"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { formatPrice } from "@/lib/utils/currency"

interface RoomCardProps {
  id: number
  roomNumber: string
  floor: number
  roomType: {
    id: number
    name: string
    description: string
    basePrice: number
    capacity: number
    amenities: string[]
    imageUrl: string | null
    hotel: {
      id: number
      name: string
      city?: string
    }
  }
  checkIn: string
  checkOut: string
  guests: number
  pricePerNight: number
  totalPrice: number
  nights: number
}

export default function RoomCard({
  id,
  roomNumber,
  floor,
  roomType,
  checkIn,
  checkOut,
  guests,
  pricePerNight,
  totalPrice,
  nights,
}: RoomCardProps) {
  const router = useRouter()
  const [showPhoneModal, setShowPhoneModal] = useState(false)
  const [phone, setPhone] = useState("")
  const [sending, setSending] = useState(false)
  const [sendSuccess, setSendSuccess] = useState("")
  const [sendError, setSendError] = useState("")

  const handleBookClick = () => {
    const bookingUrl = `/booking?roomId=${id}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&price=${pricePerNight}&total=${totalPrice}&nights=${nights}&roomName=${encodeURIComponent(roomType.name)}`
    
    const token = typeof window !== 'undefined' ? localStorage.getItem("token") : null
    if (!token) {
      router.push(`/auth/login?redirect=${encodeURIComponent(bookingUrl)}`)
    } else {
      router.push(bookingUrl)
    }
  }

  const handleSendToPhone = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone || !phone.trim()) {
      setSendError("Please enter your phone number")
      return
    }

    setSending(true)
    setSendError("")
    setSendSuccess("")

    try {
      const res = await fetch("/api/notifications/send-room-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          roomId: id,
          checkIn,
          checkOut,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setSendSuccess(`Room details sent to ${phone}!`)
        setTimeout(() => {
          setShowPhoneModal(false)
          setSendSuccess("")
          setPhone("")
        }, 2500)
      } else {
        setSendError(data.error || "Failed to send room details")
      }
    } catch (err: any) {
      setSendError(err?.message || "Error sending notification")
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className="group glass-card border border-white/80 rounded-[1.75rem] overflow-hidden card-shadow-soft hover:card-shadow-strong hover:-translate-y-2 transition-all duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between relative noise-overlay border-gradient-emerald">
        <div>
          {/* Card Media Container */}
          <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 image-frame-premium">
            <div
              className="w-full h-full bg-cover bg-center transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 cursor-pointer animate-slow-zoom"
              onClick={() => router.push(`/rooms/${id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`)}
              style={{
                backgroundImage: roomType.imageUrl
                  ? `url(${roomType.imageUrl})`
                  : `url('https://picsum.photos/seed/${roomType.name.replace(/\s/g, '')}${id}/1000/750')`,
              }}
            />

            {/* Badges */}
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2 z-10">
              <span className="glass-card-dark backdrop-blur-xl text-emerald-300 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider shadow-[0_8px_24px_-8px_rgba(0,0,0,0.3)] border border-emerald-400/25 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]"></span>
                <span>Available</span>
              </span>
            </div>

            {/* Rating Badge */}
            <div className="absolute top-4 right-4 flex flex-col items-end gap-2 z-10">
              <div className="glass-card-dark backdrop-blur-xl text-white px-3 py-1.5 rounded-full text-[11px] font-black shadow-[0_8px_24px_-8px_rgba(0,0,0,0.3)] border border-white/10 inline-flex items-center gap-1.5">
                <span className="material-symbols-filled text-amber-400 text-[14px]">grade</span>
                <span className="text-white">4.9</span>
              </div>
              {/* Quick Action Overlay Button */}
              <button
                onClick={() => setShowPhoneModal(true)}
                className="glass-card-dark hover:bg-white/20 text-white hover:text-emerald-300 p-3 rounded-2xl shadow-[0_8px_24px_-8px_rgba(0,0,0,0.3)] backdrop-blur-xl transition-all duration-300 hover:scale-110 hover:-rotate-3 flex items-center justify-center border border-white/10 group/sms"
                title="Send room details to your phone via SMS/WhatsApp"
              >
                <span className="material-symbols-filled text-[20px] group-hover/sms:scale-110 transition-transform duration-300">sms</span>
              </button>
            </div>

            {/* Overlay CTA on hover */}
            <div className="absolute bottom-0 left-0 right-0 p-5 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-500 z-10">
              <button
                onClick={() => router.push(`/rooms/${id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`)}
                className="w-full bg-white/95 hover:bg-white text-slate-900 py-3.5 rounded-2xl text-sm font-black uppercase tracking-wider shadow-[0_20px_50px_-12px_rgba(0,0,0,0.4)] flex items-center justify-center gap-2 backdrop-blur-xl border border-white/30 transition-all duration-300 hover:-translate-y-0.5"
              >
                <span className="material-symbols-filled text-lg">visibility</span>
                <span>View Room Details</span>
              </button>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 space-y-4 relative z-10">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-emerald-700 bg-gradient-to-r from-emerald-50 to-teal-50 px-3 py-1 rounded-xl border border-emerald-200/60 inline-flex items-center gap-1 shadow-sm">
                  <span className="material-symbols-filled text-[12px] text-emerald-500">hotel</span>
                  {roomType.hotel.name}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-bold">
                  <span className="material-symbols-filled text-[13px] text-slate-300">confirmation_number</span>
                  #{roomNumber} • Fl.{floor}
                </span>
              </div>

              <h3 
                onClick={() => router.push(`/rooms/${id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`)}
                className="text-xl md:text-2xl font-black font-serif-title text-gradient-dark hover:text-gradient-emerald transition-all duration-300 cursor-pointer line-clamp-1 tracking-tight"
              >
                {roomType.name}
              </h3>
            </div>

            {/* Price section */}
            <div className="flex items-end justify-between border-y border-slate-100/80 py-4 bg-gradient-to-r from-transparent via-slate-50/50 to-transparent -mx-6 px-6 my-2">
              <div className="space-y-0.5">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl md:text-4xl font-black text-gradient-emerald tracking-tight">{formatPrice(pricePerNight)}</span>
                  <span className="text-sm text-slate-400 font-bold uppercase">/night</span>
                </div>
                {nights > 1 && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 font-bold bg-white px-2 py-0.5 rounded-lg shadow-sm border border-slate-100">
                      {formatPrice(totalPrice)} total
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      ({nights} {nights === 1 ? 'night' : 'nights'})
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-0.5">
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className="material-symbols-filled text-amber-400 text-[14px]">star</span>
                  ))}
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Exceptional</span>
              </div>
            </div>

            {/* Amenities Preview Chips */}
            <div className="flex flex-wrap gap-2">
              {roomType.amenities?.slice(0, 3).map((amenity, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5 bg-gradient-to-r from-slate-50 to-white text-slate-700 text-[11px] px-3 py-1.5 rounded-xl font-bold border border-slate-200/70 shadow-inner-premium transition-all duration-300 hover:border-emerald-300 hover:bg-emerald-50/50">
                  <span className="material-symbols-filled text-[13px] text-emerald-500">check_circle</span>
                  <span>{amenity}</span>
                </span>
              ))}
              {roomType.amenities && roomType.amenities.length > 3 && (
                <span className="inline-flex items-center text-[11px] text-slate-400 px-2 font-black bg-slate-100/80 px-3 py-1.5 rounded-xl border border-slate-200/50">
                  +{roomType.amenities.length - 3} more
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Card Footer Actions */}
        <div className="p-6 pt-2 space-y-3 relative z-10">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setShowPhoneModal(true)}
              className="group/btn w-full bg-gradient-to-r from-slate-50 to-white hover:from-emerald-50 hover:to-teal-50 text-slate-700 hover:text-emerald-700 border-2 border-slate-200/70 hover:border-emerald-300 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1.5 hover:-translate-y-0.5 shadow-inner-premium hover:shadow-sm"
            >
              <span className="material-symbols-filled text-[16px] text-emerald-500 group-hover/btn:scale-110 transition-transform duration-300">sms</span>
              <span>SMS Me</span>
            </button>
            <button
              onClick={() => router.push(`/rooms/${id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`)}
              className="group/btn w-full bg-gradient-to-r from-slate-50 to-white hover:from-blue-50 hover:to-indigo-50 text-slate-700 hover:text-blue-700 border-2 border-slate-200/70 hover:border-blue-300 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1.5 hover:-translate-y-0.5 shadow-inner-premium hover:shadow-sm"
            >
              <span className="material-symbols-filled text-[16px] text-blue-500 group-hover/btn:scale-110 transition-transform duration-300">info</span>
              <span>Details</span>
            </button>
          </div>
          <button
            onClick={handleBookClick}
            className="btn-premium w-full bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:via-emerald-500 hover:to-teal-500 text-white py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-300 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.55)] hover:shadow-[0_22px_50px_-10px_rgba(16,185,129,0.7)] hover:-translate-y-1 active:translate-y-0 flex items-center justify-center gap-2.5 animate-gradient-shift relative overflow-hidden group"
          >
            <span className="material-symbols-filled text-lg relative z-10 group-hover:scale-110 transition-transform duration-300">calendar_month</span>
            <span className="relative z-10">Reserve Now</span>
            <span className="material-symbols-outlined text-lg relative z-10 transition-transform duration-300 group-hover:translate-x-1">arrow_forward</span>
          </button>
        </div>
      </div>

      {/* Send Room Details to Phone Modal */}
      {showPhoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xl animate-fade-in-scale">
          <div className="glass-card rounded-[2rem] max-w-md w-full p-8 card-shadow-strong relative border border-white/80 noise-overlay gold-emerald-dual border-gradient-emerald">
            <button
              onClick={() => setShowPhoneModal(false)}
              className="absolute top-5 right-5 w-10 h-10 rounded-2xl bg-slate-100/80 hover:bg-rose-100 text-slate-500 hover:text-rose-600 transition-all duration-300 flex items-center justify-center border border-slate-200/70 hover:border-rose-200 hover:-rotate-90"
            >
              <span className="material-symbols-filled text-xl">close</span>
            </button>

            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-float">
                <span className="material-symbols-filled text-2xl">smartphone</span>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-2xl font-black font-serif-title text-gradient-dark">Send Room Info</h3>
                <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
                  <span className="material-symbols-filled text-[14px] text-emerald-500">location_on</span>
                  {roomType.name} • {roomType.hotel.name}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-6 font-medium bg-gradient-to-r from-slate-50 to-white rounded-2xl p-4 border border-slate-100 shadow-inner-premium">
              <span className="material-symbols-filled text-[16px] text-emerald-500 mr-1 align-middle">info</span>
              Enter your mobile number to receive <span className="font-bold text-slate-800">complete room specifications</span>, check-in dates, pricing breakdown, and a <span className="font-bold text-emerald-700">direct reservation link</span> via SMS + WhatsApp.
            </p>

            {sendSuccess && (
              <div className="mb-5 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 text-sm rounded-2xl border border-emerald-200/80 flex items-center gap-3 font-bold shadow-sm animate-fade-in-scale">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm animate-pulse">
                  <span className="material-symbols-filled text-xl">check</span>
                </div>
                <div className="flex-1">
                  <p className="text-[11px] font-black uppercase tracking-wider text-emerald-600 mb-0.5">Delivered Successfully</p>
                  <p className="text-emerald-800 font-semibold">{sendSuccess}</p>
                </div>
              </div>
            )}

            {sendError && (
              <div className="mb-5 p-4 bg-gradient-to-r from-rose-50 to-red-50 text-rose-700 text-sm rounded-2xl border border-rose-200/80 flex items-center gap-3 font-bold shadow-sm animate-fade-in-scale">
                <div className="w-10 h-10 rounded-2xl bg-rose-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <span className="material-symbols-filled text-xl">error</span>
                </div>
                <div className="flex-1">
                  <p className="text-[11px] font-black uppercase tracking-wider text-rose-600 mb-0.5">Please Try Again</p>
                  <p className="text-rose-800 font-semibold">{sendError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSendToPhone} className="space-y-5">
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-black text-slate-700 uppercase tracking-wider mb-2.5">
                  <span className="material-symbols-filled text-[14px] text-emerald-500">phone_iphone</span>
                  Mobile Number (WhatsApp / SMS)
                </label>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 rounded-2xl opacity-0 group-focus-within:opacity-20 blur-xl transition-opacity duration-300 pointer-events-none"></div>
                  <div className="relative flex items-stretch bg-gradient-to-r from-slate-50 to-white rounded-2xl border-2 border-slate-200/70 focus-within:border-emerald-400 transition-all duration-300 overflow-hidden shadow-inner-premium">
                    <div className="pl-4 pr-2 flex items-center gap-2">
                      <span className="material-symbols-filled text-[20px] text-emerald-500">call</span>
                    </div>
                    <input
                      type="tel"
                      placeholder="03465723593 or +923465723593"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="flex-1 py-3.5 pr-4 bg-transparent text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none"
                      autoFocus
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhoneModal(false)}
                  className="w-2/5 py-3.5 border-2 border-slate-200/70 bg-gradient-to-r from-slate-50 to-white text-slate-700 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 hover:border-slate-300 hover:-translate-y-0.5 shadow-inner-premium flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="btn-premium w-3/5 py-3.5 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:via-emerald-500 hover:to-teal-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.55)] hover:shadow-[0_22px_50px_-10px_rgba(16,185,129,0.7)] hover:-translate-y-0.5 animate-gradient-shift relative overflow-hidden"
                >
                  {sending ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin relative z-10"></span>
                      <span className="relative z-10">Sending...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-filled text-lg relative z-10">send</span>
                      <span className="relative z-10">Send Details</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}