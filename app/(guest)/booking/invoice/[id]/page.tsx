"use client"

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface InvoiceData {
  invoiceNumber: string
  issuedAt: string
  hotel: {
    name: string
    address: string
    city: string
    country: string
    phone: string
    email: string
  }
  guest: {
    name: string
    email: string
    phone: string
  }
  stay: {
    bookingId: number
    roomNumber: string
    roomTypeName: string
    floor: number
    checkIn: string
    checkOut: string
    nights: number
    basePrice: number
    roomTotal: number
    status: string
  }
  itemizedServices: Array<{ description: string; category: string; amount: number }>
  subtotal: number
  discountAmount: number
  discountPercentage?: number
  taxAmount: number
  grandTotal: number
  paymentStatus: string
  isPaid: boolean
}

export default function BookingInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [invoice, setInvoice] = useState<InvoiceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchInvoice()
  }, [resolvedParams.id])

  async function fetchInvoice() {
    try {
      setLoading(true)
      const res = await fetch(`/api/bookings/${resolvedParams.id}/invoice`)
      const data = await res.json()

      if (data.success && data.invoice) {
        setInvoice(data.invoice)
      } else {
        setError(data.error || 'Failed to load invoice details')
      }
    } catch {
      setError('Network error while generating invoice.')
    } finally {
      setLoading(false)
    }
  }

  function handlePrintDownload() {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center space-y-3 font-sans p-6">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Generating Official PDF Tax Invoice...</p>
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-200 text-center max-w-md space-y-4">
          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-2xl mx-auto font-bold">
            ⚠️
          </div>
          <h2 className="font-extrabold text-lg text-slate-900">Invoice Unavailable</h2>
          <p className="text-xs text-slate-600 font-medium">{error || 'Unable to retrieve invoice'}</p>
          <button
            onClick={() => router.back()}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all"
          >
            ← Return Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8 font-sans">
      {/* NO-PRINT HEADER BAR */}
      <div className="max-w-4xl mx-auto mb-6 print:hidden flex flex-wrap items-center justify-between gap-4 bg-slate-900 text-white p-4 sm:p-6 rounded-3xl shadow-xl border border-slate-800">
        <div>
          <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">
            Official Guest Tax Invoice
          </span>
          <h1 className="text-xl font-bold text-white mt-0.5">
            Booking #{invoice.stay.bookingId} — Invoice Ready
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-all border border-slate-700 cursor-pointer"
          >
            ← Back
          </button>
          <button
            onClick={handlePrintDownload}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>📥 Download / Print PDF Invoice</span>
          </button>
        </div>
      </div>

      {/* OFFICIAL PRINTABLE PDF INVOICE DOCUMENT */}
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl p-8 sm:p-12 border border-slate-200 text-slate-900 print:shadow-none print:border-none print:rounded-none print:p-0 print:max-w-none space-y-8">
        
        {/* INVOICE HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-900 pb-6 gap-6">
          <div>
            <span className="font-serif text-3xl text-slate-900 tracking-tight font-bold block">
              LuxeStay
            </span>
            <span className="text-[10px] font-extrabold text-emerald-800 tracking-[0.25em] uppercase block -mt-1">
              LUXURY HOSPITALITY PORTAL
            </span>
            <p className="text-xs text-slate-500 font-medium mt-2 max-w-xs leading-relaxed">
              {invoice.hotel.name}<br />
              {invoice.hotel.address}, {invoice.hotel.city}, {invoice.hotel.country}<br />
              Tel: {invoice.hotel.phone} • Email: {invoice.hotel.email}
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1">
            <span className="px-3.5 py-1 bg-amber-100 text-amber-950 border border-amber-300 rounded-full text-[11px] font-black uppercase tracking-wider inline-block">
              OFFICIAL TAX INVOICE
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              {invoice.invoiceNumber}
            </h2>
            <p className="text-xs text-slate-500 font-bold">
              Issued Date: {new Date(invoice.issuedAt).toLocaleDateString()}
            </p>
            <div className="pt-1">
              <span className={`inline-block text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full ${
                invoice.isPaid ? 'bg-emerald-100 text-emerald-950 border border-emerald-300' : 'bg-amber-100 text-amber-950 border border-amber-300'
              }`}>
                ✓ {invoice.paymentStatus}
              </span>
            </div>
          </div>
        </div>

        {/* BILLING & GUEST DETAILS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
              BILLED TO GUEST:
            </span>
            <h3 className="font-extrabold text-base text-slate-900">{invoice.guest.name}</h3>
            <p className="text-slate-600 font-medium">{invoice.guest.email}</p>
            <p className="text-slate-600 font-medium">{invoice.guest.phone}</p>
          </div>

          <div className="space-y-1 border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-6">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
              STAY & ROOM ACCOMMODATIONS:
            </span>
            <p className="text-slate-900 font-bold">
              Room Unit: <strong className="text-emerald-800">#{invoice.stay.roomNumber}</strong> ({invoice.stay.roomTypeName})
            </p>
            <p className="text-slate-700 font-medium">Floor Level: Floor {invoice.stay.floor}</p>
            <p className="text-slate-700 font-medium">
              Check-In: <strong>{new Date(invoice.stay.checkIn).toLocaleDateString()}</strong>
            </p>
            <p className="text-slate-700 font-medium">
              Check-Out: <strong>{new Date(invoice.stay.checkOut).toLocaleDateString()}</strong> ({invoice.stay.nights} Night Stay)
            </p>
          </div>
        </div>

        {/* ITEMIZED SERVICES & CHARGES TABLE */}
        <div className="space-y-3">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Itemized Stay & Service Breakdown
          </h3>

          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white uppercase text-[10px] font-extrabold tracking-wider border-b border-slate-800">
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Item Description</th>
                  <th className="py-3.5 px-4 text-right">Amount (PKR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 font-medium">
                {invoice.itemizedServices.map((item, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                    <td className="py-3.5 px-4 font-bold text-slate-600 text-[11px] uppercase">{item.category}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{item.description}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                      PKR {item.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FINANCIAL SUMMARY TOTALS */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end pt-4 border-t-2 border-slate-200 gap-6">
          <div className="space-y-1 text-xs text-slate-500 max-w-sm">
            <span className="font-bold text-slate-800 uppercase block text-[10px]">Payment & Guarantee Terms:</span>
            <p className="leading-relaxed">
              This invoice serves as an official proof of payment and stay completion for LuxeStay Grand Resort & Spa. All rates include 5% Govt luxury tax and concierge services.
            </p>
          </div>

          <div className="w-full sm:w-80 bg-slate-900 text-white p-5 rounded-2xl space-y-2.5 shadow-md">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Subtotal Amount:</span>
              <span className="font-bold text-white">PKR {invoice.subtotal.toLocaleString()}</span>
            </div>

            {invoice.discountAmount > 0 && (
              <div className="flex justify-between text-xs text-emerald-400 font-bold">
                <span>Manager Approved Discount ({invoice.discountPercentage}% OFF):</span>
                <span>- PKR {invoice.discountAmount.toLocaleString()}</span>
              </div>
            )}

            <div className="flex justify-between text-xs text-slate-300">
              <span>Government Luxury Tax (5%):</span>
              <span className="font-bold text-white">PKR {invoice.taxAmount.toLocaleString()}</span>
            </div>

            <div className="border-t border-slate-700 pt-2.5 flex justify-between items-center text-sm font-black text-white">
              <span className="uppercase text-amber-400 text-xs">Final Grand Total:</span>
              <span className="text-xl text-emerald-400">PKR {invoice.grandTotal.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* AUTHORIZED STAMP & SIGNATURE FOOTER */}
        <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="text-center sm:text-left space-y-1">
            <span className="font-serif text-lg text-slate-900 font-bold block">LuxeStay Hospitality</span>
            <p className="text-[11px] font-medium">Thank you for staying with LuxeStay Grand Resort & Spa!</p>
          </div>

          <div className="text-center sm:text-right space-y-1">
            <div className="w-44 h-12 border-b-2 border-slate-400 mx-auto sm:ml-auto flex items-end justify-center pb-1">
              <span className="font-serif italic text-sm text-slate-800 font-bold">Alex Mercer</span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
              Authorized Hotel Manager Signature & Seal
            </span>
          </div>
        </div>

      </div>
    </div>
  )
}
