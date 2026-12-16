"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { loadStripe } from "@stripe/stripe-js"
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js"
import { pricingEngine } from "@/lib/pricing"
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo-accounts"
import { formatPrice } from "@/lib/utils/currency"

// Only initialize Stripe if publishable key exists
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null

function StripeCardInput({ onStripeReady }: { onStripeReady: (stripe: any, elements: any) => void }) {
  const stripe = useStripe()
  const elements = useElements()

  // Expose stripe/elements to parent if needed
  if (stripe && elements) {
    onStripeReady(stripe, elements)
  }

  return (
    <div className="p-4 border border-gray-300 rounded-lg">
      <CardElement
        options={{
          style: {
            base: {
              fontSize: "16px",
              color: "#1a1a1a",
              "::placeholder": { color: "#999" },
            },
          },
        }}
      />
    </div>
  )
}

function ServiceCheckbox({
  label,
  desc,
  price,
  checked,
  onChange,
  isFree,
}: {
  label: string
  desc: string
  price: string
  checked: boolean
  onChange: (checked: boolean) => void
  isFree?: boolean
}) {
  return (
    <label className="flex items-center justify-between p-6 border border-gray-200 rounded-2xl hover:bg-gray-50 transition-colors cursor-pointer group">
      <div className="flex gap-4 items-center">
        <div className="w-12 h-12 flex items-center justify-center bg-emerald-100 rounded-2xl text-emerald-700">
          <span className="material-symbols-outlined">restaurant</span>
        </div>
        <div>
          <h3 className="font-bold text-gray-900">{label}</h3>
          <p className="text-gray-600 text-xs mt-0.5">{desc}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className={`font-bold text-sm ${isFree ? 'text-emerald-700 font-bold uppercase text-xs' : 'text-emerald-600'}`}>
          {isFree ? 'Free (Included)' : price}
        </span>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="w-5 h-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
        />
      </div>
    </label>
  )
}

interface AccountProfile {
  isLoggedIn: boolean
  userId?: number
  firstName: string
  lastName: string
  email: string
  phone: string
  role?: string
}

function BookingFormContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const roomId = parseInt(searchParams.get("roomId") || "0")
  const roomCount = parseInt(searchParams.get("roomCount") || "1")
  const checkIn = searchParams.get("checkIn") || ""
  const checkOut = searchParams.get("checkOut") || ""
  const guests = parseInt(searchParams.get("guests") || "2")
  const price = parseFloat(searchParams.get("price") || "0")
  const total = parseFloat(searchParams.get("total") || "0")
  // Same pricing rules as the server (Fri/Sat +15%, 8+ nights 10% off). The URL's total is
  // only a fallback for links that carry no dates.
  const hasDates = !!checkIn && !!checkOut && !isNaN(Date.parse(checkIn)) && !isNaN(Date.parse(checkOut)) && checkIn < checkOut
  const priceQuote = hasDates && price > 0
    ? pricingEngine.quote({ basePrice: price, checkIn: new Date(checkIn), checkOut: new Date(checkOut), roomCount: Math.max(1, roomCount) })
    : null
  const nights = priceQuote?.nights ?? parseInt(searchParams.get("nights") || "1")
  const roomName = searchParams.get("roomName") || "Selected Room"

  const [step, setStep] = useState(1)

  // Authenticated account baseline
  const [accountProfile, setAccountProfile] = useState<AccountProfile>({
    isLoggedIn: false,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    role: "guest",
  })

  // Booking Form State
  const [guestInfo, setGuestInfo] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  })

  // Booking Recipient Selection: 'myself' vs 'someone_else'
  const [bookingFor, setBookingFor] = useState<"myself" | "someone_else">("myself")
  const [bookingComment, setBookingComment] = useState("")

  // Special Discount Request State
  const [wantDiscountRequest, setWantDiscountRequest] = useState(false)
  const [discountPercentage, setDiscountPercentage] = useState(15)
  const [discountReason, setDiscountReason] = useState("")

  // Auto-fill logged in user info on mount
  useEffect(() => {
    if (typeof window === "undefined") return

    let userObj: any = null
    const storedUser = localStorage.getItem("user")
    if (storedUser) {
      try {
        userObj = JSON.parse(storedUser)
      } catch (e) {
        console.error("Error reading stored user:", e)
      }
    }

    const token = localStorage.getItem("token")
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]))
        const resolvedFirst = userObj?.firstName || payload.firstName || ""
        const resolvedLast = userObj?.lastName || payload.lastName || ""
        const resolvedEmail = userObj?.email || payload.email || ""
        const resolvedPhone = userObj?.phone || payload.phone || ""
        const resolvedUserId = userObj?.id || payload.userId
        const resolvedRole = userObj?.role || payload.role || "guest"

        setAccountProfile({
          isLoggedIn: true,
          userId: resolvedUserId,
          firstName: resolvedFirst,
          lastName: resolvedLast,
          email: resolvedEmail,
          phone: resolvedPhone,
          role: resolvedRole,
        })

        setGuestInfo({
          firstName: resolvedFirst,
          lastName: resolvedLast,
          email: resolvedEmail,
          phone: resolvedPhone,
        })
      } catch (e) {
        console.error("Error reading user token:", e)
      }
    }
  }, [])

  // Preview only: the server makes the final decision (an admin anywhere, a manager only in
  // their own hotel) and returns it as data.isComplimentary.
  const isExecutiveOrStaff =
    accountProfile.role === "admin" ||
    accountProfile.role === "hotel_manager"

  // Check if name has been modified from the authenticated account profile
  const isNameChangedFromAccount =
    accountProfile.isLoggedIn &&
    (guestInfo.firstName.trim().toLowerCase() !== accountProfile.firstName.trim().toLowerCase() ||
      guestInfo.lastName.trim().toLowerCase() !== accountProfile.lastName.trim().toLowerCase())

  // Determine whether a comment is mandatory
  const isCommentRequired = bookingFor === "someone_else" || isNameChangedFromAccount

  const [selectedServices, setSelectedServices] = useState({
    breakfast: false,
    airport: false,
    lateCheckout: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Inline Login for unauthenticated visitors
  const [inlineAuthEmail, setInlineAuthEmail] = useState("")
  const [inlineAuthPassword, setInlineAuthPassword] = useState("")
  const [inlineAuthLoading, setInlineAuthLoading] = useState(false)
  const [inlineAuthError, setInlineAuthError] = useState("")

  const handleInlineLogin = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault()
    const loginEmail = (customEmail || inlineAuthEmail).trim()
    const loginPass = customPass || inlineAuthPassword
    if (!loginEmail || !loginPass) {
      setInlineAuthError("Please enter email and password")
      return
    }

    setInlineAuthLoading(true)
    setInlineAuthError("")

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass, role: "guest" }),
      })

      const data = await res.json()
      if (data.success && data.token) {
        localStorage.setItem("token", data.token)
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user))
        document.cookie = `token=${data.token}; path=/; max-age=2592000; SameSite=Lax`
        window.dispatchEvent(new Event("auth-change"))

        const payload = JSON.parse(atob(data.token.split(".")[1]))
        const resolvedFirst = data.user?.firstName || payload.firstName || ""
        const resolvedLast = data.user?.lastName || payload.lastName || ""
        const resolvedEmail = data.user?.email || payload.email || loginEmail
        const resolvedPhone = data.user?.phone || payload.phone || ""
        const resolvedUserId = data.user?.id || payload.userId
        const resolvedRole = data.user?.role || payload.role || "guest"

        setAccountProfile({
          isLoggedIn: true,
          userId: resolvedUserId,
          firstName: resolvedFirst,
          lastName: resolvedLast,
          email: resolvedEmail,
          phone: resolvedPhone,
          role: resolvedRole,
        })

        setGuestInfo({
          firstName: resolvedFirst,
          lastName: resolvedLast,
          email: resolvedEmail,
          phone: resolvedPhone,
        })
        setError("")
      } else {
        setInlineAuthError(data.error || "Invalid login credentials")
      }
    } catch {
      setInlineAuthError("Network connection error")
    } finally {
      setInlineAuthLoading(false)
    }
  }

  const [stripeRef, setStripeRef] = useState<{ stripe: any; elements: any } | null>(null)

  const servicePrices = {
    breakfast: isExecutiveOrStaff ? 0 : 3500 * nights,
    airport: isExecutiveOrStaff ? 0 : 6000,
    lateCheckout: isExecutiveOrStaff ? 0 : 4000,
  }

  const baseRoomTotal = isExecutiveOrStaff
    ? 0
    : priceQuote
    ? priceQuote.total
    : total > 0
    ? total
    : price * nights * Math.max(1, roomCount)

  // Add-on services are paid at the hotel. They are listed in the summary and sent to the
  // hotel with the booking, but they are not part of the booking total charged now.
  const chosenAddOns = [
    selectedServices.breakfast && { name: `Gourmet breakfast (${nights} days)`, price: servicePrices.breakfast },
    selectedServices.airport && { name: "Airport chauffeur transfer", price: servicePrices.airport },
    selectedServices.lateCheckout && { name: "Late check-out (4:00 PM)", price: servicePrices.lateCheckout },
  ].filter((a): a is { name: string; price: number } => Boolean(a))
  const payAtHotelTotal = chosenAddOns.reduce((sum, a) => sum + a.price, 0)

  // Handle switching recipient type
  const handleRecipientChange = (type: "myself" | "someone_else") => {
    setBookingFor(type)
    setError("")
    if (type === "myself" && accountProfile.isLoggedIn) {
      setGuestInfo({
        firstName: accountProfile.firstName,
        lastName: accountProfile.lastName,
        email: accountProfile.email,
        phone: accountProfile.phone,
      })
    }
  }

  const handleNext = () => {
    if (!accountProfile.isLoggedIn) {
      setError("Please sign in or create an account first to continue with your reservation.")
      return
    }

    if (step === 1) {
      if (!guestInfo.firstName.trim() || !guestInfo.lastName.trim() || !guestInfo.email.trim()) {
        setError("Please fill in all required guest fields (First Name, Last Name, Email).")
        return
      }

      if (isCommentRequired && !bookingComment.trim()) {
        if (bookingFor === "someone_else") {
          setError("Please provide a note/comment specifying who this reservation is for and any instructions for the hotel staff.")
        } else {
          setError("Guest name differs from your account name. Please provide a comment clarifying whether you are booking for someone else or updating your own name.")
        }
        return
      }

      setError("")
      setStep(2)
    } else if (step === 2) {
      setStep(3)
    }
  }

  const handleBack = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleSubmit = async () => {
    if (!roomId) {
      setError("No room selected. Please go back and select a room.")
      return
    }

    setLoading(true)
    setError("")

    try {
      // 1. Create booking with comment and recipient details
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestEmail: guestInfo.email.trim(),
          guestFirstName: guestInfo.firstName.trim(),
          guestLastName: guestInfo.lastName.trim(),
          guestPhone: guestInfo.phone.trim() || undefined,
          roomId,
          roomCount: Math.max(1, roomCount),
          checkIn,
          checkOut,
          guests,
          bookingFor: isNameChangedFromAccount ? "someone_else" : bookingFor,
          bookingComment: bookingComment.trim() || undefined,
          bookerEmail: accountProfile.isLoggedIn ? accountProfile.email : undefined,
          bookerName: accountProfile.isLoggedIn ? `${accountProfile.firstName} ${accountProfile.lastName}`.trim() : undefined,
          bookerUserId: accountProfile.isLoggedIn ? accountProfile.userId : undefined,
          bookerRole: accountProfile.role || "guest",
          requestedServices: chosenAddOns.length > 0 ? chosenAddOns : undefined,
          requestedDiscount: wantDiscountRequest ? discountPercentage : undefined,
          discountReason: wantDiscountRequest ? (discountReason.trim() || "Special stay discount request") : undefined,
        }),
      })

      const bookingData = await bookingRes.json()
      if (!bookingData.success) {
        throw new Error(bookingData.error || "Booking creation failed")
      }

      // 2. If Executive/Staff or Stripe not enabled, redirect immediately
      if (bookingData.data.isComplimentary || !process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || !stripeRef) {
        router.push(`/booking/success?bookingId=${bookingData.data.bookingId}`)
        return
      }

      // 3. Proceed with Stripe payment if available and total > 0
      if (bookingData.data.totalAmount > 0) {
        const { stripe, elements } = stripeRef
        const cardElement = elements.getElement(CardElement)
        if (!cardElement) {
          throw new Error("Card element not found")
        }

        const { error: stripeError } = await stripe.confirmCardPayment(
          bookingData.data.clientSecret,
          {
            payment_method: {
              card: cardElement,
              billing_details: {
                name: `${guestInfo.firstName} ${guestInfo.lastName}`,
                email: guestInfo.email,
              },
            },
          }
        )

        if (stripeError) {
          throw new Error(stripeError.message || "Payment failed")
        }
      }

      router.push(`/booking/success?bookingId=${bookingData.data.bookingId}`)
    } catch (err: any) {
      setError(err.message || "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  if (!roomId) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">No Room Selected</h2>
        <p className="text-gray-600 mb-8">Please browse rooms and select one to book.</p>
        <Link href="/rooms" className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-medium hover:bg-emerald-700 transition-all shadow-md">
          Browse Rooms
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-10 py-6">
      <header className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 mb-3">
          <span className="material-symbols-outlined text-[16px]">verified</span>
          <span>Verified Luxury Reservation</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
          Complete Your Reservation
        </h1>
        <p className="text-gray-600 text-sm font-medium max-w-lg mx-auto">
          {roomName} · {roomCount} {roomCount === 1 ? "Room" : "Rooms"} · {nights} {nights === 1 ? "Night" : "Nights"} · {guests} Guests
        </p>

        {isExecutiveOrStaff && (
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-100 via-amber-200 to-emerald-100 text-amber-950 border border-amber-300 shadow-sm">
            <span>👑</span>
            <span>Executive Staff Privilege: 100% Free Booking (PKR 0 Total)</span>
          </div>
        )}
      </header>

      {/* Stepper */}
      <div className="relative mb-12 px-4">
        <div className="flex justify-between items-center max-w-2xl mx-auto relative z-10">
          {["Guest & Identity", "Enhancements", "Review & Confirm"].map((label, index) => {
            const stepNum = index + 1
            const isActive = step === stepNum
            const isCompleted = step > stepNum
            return (
              <div key={stepNum} className="flex flex-col items-center gap-2">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isActive || isCompleted
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
                      : "bg-gray-100 text-gray-400 border-gray-300"
                  }`}
                >
                  {isCompleted ? (
                    <span className="material-symbols-outlined text-sm font-bold">check</span>
                  ) : (
                    <span className="font-bold text-sm">{stepNum}</span>
                  )}
                </div>
                <span className={`text-xs font-bold ${isActive ? "text-gray-900" : "text-gray-400"}`}>
                  {label}
                </span>
              </div>
            )
          })}
        </div>
        <div className="absolute top-5 left-1/2 -translate-x-1/2 w-full max-w-[400px] h-0.5 bg-gray-200 z-0" />
        <div
          className="absolute top-5 left-[calc(50%-200px)] h-0.5 bg-emerald-600 transition-all duration-500 z-0"
          style={{ width: `${((step - 1) / 2) * 400}px` }}
        />
      </div>

      <div className="bg-white border border-gray-200 rounded-[2.5rem] shadow-xl overflow-hidden">
        <div className="p-6 md:p-10">
          {error && (
            <div className="mb-6 p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 flex items-start gap-3 text-sm font-medium animate-fade-in">
              <span className="material-symbols-outlined text-[20px] text-rose-600 shrink-0 mt-0.5">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: GUEST & RECIPIENT INFORMATION */}
          {step === 1 && (
            <div className="space-y-6">
              
              {/* Logged in User Banner */}
              {accountProfile.isLoggedIn ? (
                <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                      {accountProfile.firstName?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                          {isExecutiveOrStaff ? `Executive Account (${accountProfile.role})` : 'Signed In Account'}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      </div>
                      <p className="text-sm font-bold text-gray-900">
                        {accountProfile.firstName} {accountProfile.lastName}
                        <span className="text-xs text-gray-500 font-normal ml-2">({accountProfile.email})</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-emerald-700 bg-white/80 px-2.5 py-1 rounded-lg border border-emerald-200 font-medium shrink-0 self-start sm:self-auto">
                    ✓ Profile Auto-Filled
                  </span>
                </div>
              ) : (
                <div className="p-6 bg-slate-900 text-white rounded-3xl border border-slate-800 shadow-xl space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-xl font-bold border border-amber-500/30 shrink-0">
                      🔒
                    </div>
                    <div>
                      <h3 className="font-serif-title text-xl font-bold text-white">Sign In Required to Reserve</h3>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        To secure this reservation and process payment, please log in with your LuxeStay account.
                      </p>
                    </div>
                  </div>

                  {/* Quick 1-Click Demo Buttons */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Instant 1-Click Access:
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleInlineLogin(undefined, DEMO_ACCOUNTS.guest, DEMO_PASSWORD)}
                        className="p-2.5 bg-slate-800 hover:bg-emerald-950 border border-slate-700 hover:border-emerald-500 rounded-xl text-center transition-all cursor-pointer group"
                      >
                        <span className="text-xs block">👤</span>
                        <span className="text-[11px] font-bold text-slate-200 group-hover:text-emerald-300 block truncate">Guest Demo</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleInlineLogin(undefined, DEMO_ACCOUNTS.manager, DEMO_PASSWORD)}
                        className="p-2.5 bg-slate-800 hover:bg-emerald-950 border border-slate-700 hover:border-emerald-500 rounded-xl text-center transition-all cursor-pointer group"
                      >
                        <span className="text-xs block">🏢</span>
                        <span className="text-[11px] font-bold text-slate-200 group-hover:text-emerald-300 block truncate">Manager</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleInlineLogin(undefined, DEMO_ACCOUNTS.admin, DEMO_PASSWORD)}
                        className="p-2.5 bg-slate-800 hover:bg-emerald-950 border border-slate-700 hover:border-emerald-500 rounded-xl text-center transition-all cursor-pointer group"
                      >
                        <span className="text-xs block">👑</span>
                        <span className="text-[11px] font-bold text-slate-200 group-hover:text-emerald-300 block truncate">Admin</span>
                      </button>
                    </div>
                  </div>

                  <div className="relative flex items-center justify-center">
                    <div className="border-t border-slate-800 w-full" />
                    <span className="bg-slate-900 px-3 text-[10px] uppercase font-bold text-slate-400 absolute">or sign in with password</span>
                  </div>

                  {inlineAuthError && (
                    <div className="p-3 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs font-semibold rounded-xl">
                      {inlineAuthError}
                    </div>
                  )}

                  <form onSubmit={handleInlineLogin} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Email</label>
                        <input
                          type="email"
                          required
                          value={inlineAuthEmail}
                          onChange={(e) => setInlineAuthEmail(e.target.value)}
                          placeholder="guest@example.com"
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Password</label>
                        <input
                          type="password"
                          required
                          value={inlineAuthPassword}
                          onChange={(e) => setInlineAuthPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={inlineAuthLoading}
                      className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50"
                    >
                      {inlineAuthLoading ? "Verifying..." : "Sign In & Unlock Checkout ➔"}
                    </button>
                  </form>

                  <div className="text-center text-xs text-slate-400 pt-1">
                    <span>New to LuxeStay? </span>
                    <Link
                      href={`/signup?redirect=${encodeURIComponent(`/booking?${searchParams.toString()}`)}`}
                      className="text-emerald-400 font-bold hover:underline"
                    >
                      Create Account
                    </Link>
                  </div>
                </div>
              )}

              {/* Reservation Recipient Toggle */}
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                  Who is this reservation for?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleRecipientChange("myself")}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 cursor-pointer ${
                      bookingFor === "myself" && !isNameChangedFromAccount
                        ? "border-emerald-600 bg-emerald-50/60 shadow-sm"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      bookingFor === "myself" && !isNameChangedFromAccount ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600"
                    }`}>
                      ✓
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">For Myself</p>
                      <p className="text-xs text-gray-500">I will be the primary guest staying.</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRecipientChange("someone_else")}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 cursor-pointer ${
                      bookingFor === "someone_else" || isNameChangedFromAccount
                        ? "border-emerald-600 bg-emerald-50/60 shadow-sm"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      bookingFor === "someone_else" || isNameChangedFromAccount ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600"
                    }`}>
                      ✓
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">For Someone Else</p>
                      <p className="text-xs text-gray-500">Booking for a colleague, family, or guest.</p>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">
                  {bookingFor === "someone_else" || isNameChangedFromAccount ? "Primary Guest Details" : "Your Information"}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">First Name *</label>
                    <input
                      type="text"
                      value={guestInfo.firstName}
                      onChange={(e) => setGuestInfo({ ...guestInfo, firstName: e.target.value })}
                      placeholder="e.g. Tariq"
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl p-3 text-sm font-medium text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:border-emerald-500 outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Last Name *</label>
                    <input
                      type="text"
                      value={guestInfo.lastName}
                      onChange={(e) => setGuestInfo({ ...guestInfo, lastName: e.target.value })}
                      placeholder="e.g. Khan"
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl p-3 text-sm font-medium text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:border-emerald-500 outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Email Address (for Confirmation) *</label>
                    <input
                      type="email"
                      value={guestInfo.email}
                      onChange={(e) => setGuestInfo({ ...guestInfo, email: e.target.value })}
                      placeholder="guest@example.com"
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl p-3 text-sm font-medium text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:border-emerald-500 outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Phone / WhatsApp Number</label>
                    <input
                      type="tel"
                      placeholder="03465723593 or +923465723593"
                      value={guestInfo.phone}
                      onChange={(e) => setGuestInfo({ ...guestInfo, phone: e.target.value })}
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl p-3 text-sm font-medium text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Booking Comment / Note Section */}
              <div className="pt-2">
                <div className={`p-5 rounded-2xl border transition-all ${
                  isCommentRequired
                    ? "bg-amber-50/50 border-amber-300 shadow-sm"
                    : "bg-slate-50 border-slate-200"
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px] text-emerald-600">rate_review</span>
                      <span>
                        {isCommentRequired
                          ? "Booking Note / Reason & Guest Instructions *"
                          : "Special Requests & Notes (Optional)"}
                      </span>
                    </label>
                    {isCommentRequired && (
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 bg-amber-200 text-amber-900 rounded-md">
                        Required
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mb-3 leading-relaxed">
                    {bookingFor === "someone_else" || isNameChangedFromAccount
                      ? "Please leave a comment clarifying who you are reserving for (e.g. colleague, family member, friend) or explaining the name change, along with any special instructions for the front desk staff."
                      : "Add any special instructions for your stay (e.g., quiet room, high floor, estimated arrival time)."}
                  </p>
                  <textarea
                    rows={3}
                    value={bookingComment}
                    onChange={(e) => setBookingComment(e.target.value)}
                    placeholder={
                      bookingFor === "someone_else" || isNameChangedFromAccount
                        ? "e.g. I am booking this suite for my colleague Mr. Tariq Khan. Please assist him during check-in..."
                        : "e.g. Please arrange for a quiet room on an upper floor..."
                    }
                    className="w-full bg-white border border-gray-300 rounded-xl p-3 text-sm font-medium text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none placeholder:text-gray-400"
                  />
                </div>
              </div>

            </div>
          )}

          {/* STEP 2: ENHANCE YOUR STAY */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Enhance Your Stay</h2>
                <p className="text-sm text-gray-600">
                  {isExecutiveOrStaff
                    ? "All luxury enhancements and dining amenities are 100% complimentary for executive staff."
                    : "Select luxury add-on services tailored for your visit. Add-ons are paid at the hotel and are not included in your booking total."}
                </p>
              </div>
              <div className="space-y-4">
                <ServiceCheckbox
                  label="Signature Gourmet Breakfast"
                  desc="Daily gourmet breakfast buffet in our rooftop executive lounge."
                  price={`${formatPrice(servicePrices.breakfast)} total`}
                  checked={selectedServices.breakfast}
                  isFree={isExecutiveOrStaff}
                  onChange={(checked) => setSelectedServices({ ...selectedServices, breakfast: checked })}
                />
                <ServiceCheckbox
                  label="Private Airport Chauffeur Transfer"
                  desc="VIP chauffeur pickup / drop-off to and from the international airport."
                  price={formatPrice(servicePrices.airport)}
                  checked={selectedServices.airport}
                  isFree={isExecutiveOrStaff}
                  onChange={(checked) => setSelectedServices({ ...selectedServices, airport: checked })}
                />
                <ServiceCheckbox
                  label="Guaranteed Late Check-out (4:00 PM)"
                  desc="Extend your luxury sanctuary until 4:00 PM on departure day."
                  price={formatPrice(servicePrices.lateCheckout)}
                  checked={selectedServices.lateCheckout}
                  isFree={isExecutiveOrStaff}
                  onChange={(checked) => setSelectedServices({ ...selectedServices, lateCheckout: checked })}
                />
              </div>

              {/* SPECIAL MANAGER DISCOUNT REQUEST CARD */}
              <div className="p-5 bg-amber-50/70 border border-amber-300/80 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🏷️</span>
                    <div>
                      <h4 className="font-bold text-amber-950 text-sm">Request Special Manager Discount</h4>
                      <p className="text-xs text-amber-800">
                        Submit a discount request directly to the Hotel Manager for approval.
                      </p>
                    </div>
                  </div>

                  <input
                    type="checkbox"
                    checked={wantDiscountRequest}
                    onChange={(e) => setWantDiscountRequest(e.target.checked)}
                    className="w-5 h-5 rounded border-amber-400 text-amber-600 focus:ring-amber-500 accent-amber-600 cursor-pointer"
                  />
                </div>

                {wantDiscountRequest && (
                  <div className="pt-3 border-t border-amber-200/80 space-y-3 animate-fade-in text-xs">
                    <div>
                      <label className="block font-bold text-amber-950 uppercase tracking-wider mb-1">
                        Select Requested Discount Percentage *
                      </label>
                      <div className="flex items-center gap-2">
                        {[10, 15, 20, 25].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDiscountPercentage(pct)}
                            className={`px-4 py-2 rounded-xl font-bold transition-all ${
                              discountPercentage === pct
                                ? "bg-amber-600 text-white shadow-sm"
                                : "bg-white text-amber-900 border border-amber-300 hover:bg-amber-100"
                            }`}
                          >
                            {pct}% OFF
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-amber-950 uppercase tracking-wider mb-1">
                        Reason / Note for Hotel Manager *
                      </label>
                      <input
                        type="text"
                        value={discountReason}
                        onChange={(e) => setDiscountReason(e.target.value)}
                        placeholder="e.g. Extended stay / Repeating guest / Corporate group booking"
                        className="w-full p-2.5 bg-white border border-amber-300 rounded-xl text-xs text-amber-950 outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW & CONFIRM */}
          {step === 3 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Review & Confirm</h2>
              <p className="text-sm text-gray-600 mb-6">Review your reservation breakdown before final confirmation.</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                  
                  {/* Summary Card */}
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 space-y-4">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-gray-200 pb-3">
                      Reservation Summary
                    </h3>
                    
                    {/* Guest Identity Review */}
                    <div className="p-4 bg-white rounded-xl border border-gray-200 space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500 font-medium">Primary Guest:</span>
                        <span className="font-bold text-gray-900">{guestInfo.firstName} {guestInfo.lastName}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500 font-medium">Email:</span>
                        <span className="font-medium text-gray-800">{guestInfo.email}</span>
                      </div>
                      {guestInfo.phone && (
                        <div className="flex justify-between items-center">
                          <span className="text-gray-500 font-medium">Phone / WhatsApp:</span>
                          <span className="font-medium text-gray-800">{guestInfo.phone}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                        <span className="text-gray-500 font-medium">Rooms Booked:</span>
                        <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                          {roomCount} {roomCount === 1 ? "Room" : "Rooms"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-1 border-t border-gray-100">
                        <span className="text-gray-500 font-medium">Reservation Type:</span>
                        <span className="inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                          <span className="material-symbols-outlined text-[14px]">
                            {bookingFor === "someone_else" || isNameChangedFromAccount ? "group" : "person"}
                          </span>
                          <span>
                            {bookingFor === "someone_else" || isNameChangedFromAccount ? "Booking on Behalf of Guest" : "Booking for Self"}
                          </span>
                        </span>
                      </div>
                      {bookingComment && (
                        <div className="mt-2 pt-2 border-t border-gray-100 text-xs">
                          <span className="font-bold text-gray-700 block mb-1">Booking Comment / Instructions:</span>
                          <p className="p-2.5 bg-slate-50 rounded-lg text-gray-700 italic border border-slate-200">
                            "{bookingComment}"
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Room & Price Breakdown */}
                    <div className="space-y-2 text-sm pt-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">{roomName} ({roomCount} {roomCount === 1 ? 'Room' : 'Rooms'}, {nights} Nights)</span>
                        <span className="font-bold text-gray-900">
                          {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(baseRoomTotal)}
                        </span>
                      </div>
                      {selectedServices.breakfast && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Gourmet Breakfast ({nights} Days) <span className="text-xs text-amber-600 font-semibold">· pay at hotel</span></span>
                          <span className="font-bold text-gray-900">
                            {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(servicePrices.breakfast)}
                          </span>
                        </div>
                      )}
                      {selectedServices.airport && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Airport Chauffeur Transfer <span className="text-xs text-amber-600 font-semibold">· pay at hotel</span></span>
                          <span className="font-bold text-gray-900">
                            {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(servicePrices.airport)}
                          </span>
                        </div>
                      )}
                      {selectedServices.lateCheckout && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Late Check-out (4:00 PM) <span className="text-xs text-amber-600 font-semibold">· pay at hotel</span></span>
                          <span className="font-bold text-gray-900">
                            {isExecutiveOrStaff ? 'PKR 0 (Free)' : formatPrice(servicePrices.lateCheckout)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between pt-4 border-t border-gray-200 mt-4">
                        <span className="text-base font-bold text-gray-900">Total Amount</span>
                        <span className="text-xl font-bold text-emerald-600">
                          {isExecutiveOrStaff ? 'PKR 0 (Complimentary Stay)' : formatPrice(baseRoomTotal)}
                        </span>
                      </div>
                      {!isExecutiveOrStaff && payAtHotelTotal > 0 && (
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Add-ons, paid at the hotel (not included above)</span>
                          <span className="font-semibold">{formatPrice(payAtHotelTotal)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Payment Method</h3>
                    {isExecutiveOrStaff ? (
                      <div className="p-4 border border-amber-200 rounded-2xl bg-amber-50/70 text-slate-700 text-sm flex items-center gap-3">
                        <span className="text-2xl">👑</span>
                        <div>
                          <p className="font-bold text-amber-950">Executive & Manager Privilege Applied</p>
                          <p className="text-xs text-amber-800">No payment is required. Your reservation is 100% complimentary.</p>
                        </div>
                      </div>
                    ) : process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? (
                      <StripeCardInput onStripeReady={(s, e) => setStripeRef({ stripe: s, elements: e })} />
                    ) : (
                      <div className="p-4 border border-emerald-200 rounded-2xl bg-emerald-50/50 text-slate-700 text-sm flex items-center gap-3">
                        <span className="material-symbols-outlined text-2xl text-emerald-600">payments</span>
                        <div>
                          <p className="font-bold text-gray-900">Payment on Check-in (Cash / Card)</p>
                          <p className="text-xs text-gray-600">You will settle your reservation at the property reception in PKR.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Room Preview */}
                <div className="hidden md:block">
                  <div className="rounded-2xl overflow-hidden border border-gray-200 h-full flex flex-col bg-gray-50 shadow-sm">
                    <div className="h-44 bg-gradient-to-br from-emerald-600 to-teal-700 flex flex-col items-center justify-center text-white p-4 text-center">
                      <span className="material-symbols-outlined text-4xl mb-1">hotel</span>
                      <span className="text-xs uppercase tracking-widest font-bold text-emerald-200">LuxeStay Sanctuary</span>
                    </div>
                    <div className="p-5 bg-white flex-grow space-y-3">
                      <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md w-fit uppercase tracking-wider">
                        SELECTED SUITE
                      </p>
                      <h4 className="text-lg font-bold text-gray-900 leading-tight">{roomName}</h4>
                      <div className="text-xs text-gray-600 space-y-1 pt-2 border-t border-gray-100">
                        <p className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-emerald-600">meeting_room</span>
                          <span><strong>{roomCount}</strong> {roomCount === 1 ? "Room unit" : "Room units"}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-emerald-600">calendar_today</span>
                          <span>{nights} {nights === 1 ? "Night" : "Nights"} stay</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-emerald-600">group</span>
                          <span>{guests} Guests capacity</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="mt-10 flex justify-between items-center border-t border-gray-200 pt-6">
            <button
              onClick={handleBack}
              className={`flex items-center gap-2 text-gray-600 hover:text-gray-900 font-bold text-sm transition-all px-4 py-2 rounded-xl hover:bg-gray-100 cursor-pointer ${
                step === 1 ? "invisible" : ""
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Back</span>
            </button>
            <button
              onClick={step === 3 ? handleSubmit : handleNext}
              disabled={loading}
              className="bg-emerald-600 text-white px-8 py-3.5 rounded-xl font-bold text-sm hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50 shadow-md hover:shadow-lg cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Processing Reservation...</span>
                </>
              ) : step === 3 ? (
                <>
                  <span>{isExecutiveOrStaff ? "Confirm Free Reservation (PKR 0)" : "Confirm Reservation"}</span>
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                </>
              ) : (
                <>
                  <span>Continue to {step === 1 ? "Services" : "Review"}</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-gray-500">Loading reservation portal...</div>}>
      {process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? (
        <Elements stripe={stripePromise}>
          <BookingFormContent />
        </Elements>
      ) : (
        <BookingFormContent />
      )}
    </Suspense>
  )
}