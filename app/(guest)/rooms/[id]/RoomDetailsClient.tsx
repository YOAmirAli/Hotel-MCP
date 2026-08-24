"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { formatPrice } from "@/lib/utils/currency"

interface RoomDetailsClientProps {
  roomId: number
  roomNumber: string
  roomTypeName: string
  hotelName: string
  basePrice: number
  checkIn: string
  checkOut: string
  guests: number
  totalPrice: number
  nights: number
}

export default function RoomDetailsClient({
  roomId,
  roomNumber,
  roomTypeName,
  hotelName,
  basePrice,
  checkIn,
  checkOut,
  guests,
  totalPrice,
  nights,
}: RoomDetailsClientProps) {
  const router = useRouter()
  const [phone, setPhone] = useState("")
  const [sending, setSending] = useState(false)
  const [sendSuccess, setSendSuccess] = useState("")
  const [sendError, setSendError] = useState("")
  const [roomCount, setRoomCount] = useState(1)
  const [userRole, setUserRole] = useState<string>("guest")

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]))
        if (payload && payload.role) {
          setUserRole(payload.role)
        }
      } catch {
        setUserRole("guest")
      }
    }
  }, [])

  const isExecutiveOrStaff = userRole === "admin" || userRole === "hotel_manager" || userRole === "staff"
  const calculatedTotal = isExecutiveOrStaff ? 0 : totalPrice * roomCount

  const handleBookNow = () => {
    const bookingUrl = `/booking?roomId=${roomId}&roomCount=${roomCount}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&price=${basePrice}&total=${calculatedTotal}&nights=${nights}&roomName=${encodeURIComponent(roomTypeName)}`

    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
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
          roomId,
          checkIn,
          checkOut,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setSendSuccess(`Room details successfully sent to ${phone}!`)
        setPhone("")
      } else {
        setSendError(data.error || "Failed to send room details")
      }
    } catch (err: any) {
      setSendError(err?.message || "Error sending room details")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-5 relative z-10">
      {/* Executive Staff Privilege Pill */}
      {isExecutiveOrStaff && (
        <div className="p-3.5 bg-gradient-to-r from-amber-500/20 to-emerald-500/20 border border-amber-400/40 rounded-2xl flex items-center gap-2.5">
          <span className="text-xl">👑</span>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-amber-900">Executive Staff Privilege</p>
            <p className="text-[11px] text-emerald-800 font-semibold">100% Free Booking (PKR 0 Total) for {userRole.replace('_', ' ')}</p>
          </div>
        </div>
      )}

      {/* Room Quantity Selector */}
      <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Rooms to Reserve
            </label>
            <p className="text-[11px] text-slate-400">Select desired unit quantity</p>
          </div>

          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setRoomCount(Math.max(1, roomCount - 1))}
              disabled={roomCount <= 1}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 font-bold text-sm text-slate-700 flex items-center justify-center transition-all cursor-pointer"
            >
              -
            </button>
            <span className="w-8 text-center font-bold text-sm text-slate-900">{roomCount}</span>
            <button
              type="button"
              onClick={() => setRoomCount(roomCount + 1)}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-700 flex items-center justify-center transition-all cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Estimated Total ({roomCount} {roomCount === 1 ? 'Room' : 'Rooms'}):</span>
          <span className="font-bold font-serif-title text-base text-emerald-700">
            {isExecutiveOrStaff ? 'PKR 0 (Complimentary)' : formatPrice(calculatedTotal)}
          </span>
        </div>
      </div>

      {/* Book Now Primary Button */}
      <button
        onClick={handleBookNow}
        className="btn-premium w-full bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:via-emerald-500 hover:to-teal-500 text-white py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-300 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.5)] hover:shadow-[0_20px_44px_-10px_rgba(16,185,129,0.65)] hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2.5 animate-gradient-shift relative overflow-hidden group cursor-pointer"
      >
        <span className="relative z-10 inline-flex items-center gap-2.5">
          <span className="material-symbols-filled text-lg">calendar_month</span>
          <span>{isExecutiveOrStaff ? 'Reserve Free (PKR 0)' : 'Proceed to Reserve'}</span>
          <span className="material-symbols-outlined text-xl transition-transform duration-300 group-hover:translate-x-1">arrow_forward</span>
        </span>
      </button>

      {/* Trust Badges */}
      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col items-center gap-1.5 text-center p-2.5 rounded-xl bg-slate-50/80 border border-slate-100/80">
          <span className="material-symbols-filled text-emerald-500 text-[20px]">lock</span>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Secure</span>
        </div>
        <div className="flex flex-col items-center gap-1.5 text-center p-2.5 rounded-xl bg-slate-50/80 border border-slate-100/80">
          <span className="material-symbols-filled text-amber-500 text-[20px]">currency_exchange</span>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Flexible</span>
        </div>
        <div className="flex flex-col items-center gap-1.5 text-center p-2.5 rounded-xl bg-slate-50/80 border border-slate-100/80">
          <span className="material-symbols-filled text-blue-500 text-[20px]">support_agent</span>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">24/7</span>
        </div>
      </div>

      {/* Send Room Details to Phone Form */}
      <div className="pt-5 border-t border-slate-100/80 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-50 flex items-center justify-center shadow-sm animate-float">
            <span className="material-symbols-filled text-emerald-600 text-xl">smartphone</span>
          </div>
          <div className="space-y-0.5">
            <h4 className="text-sm font-black text-gradient-dark">Get Room Info via Phone</h4>
            <p className="text-[11px] text-slate-400 font-semibold">SMS + WhatsApp · Instant Delivery</p>
          </div>
        </div>

        {sendSuccess && (
          <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 text-xs rounded-2xl border border-emerald-200/80 flex items-center gap-3 font-bold shadow-sm animate-fade-in-scale">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="material-symbols-filled text-base">check</span>
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-emerald-600 mb-0.5">Success!</p>
              <p className="text-emerald-800 font-semibold">{sendSuccess}</p>
            </div>
          </div>
        )}

        {sendError && (
          <div className="p-4 bg-gradient-to-r from-rose-50 to-red-50 text-rose-700 text-xs rounded-2xl border border-rose-200/80 flex items-center gap-3 font-bold shadow-sm animate-fade-in-scale">
            <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="material-symbols-filled text-base">error</span>
            </div>
            <div className="flex-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-rose-600 mb-0.5">Notice</p>
              <p className="text-rose-800 font-semibold">{sendError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSendToPhone} className="space-y-3">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +92 346 5723593"
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
          >
            {sending ? "Sending..." : "Send to My Phone"}
          </button>
        </form>
      </div>
    </div>
  )
}
