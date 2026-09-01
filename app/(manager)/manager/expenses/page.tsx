"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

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

const EXPENSE_CATEGORIES = [
  { id: 'utilities', label: '⚡ Utilities (Electricity, Water, Gas)' },
  { id: 'maintenance', label: '🛠️ Repairs & Property Maintenance' },
  { id: 'payroll', label: '💼 Staff Payroll & Salaries' },
  { id: 'dining', label: '🍽️ Food & Beverage Supplies' },
  { id: 'supplies', label: '🧹 Housekeeping & Amenities' },
  { id: 'laundry', label: '🧺 Commercial Laundry Service' },
  { id: 'marketing', label: '📢 Marketing & Advertising' },
  { id: 'misc', label: '📦 Miscellaneous Operational Costs' },
]

export default function ManagerExpensePage() {
  const [expenses, setExpenses] = useState<ExpenseItem[]>([])
  const [stats, setStats] = useState({ totalExpenses: 0, count: 0, byCategory: {} as Record<string, number> })
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Add Expense Modal Form
  const [showAddModal, setShowAddModal] = useState(false)
  const [addingExpense, setAddingExpense] = useState(false)
  const [form, setForm] = useState({
    title: '',
    category: 'utilities',
    amount: '',
    paymentMethod: 'Cash',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  })

  // PDF Expense Report Date Range Modal State
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportForm, setReportForm] = useState({
    startDate: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    category: 'all',
  })

  useEffect(() => {
    fetchExpenses()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchExpenses() {
    try {
      const res = await fetch('/api/manager/expenses', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setExpenses(data.expenses || [])
        setStats(data.stats || { totalExpenses: 0, count: 0, byCategory: {} })
      }
    } catch (e) {
      console.error('Error fetching expenses:', e)
      showToast('error', 'Failed to load expense records')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.amount) {
      showToast('error', 'Please fill in the expense title and amount')
      return
    }

    setAddingExpense(true)
    try {
      const res = await fetch('/api/manager/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      if (data.success) {
        showToast('success', data.message || 'Expense recorded successfully!')
        setShowAddModal(false)
        setForm({
          title: '',
          category: 'utilities',
          amount: '',
          paymentMethod: 'Cash',
          date: new Date().toISOString().split('T')[0],
          notes: '',
        })
        await fetchExpenses()
      } else {
        showToast('error', data.error || 'Failed to record expense')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setAddingExpense(false)
    }
  }

  async function handleDeleteExpense(id: number) {
    if (!confirm('Are you sure you want to delete this expense record?')) return

    try {
      const res = await fetch(`/api/manager/expenses?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', 'Expense record deleted')
        await fetchExpenses()
      } else {
        showToast('error', data.error || 'Failed to delete expense')
      }
    } catch {
      showToast('error', 'Network error occurred')
    }
  }

  const filteredExpenses = expenses.filter((e) => {
    const matchesCategory = selectedCategory === 'all' || e.category === selectedCategory
    const matchesQuery =
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.notes && e.notes.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCategory && matchesQuery
  })

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-gray-200 text-center text-gray-500 font-medium">
        <p>Loading expense tracking console...</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl shadow-xl border text-white font-bold text-sm flex items-center gap-2.5 animate-fade-in ${
            toastMessage.type === 'success' ? 'bg-emerald-900 border-emerald-600' : 'bg-rose-900 border-rose-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠️'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
            Financial Governance
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">
            Property Operational Expense Tracking
          </h1>
          <p className="text-gray-500 text-xs md:text-sm mt-0.5">
            Log, analyze, and manage property operational expenditures across categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/manager"
            className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-all"
          >
            ← Dashboard
          </Link>
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>📄 Generate PDF Report</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
          >
            + Record Expense
          </button>
        </div>
      </div>

      {/* METRIC SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Expenditures</span>
          <p className="text-2xl md:text-3xl font-black text-rose-700">
            PKR {stats.totalExpenses.toLocaleString()}
          </p>
          <p className="text-[11px] text-gray-400 font-medium">{stats.count} Recorded Expense Entries</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-1 sm:col-span-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Expenses by Category</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {EXPENSE_CATEGORIES.slice(0, 4).map((cat) => (
              <div key={cat.id} className="p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold text-gray-500 uppercase block truncate">{cat.label.split(' ')[1]}</span>
                <span className="font-extrabold text-slate-900">
                  PKR {(stats.byCategory[cat.id] || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FILTER & TABLE SECTION */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <span className="font-bold text-gray-600 shrink-0">Category:</span>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
                selectedCategory === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
                  selectedCategory === c.id ? 'bg-slate-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {c.label.split(' ')[0]} {c.label.split(' ')[1]}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Search expenses by title or note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
            />
          </div>
        </div>

        {/* EXPENSES TABLE */}
        {filteredExpenses.length === 0 ? (
          <div className="p-8 text-center bg-gray-50 rounded-xl border border-gray-200 text-gray-500 text-xs font-medium">
            No expense records found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Title & Description</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Payment Method</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-slate-800">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">
                      <div>{exp.title}</div>
                      {exp.notes && <div className="text-[11px] text-gray-400 font-normal">{exp.notes}</div>}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-bold capitalize">
                        {exp.category}
                      </span>
                    </td>
                    <td className="p-3.5 font-black text-rose-700 text-sm">
                      PKR {exp.amount.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-slate-600 font-semibold">{exp.paymentMethod}</td>
                    <td className="p-3.5 text-slate-500">{new Date(exp.date).toLocaleDateString()}</td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="text-rose-600 hover:text-rose-800 font-bold text-[11px] hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD EXPENSE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border border-gray-200 space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded">Financial Log</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Record Property Operational Expense</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-all"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Expense Title / Description *</label>
                <input
                  type="text"
                  placeholder="e.g. Generator Fuel, Housekeeping Linens, Utility Bill"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Amount (PKR) *</label>
                  <input
                    type="number"
                    placeholder="e.g. 25000"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-bold text-rose-700 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="Cash">💵 Cash</option>
                    <option value="Bank Transfer">🏦 Bank Transfer</option>
                    <option value="Credit Card">💳 Credit Card</option>
                    <option value="Cheque">📄 Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Expense Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-medium outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Notes / Vendor Details (Optional)</label>
                <textarea
                  placeholder="Optional receipt number, vendor name, or additional details..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-1/2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingExpense}
                  className="w-1/2 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md"
                >
                  {addingExpense ? 'Recording...' : 'Save Expense Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FINANCIAL EXPENSE PDF REPORT DATE RANGE MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-5 animate-slide-up text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center justify-center font-bold text-xl">
                  📄
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                    PDF Financial Audit Report
                  </span>
                  <h3 className="font-extrabold text-lg text-slate-900 mt-0.5">Select Date Range</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                setShowReportModal(false)
                const query = new URLSearchParams({
                  startDate: reportForm.startDate,
                  endDate: reportForm.endDate,
                  category: reportForm.category,
                })
                window.open(`/manager/expenses/report?${query.toString()}`, '_blank')
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-extrabold text-slate-700 uppercase tracking-wider mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={reportForm.startDate}
                    onChange={(e) => setReportForm({ ...reportForm, startDate: e.target.value })}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs font-bold text-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 uppercase tracking-wider mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={reportForm.endDate}
                    onChange={(e) => setReportForm({ ...reportForm, endDate: e.target.value })}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs font-bold text-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 uppercase tracking-wider mb-1">
                  Category Filter
                </label>
                <select
                  value={reportForm.category}
                  onChange={(e) => setReportForm({ ...reportForm, category: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-emerald-500"
                >
                  <option value="all">All Operational Categories</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>📄 Generate PDF Report ➔</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
