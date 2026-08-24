"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminRoomsRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    // Automatically redirect to Hotels page where rooms are managed per hotel
    router.replace('/admin/hotels')
  }, [router])

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8 space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl animate-bounce">
        🏨
      </div>
      <div className="space-y-2 max-w-md">
        <h2 className="text-2xl font-bold text-slate-900 font-serif-title">
          Redirecting to Hotels & Room Management...
        </h2>
        <p className="text-sm text-slate-500">
          Room inventory is now organized directly within each hotel's profile. You can view, add, and edit floors and room units by selecting any hotel.
        </p>
      </div>
      <Link
        href="/admin/hotels"
        className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md transition-all"
      >
        <span>Go to Hotels</span>
        <span>→</span>
      </Link>
    </div>
  )
}
