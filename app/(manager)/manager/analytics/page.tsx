"use client"

import { useEffect, useMemo, useState } from 'react'
import { formatPrice } from '@/lib/utils/currency'

interface DailyMetric {
  date: string
  bookings: number
  roomRevenue: number
  diningRevenue: number
  expenses: number
}

interface AnalyticsReport {
  hotel: { name: string; city: string | null; country: string | null }
  range: { startDate: string; endDate: string }
  summary: {
    totalBookings: number
    confirmedBookings: number
    cancelledBookings: number
    paidBookingCount: number
    roomRevenue: number
    diningRevenue: number
    totalRevenue: number
    totalExpenses: number
    operatingProfit: number
    averageRating: number
    reviewCount: number
  }
  daily: DailyMetric[]
  statusBreakdown: { status: string; count: number }[]
  topRoomTypes: { name: string; bookings: number; revenue: number }[]
  recentBookings: {
    id: number
    guestName: string
    roomNumber: string
    roomType: string
    checkIn: string
    checkOut: string
    status: string
    paymentStatus: string
    totalAmount: number
    createdAt: string
  }[]
}

type Preset = 7 | 30 | 90 | 'custom'

function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10)
}

function getPresetRange(days: number) {
  const end = new Date()
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - days + 1)
  return { startDate: toDateInputValue(start), endDate: toDateInputValue(end) }
}

function formatDay(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function formatDate(value: string) {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function titleCase(value: string) {
  return value.replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function RevenueChart({ daily }: { daily: DailyMetric[] }) {
  const chart = useMemo(() => {
    const width = 920
    const height = 220
    const values = daily.flatMap((day) => [day.roomRevenue + day.diningRevenue, day.expenses])
    const maxValue = Math.max(...values, 1)
    const point = (value: number, index: number) => ({
      x: 16 + (index / Math.max(daily.length - 1, 1)) * (width - 32),
      y: height - 12 - (value / maxValue) * (height - 28),
    })
    const revenuePath = daily.map((day, index) => {
      const location = point(day.roomRevenue + day.diningRevenue, index)
      return `${index === 0 ? 'M' : 'L'} ${location.x} ${location.y}`
    }).join(' ')
    const expensePath = daily.map((day, index) => {
      const location = point(day.expenses, index)
      return `${index === 0 ? 'M' : 'L'} ${location.x} ${location.y}`
    }).join(' ')
    return { width, height, revenuePath, expensePath }
  }, [daily])

  const labelIndexes = daily.length <= 7
    ? daily.map((_, index) => index)
    : [0, Math.round((daily.length - 1) / 3), Math.round(((daily.length - 1) * 2) / 3), daily.length - 1]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-slate-600">
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Revenue collected</span>
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-amber-500" />Expenses recorded</span>
      </div>
      <div className="overflow-x-auto">
        <svg
          className="min-w-[640px] w-full"
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          role="img"
          aria-label="Daily collected revenue and recorded expenses"
        >
          {[0, 1, 2, 3].map((line) => {
            const y = 16 + line * 60
            return <line key={line} x1="16" x2={chart.width - 16} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 5" />
          })}
          <path d={chart.revenuePath} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d={chart.expensePath} fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {labelIndexes.map((index) => (
            <text
              key={daily[index].date}
              x={16 + (index / Math.max(daily.length - 1, 1)) * (chart.width - 32)}
              y={chart.height - 1}
              textAnchor={index === 0 ? 'start' : index === daily.length - 1 ? 'end' : 'middle'}
              className="fill-slate-400 text-[11px] font-medium"
            >
              {formatDay(daily[index].date)}
            </text>
          ))}
        </svg>
      </div>
      {daily.length > 0 && (
        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
          <div><p className="text-slate-500">Room revenue</p><p className="mt-1 font-extrabold text-slate-900">{formatPrice(daily.reduce((sum, day) => sum + day.roomRevenue, 0))}</p></div>
          <div><p className="text-slate-500">Dining revenue</p><p className="mt-1 font-extrabold text-slate-900">{formatPrice(daily.reduce((sum, day) => sum + day.diningRevenue, 0))}</p></div>
          <div><p className="text-slate-500">Expenses</p><p className="mt-1 font-extrabold text-slate-900">{formatPrice(daily.reduce((sum, day) => sum + day.expenses, 0))}</p></div>
          <div><p className="text-slate-500">Bookings created</p><p className="mt-1 font-extrabold text-slate-900">{daily.reduce((sum, day) => sum + day.bookings, 0)}</p></div>
        </div>
      )}
    </div>
  )
}

export default function ManagerAnalyticsPage() {
  const initialRange = getPresetRange(30)
  const [startDate, setStartDate] = useState(initialRange.startDate)
  const [endDate, setEndDate] = useState(initialRange.endDate)
  const [preset, setPreset] = useState<Preset>(30)
  const [report, setReport] = useState<AnalyticsReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadReport() {
      setLoading(true)
      setError('')
      try {
        const query = new URLSearchParams({ startDate, endDate })
        const response = await fetch(`/api/manager/analytics?${query}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          signal: controller.signal,
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Unable to load analytics')
        setReport(result)
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load analytics')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadReport()
    return () => controller.abort()
  }, [startDate, endDate, refreshKey])

  function choosePreset(days: 7 | 30 | 90) {
    const range = getPresetRange(days)
    setPreset(days)
    setStartDate(range.startDate)
    setEndDate(range.endDate)
  }

  function downloadCsv() {
    if (!report) return
    const headers = ['Date', 'Bookings created', 'Room revenue (PKR)', 'Dining revenue (PKR)', 'Total revenue (PKR)', 'Expenses (PKR)', 'Operating profit (PKR)']
    const rows = report.daily.map((day) => {
      const revenue = day.roomRevenue + day.diningRevenue
      return [
        day.date,
        day.bookings,
        day.roomRevenue.toFixed(2),
        day.diningRevenue.toFixed(2),
        revenue.toFixed(2),
        day.expenses.toFixed(2),
        (revenue - day.expenses).toFixed(2),
      ]
    })
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `hotel-analytics-${report.range.startDate}-to-${report.range.endDate}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const summary = report?.summary
  const ratingStars = summary ? Math.max(0, Math.min(5, Math.round(summary.averageRating))) : 0
  const cards = summary ? [
    { label: 'Collected revenue', value: formatPrice(summary.totalRevenue), note: 'Paid rooms + delivered dining', color: 'emerald' },
    { label: 'Operating expenses', value: formatPrice(summary.totalExpenses), note: 'Expenses in selected period', color: 'amber' },
    { label: 'Operating profit', value: formatPrice(summary.operatingProfit), note: 'Revenue minus expenses', color: summary.operatingProfit >= 0 ? 'blue' : 'rose' },
    { label: 'Bookings created', value: summary.totalBookings.toLocaleString(), note: `${summary.confirmedBookings} confirmed or completed`, color: 'violet' },
  ] : []

  const colorClasses: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-blue-50 text-blue-700',
    rose: 'bg-rose-50 text-rose-700',
    violet: 'bg-violet-50 text-violet-700',
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">Performance overview</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Analytics &amp; Reports</h1>
            <p className="mt-2 text-sm text-slate-500">
              {report ? [report.hotel.name, report.hotel.city, report.hotel.country].filter(Boolean).join(' · ') : 'Track bookings, collected revenue, and operating costs.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => choosePreset(days)}
                aria-pressed={preset === days}
                className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition ${
                  preset === days ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                }`}
              >
                {days} days
              </button>
            ))}
            <button
              type="button"
              onClick={downloadCsv}
              disabled={!report}
              className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export CSV
            </button>
          </div>
        </header>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5 text-xs font-bold text-slate-600">
            Start date
            <input
              type="date"
              value={startDate}
              max={endDate}
              onChange={(event) => { setStartDate(event.target.value); setPreset('custom') }}
              className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1.5 text-xs font-bold text-slate-600">
            End date
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={toDateInputValue(new Date())}
              onChange={(event) => { setEndDate(event.target.value); setPreset('custom') }}
              className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <div className="rounded-lg bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-500 sm:min-w-56">
            Reports are based on activity created within the selected dates.
          </div>
        </div>

        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-semibold">{error}</p>
            <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="rounded-lg border border-rose-300 px-3 py-2 text-xs font-bold hover:bg-rose-100">
              Retry
            </button>
          </div>
        )}

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm font-semibold text-slate-500">
            Loading hotel performance...
          </div>
        )}

        {!loading && report && summary && (
          <>
            <section aria-label="Hotel performance summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-500">{card.label}</p>
                      <p className="mt-2 text-2xl font-black tracking-tight text-slate-900">{card.value}</p>
                    </div>
                    <span className={`rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide ${colorClasses[card.color]}`}>
                      {card.label === 'Operating profit' ? (summary.operatingProfit >= 0 ? 'Net +' : 'Net -') : 'Period'}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{card.note}</p>
                </article>
              ))}
            </section>

            <section className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                  <h2 className="text-lg font-extrabold">Revenue &amp; expenses</h2>
                  <p className="mt-1 text-xs text-slate-500">Daily amounts are grouped by booking, order, or expense date.</p>
                </div>
                <RevenueChart daily={report.daily} />
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold">Guest feedback</h2>
                    <p className="mt-1 text-xs text-slate-500">Reviews submitted in this period</p>
                  </div>
                  <span className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-extrabold text-amber-800">{summary.reviewCount} reviews</span>
                </div>
                <div className="mt-7 flex items-end gap-3">
                  <p className="text-5xl font-black tracking-tight">{summary.averageRating.toFixed(1)}</p>
                  <p className="pb-1 text-sm font-bold text-amber-500" aria-label={`${summary.averageRating.toFixed(1)} out of 5 stars`}>
                    {'★'.repeat(ratingStars)}{'☆'.repeat(5 - ratingStars)}
                  </p>
                </div>
                <p className="mt-2 text-xs text-slate-500">out of 5.0 average rating</p>
                <div className="mt-7 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5">
                  <div><p className="text-xs text-slate-500">Room revenue</p><p className="mt-1 font-extrabold">{formatPrice(summary.roomRevenue)}</p></div>
                  <div><p className="text-xs text-slate-500">Dining revenue</p><p className="mt-1 font-extrabold">{formatPrice(summary.diningRevenue)}</p></div>
                  <div><p className="text-xs text-slate-500">Paid bookings</p><p className="mt-1 font-extrabold">{summary.paidBookingCount}</p></div>
                  <div><p className="text-xs text-slate-500">Cancelled</p><p className="mt-1 font-extrabold">{summary.cancelledBookings}</p></div>
                </div>
              </article>
            </section>

            <section className="grid gap-6 xl:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold">Booking status</h2>
                    <p className="mt-1 text-xs text-slate-500">All reservations created in this period</p>
                  </div>
                  <span className="text-2xl font-black">{summary.totalBookings}</span>
                </div>
                {report.statusBreakdown.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No bookings for these dates.</p>
                ) : (
                  <div className="space-y-4">
                    {report.statusBreakdown.map(({ status, count }) => {
                      const percentage = summary.totalBookings ? (count / summary.totalBookings) * 100 : 0
                      return (
                        <div key={status}>
                          <div className="mb-1.5 flex justify-between text-xs">
                            <span className="font-bold text-slate-700">{titleCase(status)}</span>
                            <span className="font-semibold text-slate-500">{count} <span className="text-slate-400">({Math.round(percentage)}%)</span></span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                  <h2 className="text-lg font-extrabold">Most booked room types</h2>
                  <p className="mt-1 text-xs text-slate-500">Excludes cancelled reservations</p>
                </div>
                {report.topRoomTypes.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No room type activity for these dates.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {report.topRoomTypes.map((roomType, index) => (
                      <div key={roomType.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-black text-slate-600">{index + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-800">{roomType.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{roomType.bookings} bookings</p>
                        </div>
                        <p className="text-right text-xs font-extrabold text-slate-800">{formatPrice(roomType.revenue)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-1 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h2 className="text-lg font-extrabold">Recent bookings</h2>
                  <p className="mt-1 text-xs text-slate-500">Latest reservations created during the selected period</p>
                </div>
                <span className="text-xs font-bold text-slate-500">{report.range.startDate} – {report.range.endDate}</span>
              </div>
              {report.recentBookings.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No bookings to show for this date range.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3 font-extrabold">Guest</th>
                        <th className="px-6 py-3 font-extrabold">Room</th>
                        <th className="px-6 py-3 font-extrabold">Stay</th>
                        <th className="px-6 py-3 font-extrabold">Booking status</th>
                        <th className="px-6 py-3 font-extrabold">Payment</th>
                        <th className="px-6 py-3 text-right font-extrabold">Booking total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.recentBookings.map((booking) => (
                        <tr key={booking.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4 font-bold text-slate-800">{booking.guestName}</td>
                          <td className="px-6 py-4 text-slate-600">{booking.roomType} · {booking.roomNumber}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-slate-600">{formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}</td>
                          <td className="px-6 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-700">{titleCase(booking.status)}</span></td>
                          <td className="px-6 py-4 text-slate-600">{titleCase(booking.paymentStatus)}</td>
                          <td className="px-6 py-4 text-right font-extrabold text-slate-800">{formatPrice(booking.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <p className="text-center text-[11px] leading-relaxed text-slate-400">
              Revenue includes successful payments (or bookings marked paid) and delivered food orders.
              Profit is revenue minus expenses recorded for the selected dates.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
