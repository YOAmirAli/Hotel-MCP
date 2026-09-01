"use client"

import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Suspense, useEffect, useState } from "react"
import WhatsAppButton from "@/components/WhatsAppButton"

interface BookingDetails {
  id: number
  guest: {
    firstName: string
    lastName: string
    email?: string
    phone?: string
    preferences?: any
  }
  room: {
    roomNumber: string
    roomType: {
      name: string
      hotel: {
        name: string
      }
    }
  }
  checkIn: string
  checkOut: string
  totalAmount: number
  status: string
}

function SuccessContent() {
  const searchParams = useSearchParams()
  const bookingId = searchParams.get("bookingId")
  const [bookingDetails, setBookingDetails] = useState<BookingDetails | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (bookingId) {
      fetch(`/api/bookings/${bookingId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setBookingDetails(data.data)
          }
        })
        .catch((error: unknown) => console.error('Error fetching booking:', error))
        .finally(() => setLoading(false))
    }
  }, [bookingId])

  // Use guest's phone number from booking, or fallback to a default
  const guestPhone = bookingDetails?.guest?.phone || ''

  // Format phone for WhatsApp (remove spaces, +, etc.)
  const formatPhoneForWhatsApp = (phone: string) => {
    if (!phone) return ''
    let cleaned = phone.replace(/\D/g, '')
    if (cleaned.startsWith('0')) {
      cleaned = '92' + cleaned.substring(1)
    }
    if (!cleaned.startsWith('92')) {
      cleaned = '92' + cleaned
    }
    return cleaned
  }

  const guestName = (bookingDetails?.guest?.firstName || '') + ' ' + (bookingDetails?.guest?.lastName || '')
  const hotelName = bookingDetails?.room?.roomType?.hotel?.name || 'LuxeStay'
  const roomName = bookingDetails?.room?.roomType?.name || 'Room'
  const checkIn = bookingDetails?.checkIn ? new Date(bookingDetails.checkIn).toLocaleDateString() : 'N/A'
  const checkOut = bookingDetails?.checkOut ? new Date(bookingDetails.checkOut).toLocaleDateString() : 'N/A'
  const total = bookingDetails?.totalAmount || 0
  
  const preferences = bookingDetails?.guest?.preferences as any
  const bookingFor = preferences?.bookingFor
  const bookingComment = preferences?.bookingComment || preferences?.notes
  const bookerName = preferences?.bookerName

  const whatsappMessage = `
🏨 *Booking Confirmation*

👤 Primary Guest: ${guestName.trim() || 'Guest'}
${bookerName ? `📝 Reserved By: ${bookerName}\n` : ''}${bookingComment ? `💬 Booking Note: ${bookingComment}\n` : ''}🏠 Hotel: ${hotelName}
🛏 Room: ${roomName}
📅 Check-in: ${checkIn}
📅 Check-out: ${checkOut}
💰 Total: Rs. ${total}

Booking ID: #${bookingId}

Thank you for choosing LuxeStay Sanctuary!
  `.trim()

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-10 text-center py-16">
      <div className="w-20 h-20 bg-emerald-100 text-emerald-600 flex items-center justify-center rounded-full mx-auto mb-6 shadow-md animate-bounce">
        <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>
          check_circle
        </span>
      </div>
      <h2 className="font-display-lg text-3xl md:text-4xl text-gray-900 font-bold mb-3">
        Reservation Confirmed! 🎉
      </h2>
      <p className="text-gray-600 mb-6 text-sm">
        Your luxury sanctuary awaits at <strong className="text-gray-900">{hotelName}</strong>.
        {bookingId && (
          <>
            <br />
            <span className="text-xs text-gray-500 font-medium mt-1 inline-block">
              Booking Reference: <strong className="text-emerald-700">#{bookingId}</strong>
            </span>
          </>
        )}
      </p>

      <div className="bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/70 border border-emerald-200 rounded-2xl p-6 mb-8 text-left shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
          <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600">receipt_long</span>
            <span>Reservation Details</span>
          </h3>
          {bookingFor && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">
                {bookingFor === "someone_else" ? "group" : "person"}
              </span>
              <span>{bookingFor === "someone_else" ? "Booked for Guest" : "Booking for Self"}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-xs text-gray-500 font-medium block">Primary Guest</span>
            <strong className="text-gray-900">{guestName.trim() || "Guest"}</strong>
          </div>
          <div>
            <span className="text-xs text-gray-500 font-medium block">Hotel & Suite</span>
            <strong className="text-gray-900">{roomName}</strong>
          </div>
          <div>
            <span className="text-xs text-gray-500 font-medium block">Check-In Date</span>
            <strong className="text-gray-900">{checkIn}</strong>
          </div>
          <div>
            <span className="text-xs text-gray-500 font-medium block">Check-Out Date</span>
            <strong className="text-gray-900">{checkOut}</strong>
          </div>
        </div>

        {bookerName && (
          <div className="pt-2 border-t border-emerald-100 text-xs text-gray-600">
            <span className="font-medium text-gray-500">Reserved By: </span>
            <strong className="text-gray-800">{bookerName}</strong>
          </div>
        )}

        {bookingComment && (
          <div className="pt-2 border-t border-emerald-100 text-xs">
            <span className="text-gray-500 font-bold block mb-1">Booking Note / Reason:</span>
            <p className="p-3 bg-white rounded-xl border border-emerald-200 text-gray-700 italic">
              "{bookingComment}"
            </p>
          </div>
        )}

        <div className="pt-3 border-t border-emerald-200 flex justify-between items-center">
          <span className="font-bold text-gray-700 text-sm">Total Surcharge & Rate</span>
          <strong className="text-emerald-700 text-lg font-extrabold">Rs. {total.toLocaleString()}</strong>
        </div>
      </div>

      {guestPhone ? (
        <WhatsAppButton
          phoneNumber={formatPhoneForWhatsApp(guestPhone)}
          message={whatsappMessage}
          className="w-full justify-center text-base py-4 rounded-xl shadow-lg hover:shadow-xl transition-all"
        >
          📱 Send Confirmation via WhatsApp
        </WhatsAppButton>
      ) : (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-gray-500 mb-4">
          No phone number provided for WhatsApp confirmation dispatch.
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
        {bookingId && (
          <Link
            href={`/booking/invoice/${bookingId}`}
            className="w-full sm:w-auto px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2"
          >
            <span>📥 Download PDF Invoice</span>
          </Link>
        )}
        <Link
          href="/my-bookings"
          className="w-full sm:w-auto px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-md"
        >
          View My Bookings
        </Link>
        <Link
          href="/"
          className="w-full sm:w-auto px-6 py-3 bg-slate-100 text-slate-700 hover:text-slate-900 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-slate-200 transition-all"
        >
          Back to Sanctuary Home
        </Link>
      </div>
    </div>
  )
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-gray-500">Loading reservation confirmation...</div>}>
      <SuccessContent />
    </Suspense>
  )
}