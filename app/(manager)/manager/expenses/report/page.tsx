"use client"

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/utils/currency'

interface ExpenseItem {
  id: number
  title: string
  category: string
  amount: number
  date: string
  paymentMethod: string
  notes?: string
  createdBy?: string
}

interface HotelInfo {
  id: number
  name: string
  city: string
  address: string
  country?: string
  phone?: string
  email?: string
}

function ExpenseReportContent() {
  const searchParams = useSearchParams()
  const startDate = searchParams.get('startDate') || ''
  const endDate = searchParams.get('endDate') || ''
  const category = searchParams.get('category') || 'all'
  const hotelId = searchParams.get('hotelId') || ''

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [hotel, setHotel] = useState<HotelInfo | null>(null)
  const [expenses, setExpenses] = useState<ExpenseItem[]>([])
  const [stats, setStats] = useState({ totalExpenses: 0, count: 0, byCategory: {} as Record<string, number> })

  useEffect(() => {
    fetchReportData()
  }, [startDate, endDate, category, hotelId])

  async function fetchReportData() {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const query = new URLSearchParams()
      if (startDate) query.set('startDate', startDate)
      if (endDate) query.set('endDate', endDate)
      if (category) query.set('category', category)
      if (hotelId) query.set('hotelId', hotelId)

      const res = await fetch(`/api/manager/expenses?${query.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to load report data')
        return
      }

      setHotel(data.hotel)
      setExpenses(data.expenses || [])
      setStats(data.stats || { totalExpenses: 0, count: 0, byCategory: {} })
    } catch {
      setError('Network error fetching expense report')
    } finally {
      setLoading(false)
    }
  }

  const formatCategoryLabel = (cat: string) => {
    const map: Record<string, string> = {
      utilities: '⚡ Utilities',
      maintenance: '🛠️ Repairs & Maintenance',
      payroll: '💼 Staff Payroll',
      dining: '🍽️ Food & Beverage',
      supplies: '🧹 Housekeeping & Amenities',
      laundry: '🧺 Commercial Laundry',
      marketing: '📢 Marketing & Promo',
      misc: '📦 Miscellaneous Operational',
    }
    return map[cat] || cat.toUpperCase()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 text-slate-600 font-bold text-xs uppercase tracking-widest">
        Generating Financial Expense Audit Report...
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 text-slate-800 space-y-4">
        <div className="p-4 bg-rose-50 border border-rose-300 text-rose-900 rounded-2xl text-xs font-extrabold">
          ⚠️ {error}
        </div>
        <Link href="/manager/expenses" className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl">
          ← Return to Expense Tracking
        </Link>
      </div>
    )
  }

  function handleDownloadCSV() {
    if (!expenses || expenses.length === 0) return

    const headers = ['S.No', 'Date', 'Title', 'Category', 'Payment Method', 'Amount (PKR)', 'Notes']
    const rows = expenses.map((e, idx) => [
      idx + 1,
      new Date(e.date).toISOString().split('T')[0],
      `"${(e.title || '').replace(/"/g, '""')}"`,
      `"${(e.category || '').replace(/"/g, '""')}"`,
      `"${(e.paymentMethod || '').replace(/"/g, '""')}"`,
      e.amount || 0,
      `"${(e.notes || '').replace(/"/g, '""')}"`,
    ])

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `Expense_Report_${hotel?.name ? hotel.name.replace(/\s+/g, '_') : 'Property'}_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900 py-8 px-4 sm:px-6 print:py-0 print:px-0 print:bg-white">
      {/* SCREEN ACTION TOOLBAR */}
      <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/manager/expenses"
          className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
        >
          <span>← Back to Expenses</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Download CSV Data</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-md transition-all flex items-center gap-2 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Print PDF Report</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE REPORT CONTAINER */}
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-300 shadow-xl p-8 sm:p-12 print:shadow-none print:border-none print:p-0 print:rounded-none space-y-8">
        
        {/* HEADER BRANDING & REPORT TITLE */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-900 pb-6 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center font-black text-white text-base">
                L
              </div>
              <span className="text-xl font-black text-slate-900 tracking-tight">
                {hotel?.name || 'LuxeStay Hotel'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {hotel?.address || 'F-6 Markaz'}, {hotel?.city || 'Islamabad'} • {hotel?.phone || '+92 51 111 234 567'}
            </p>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="inline-block px-3 py-1 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-full">
              OFFICIAL FINANCIAL AUDIT REPORT
            </span>
            <p className="text-xs font-mono font-bold text-slate-700">
              Generated: {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* REPORT AUDIT PARAMETERS & SCOPE */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Report Scope</span>
            <span className="font-extrabold text-slate-900">Custom Date Range</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Start Date</span>
            <span className="font-extrabold text-emerald-800 font-mono">
              {startDate ? new Date(startDate).toLocaleDateString() : 'Beginning of Time'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">End Date</span>
            <span className="font-extrabold text-emerald-800 font-mono">
              {endDate ? new Date(endDate).toLocaleDateString() : 'Present Today'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Filter Category</span>
            <span className="font-extrabold text-slate-900 capitalize">{category}</span>
          </div>
        </div>

        {/* SUMMARY EXECUTIVE CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
              Total Period Expenditures
            </span>
            <p className="text-2xl font-black">{formatPrice(stats.totalExpenses)}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
              Recorded Expense Entries
            </span>
            <p className="text-2xl font-black text-slate-900">{stats.count} Entries</p>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-900 block">
              Average Expense Entry
            </span>
            <p className="text-2xl font-black text-emerald-950">
              {stats.count > 0 ? formatPrice(Math.round(stats.totalExpenses / stats.count)) : 'PKR 0'}
            </p>
          </div>
        </div>

        {/* CATEGORY BREAKDOWN TABLE */}
        {Object.keys(stats.byCategory).length > 0 && (
          <div className="space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
              Category Expenditure Breakdown
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-mono text-[10px] uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Category Name</th>
                    <th className="p-3 text-right">Subtotal Amount</th>
                    <th className="p-3 text-right">% of Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {Object.entries(stats.byCategory).map(([cat, amt]) => {
                    const pct = stats.totalExpenses > 0 ? Math.round((amt / stats.totalExpenses) * 100) : 0
                    return (
                      <tr key={cat} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{formatCategoryLabel(cat)}</td>
                        <td className="p-3 text-right font-extrabold text-slate-900">{formatPrice(amt)}</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-800">{pct}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ITEMIZED EXPENSE LOG TABLE */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
              Itemized Expense Log ({expenses.length} Records)
            </h3>
          </div>

          {expenses.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
              No expense records logged between {startDate || 'start'} and {endDate || 'today'}.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-white font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Expense Title</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3 text-right">Amount (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {expenses.map((e, idx) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono text-slate-400 font-bold">{idx + 1}</td>
                      <td className="p-3 font-mono text-[11px] font-bold">
                        {new Date(e.date).toLocaleDateString()}
                      </td>
                      <td className="p-3">
                        <p className="font-extrabold text-slate-900">{e.title}</p>
                        {e.notes && <p className="text-[10px] text-slate-500 italic">"{e.notes}"</p>}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                          {e.category}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-600">{e.paymentMethod}</td>
                      <td className="p-3 text-right font-black text-slate-900">
                        {formatPrice(e.amount)}
                      </td>
                    </tr>
                  ))}
                  {/* GRAND TOTAL ROW */}
                  <tr className="bg-emerald-50 border-t-2 border-slate-900 text-emerald-950 font-black">
                    <td colSpan={5} className="p-4 text-right uppercase tracking-wider text-xs">
                      Grand Total Expenditures:
                    </td>
                    <td className="p-4 text-right text-base text-emerald-900">
                      {formatPrice(stats.totalExpenses)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* VERIFICATION & SIGNATURE BLOCK */}
        <div className="pt-8 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs">
          <div className="space-y-10">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Prepared & Verified By
            </span>
            <div className="border-b border-slate-400 pb-1">
              <span className="font-bold text-slate-900">Hotel Finance & Management Authority</span>
            </div>
          </div>

          <div className="space-y-10 text-right">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Official Property Seal / Approval
            </span>
            <div className="border-b border-slate-400 pb-1">
              <span className="font-bold text-emerald-800">Verified & Approved</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

export default function ExpenseReportPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs">Loading report...</div>}>
      <ExpenseReportContent />
    </Suspense>
  )
}
