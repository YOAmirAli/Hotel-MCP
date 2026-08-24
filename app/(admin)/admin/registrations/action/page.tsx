"use client"

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

function RegistrationActionContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const id = searchParams.get('id')
  const action = searchParams.get('action')
  const token = searchParams.get('token')

  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<{
    success?: boolean
    error?: string
    message?: string
    hotelName?: string
    alreadyProcessed?: boolean
    status?: string
    hotelId?: number
  } | null>(null)

  useEffect(() => {
    if (id && action && token) {
      executeAction()
    } else {
      setLoading(false)
      setResult({ error: 'Invalid or missing action parameters in link.' })
    }
  }, [id, action, token])

  async function executeAction() {
    try {
      const res = await fetch(
        `/api/admin/registrations/action?id=${id}&action=${action}&token=${token}`
      )
      const data = await res.json()
      setResult(data)
    } catch {
      setResult({ error: 'Network error processing your request.' })
    } finally {
      setLoading(false)
    }
  }

  const isApprove = action === 'approve'

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <span className="material-symbols-outlined text-3xl">
            {loading
              ? 'sync'
              : result?.success
              ? isApprove
                ? 'check_circle'
                : 'cancel'
              : 'error'}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-800/40">
            LuxeStay Administrative Action
          </span>
          <h1 className="text-2xl font-bold font-serif-title text-white mt-3">
            Hotel Registration Review
          </h1>
        </div>

        {loading ? (
          <div className="py-8 space-y-3">
            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-slate-400 font-medium">Verifying and executing administrative action...</p>
          </div>
        ) : result?.error ? (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-300 text-sm space-y-2">
            <p className="font-bold">Action Failed</p>
            <p className="text-xs text-rose-400">{result.error}</p>
          </div>
        ) : result?.alreadyProcessed ? (
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-300 text-sm space-y-2">
            <p className="font-bold">Already Processed</p>
            <p className="text-xs text-amber-400">
              Registration for <strong>{result.hotelName}</strong> has already been marked as <strong>{result.status}</strong>.
            </p>
          </div>
        ) : (
          <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-300 text-sm space-y-2">
            <p className="font-bold text-base">
              {isApprove ? '🎉 Hotel Approved Successfully!' : '🚫 Registration Rejected'}
            </p>
            <p className="text-xs text-emerald-400/90 leading-relaxed">{result?.message}</p>
          </div>
        )}

        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row gap-3">
          <Link
            href="/admin/registrations"
            className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <span>Admin Registrations</span>
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </Link>
          <Link
            href="/admin"
            className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase tracking-wider transition-all"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function RegistrationActionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
          Loading...
        </div>
      }
    >
      <RegistrationActionContent />
    </Suspense>
  )
}
