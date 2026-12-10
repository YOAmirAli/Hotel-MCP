"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"

interface ReviewInfo {
  id: number
  guestFirstName: string
  hotelName: string
  hotelCity: string | null
  roomType: string
  checkIn: string
  checkOut: string
}

function ReviewForm() {
  const token = useSearchParams().get("token") || ""
  const [info, setInfo] = useState<ReviewInfo | null>(null)
  const [state, setState] = useState<"loading" | "form" | "done" | "error">(token ? "loading" : "error")
  const [message, setMessage] = useState(token ? "" : "This review link is incomplete.")
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!token) return
    fetch(`/api/reviews?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) {
          setState("error")
          setMessage(data.error || "This review link is invalid.")
        } else if (data.alreadySubmitted) {
          setInfo(data.booking)
          setState("done")
          setMessage("You have already reviewed this stay. Thank you!")
        } else {
          setInfo(data.booking)
          setState("form")
        }
      })
      .catch(() => {
        setState("error")
        setMessage("Could not load your booking. Please try again.")
      })
  }, [token])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!rating) {
      setMessage("Please choose a star rating.")
      return
    }
    setSubmitting(true)
    setMessage("")
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, rating, comment }),
      })
      const data = await res.json()
      if (data.success) {
        setState("done")
        setMessage(data.message)
      } else {
        setMessage(data.error || "Could not submit your review.")
      }
    } catch {
      setMessage("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8">
        {state === "loading" && <p className="text-slate-500 text-sm">Loading your stay…</p>}

        {state === "error" && (
          <div className="space-y-4">
            <h1 className="text-2xl font-extrabold text-slate-900">Review link problem</h1>
            <p className="text-slate-600 text-sm">{message}</p>
            <Link href="/" className="inline-block text-emerald-700 font-bold text-sm">Go to homepage →</Link>
          </div>
        )}

        {info && (state === "form" || state === "done") && (
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Rate your stay</p>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
              {info.hotelName}
              {info.hotelCity ? <span className="text-slate-500 font-semibold">, {info.hotelCity}</span> : null}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {info.roomType} • {info.checkIn} → {info.checkOut} • Booking #{info.id}
            </p>
          </div>
        )}

        {state === "done" && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-900 text-sm font-semibold">
            {message}
          </div>
        )}

        {state === "form" && info && (
          <form onSubmit={submit} className="space-y-5">
            <p className="text-sm text-slate-700">
              Hi {info.guestFirstName}, how was your stay?
            </p>
            <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => setRating(n)}
                  className={`text-4xl leading-none transition-transform hover:scale-110 ${
                    (hover || rating) >= n ? "text-amber-400" : "text-slate-300"
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              maxLength={2000}
              required
              placeholder="What did you like? What could be better?"
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {message && <p className="text-sm text-rose-700 font-semibold">{message}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-sm uppercase tracking-wider"
            >
              {submitting ? "Submitting…" : "Submit review"}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<p className="text-center text-slate-500 text-sm">Loading…</p>}>
      <ReviewForm />
    </Suspense>
  )
}
