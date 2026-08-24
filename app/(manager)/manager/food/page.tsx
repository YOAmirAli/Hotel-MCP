"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface FoodItem {
  id: number
  hotelId: number
  name: string
  description?: string
  category: string
  price: number
  imageUrl?: string
  isAvailable: boolean
}

export default function ManagerFoodPage() {
  const [foodItems, setFoodItems] = useState<FoodItem[]>([])
  const [diningFacilities, setDiningFacilities] = useState<string[]>([])
  const [hasDining, setHasDining] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Edit modal
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null)

  // New dish form
  const [newDish, setNewDish] = useState({
    name: '',
    category: 'breakfast',
    price: '',
    description: '',
    imageUrl: '',
  })

  useEffect(() => {
    fetchFood()
  }, [])

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text })
    setTimeout(() => setToastMessage(null), 3500)
  }

  async function fetchFood() {
    try {
      const res = await fetch('/api/manager/food', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        setFoodItems(data.data || [])
        setDiningFacilities(data.diningFacilities || [])
        setHasDining(data.hasDining || false)
      }
    } catch {
      showToast('error', 'Failed to load food menu items')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddDish(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/manager/food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          ...newDish,
          price: Number(newDish.price),
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `"${newDish.name}" added to menu!`)
        setShowAddForm(false)
        setNewDish({ name: '', category: 'breakfast', price: '', description: '', imageUrl: '' })
        await fetchFood()
      } else {
        showToast('error', data.error || 'Failed to add dish')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdateDish(e: React.FormEvent) {
    e.preventDefault()
    if (!editingItem) return
    setSaving(true)
    try {
      const res = await fetch(`/api/manager/food/${editingItem.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          name: editingItem.name,
          category: editingItem.category,
          price: Number(editingItem.price),
          description: editingItem.description,
          imageUrl: editingItem.imageUrl,
          isAvailable: editingItem.isAvailable,
        }),
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `Dish "${editingItem.name}" updated!`)
        setEditingItem(null)
        await fetchFood()
      } else {
        showToast('error', data.error || 'Failed to update dish')
      }
    } catch {
      showToast('error', 'Network error occurred')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteDish(id: number, name: string) {
    if (!confirm(`Are you sure you want to delete "${name}" from the menu?`)) return
    try {
      const res = await fetch(`/api/manager/food/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      const data = await res.json()
      if (data.success) {
        showToast('success', `"${name}" removed from menu.`)
        await fetchFood()
      } else {
        showToast('error', data.error || 'Failed to delete dish')
      }
    } catch {
      showToast('error', 'Network error occurred')
    }
  }

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-gray-200 text-center text-gray-500">
        <p>Loading Food & Dining Menu...</p>
      </div>
    )
  }

  const categories = ['all', 'breakfast', 'lunch', 'dinner', 'snack', 'beverage', 'dessert']
  const filteredItems = foodItems.filter(
    (item) => selectedCategory === 'all' || item.category === selectedCategory
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* TOAST MESSAGE */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg border text-white font-medium text-sm flex items-center gap-2 ${
            toastMessage.type === 'success' ? 'bg-emerald-800 border-emerald-600' : 'bg-red-800 border-red-600'
          }`}
        >
          <span>{toastMessage.type === 'success' ? '✓' : '⚠'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
            Restaurant & Kitchen
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">
            Dining & Food Menu Management
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Configure meal categories, dishes, prices in PKR, photos, and guest room-dining options.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/manager"
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-lg transition-all"
          >
            ← Dashboard
          </Link>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm transition-all"
          >
            {showAddForm ? 'Cancel' : '+ Add New Dish'}
          </button>
        </div>
      </div>

      {/* DINING FACILITIES BADGES */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Active Dining Facilities:</span>
        <div className="flex flex-wrap gap-2">
          {diningFacilities && diningFacilities.length > 0 ? (
            diningFacilities.map((f, i) => (
              <span key={i} className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold">
                🍽️ {f}
              </span>
            ))
          ) : (
            <span className="text-xs text-gray-400">All Dining Services Active</span>
          )}
        </div>
      </div>

      {/* ADD NEW DISH FORM */}
      {showAddForm && (
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-amber-300 shadow-md space-y-4">
          <h3 className="font-bold text-gray-900 text-base border-b pb-2">Add New Menu Dish</h3>

          <form onSubmit={handleAddDish} className="space-y-4 max-w-2xl text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Dish Name *</label>
              <input
                type="text"
                value={newDish.name}
                onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                placeholder="e.g. Royal Chicken Biryani"
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded text-sm font-semibold"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Meal Category *</label>
                <select
                  value={newDish.category}
                  onChange={(e) => setNewDish({ ...newDish, category: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded text-sm font-semibold"
                >
                  <option value="breakfast">🥐 Breakfast</option>
                  <option value="lunch">🍲 Lunch</option>
                  <option value="dinner">🍛 Dinner</option>
                  <option value="snack">🥪 Snacks & Quick Bites</option>
                  <option value="beverage">🥤 Beverage</option>
                  <option value="dessert">🍰 Dessert</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Price / Total Charges (PKR) *</label>
                <input
                  type="number"
                  value={newDish.price}
                  onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                  placeholder="1500"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded text-sm font-bold text-emerald-800"
                  required
                  min="0"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Culinary Description & Ingredients *</label>
              <textarea
                value={newDish.description}
                onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                placeholder="Describe key ingredients, preparation method, sides, and serving details..."
                rows={3}
                required
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded text-sm"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold uppercase"
              >
                {saving ? 'Adding...' : 'Add Dish to Menu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATEGORY FILTER TABS */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize transition-all flex items-center gap-1.5 ${
              selectedCategory === cat
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <span>{cat === 'all' ? '🍽️ All Dishes' : cat === 'breakfast' ? '🥐 Breakfast' : cat === 'lunch' ? '🍲 Lunch' : cat === 'dinner' ? '🍛 Dinner' : cat === 'snack' ? '🥪 Snacks' : cat === 'dessert' ? '🍰 Desserts' : '🥤 Beverages'}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${selectedCategory === cat ? 'bg-amber-800 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {cat === 'all' ? foodItems.length : foodItems.filter(i => i.category.toLowerCase() === cat).length}
            </span>
          </button>
        ))}
      </div>

      {/* FOOD MENU GRID */}
      {filteredItems.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-gray-200 text-center text-gray-500">
          <p className="font-semibold text-gray-700">No Food Items in this Category</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="mt-3 px-4 py-2 bg-amber-600 text-white font-bold text-xs rounded-lg"
          >
            + Add First Dish
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((dish) => (
            <div key={dish.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:border-amber-400 hover:shadow-md transition-all">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200">
                    {dish.category === 'breakfast' ? '🥐 Breakfast' : dish.category === 'lunch' ? '🍲 Lunch' : dish.category === 'dinner' ? '🍛 Dinner' : dish.category === 'snack' ? '🥪 Snack' : dish.category === 'dessert' ? '🍰 Dessert' : '🥤 Beverage'}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${dish.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                    {dish.isAvailable ? '● Available' : '○ Out of Stock'}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-gray-900 text-lg leading-snug">{dish.name}</h3>
                  {dish.description && (
                    <p className="text-xs text-gray-600 leading-relaxed mt-1.5">
                      {dish.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-gray-400 block">Price</span>
                  <span className="font-bold text-emerald-700 text-base">
                    PKR {dish.price.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <button
                    onClick={() => setEditingItem(dish)}
                    className="font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteDish(dish.id, dish.name)}
                    className="font-bold text-rose-600 hover:text-rose-800 underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* EDIT MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-base">Edit Dish: {editingItem.name}</h3>
              <button
                onClick={() => setEditingItem(null)}
                className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateDish} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Dish Name</label>
                <input
                  type="text"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full p-2 border rounded font-bold text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category</label>
                  <select
                    value={editingItem.category}
                    onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                    className="w-full p-2 border rounded font-semibold"
                  >
                    <option value="breakfast">🥐 Breakfast</option>
                    <option value="lunch">🍲 Lunch</option>
                    <option value="dinner">🍛 Dinner</option>
                    <option value="snack">🥪 Snacks & Quick Bites</option>
                    <option value="beverage">🥤 Beverage</option>
                    <option value="dessert">🍰 Dessert</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Price (PKR)</label>
                  <input
                    type="number"
                    value={editingItem.price}
                    onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                    className="w-full p-2 border rounded font-bold text-emerald-800"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Culinary Description & Ingredients</label>
                <textarea
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  rows={3}
                  className="w-full p-2 border rounded"
                />
              </div>

              <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingItem.isAvailable}
                  onChange={(e) => setEditingItem({ ...editingItem, isAvailable: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span>Available for In-Room Ordering</span>
              </label>

              <div className="pt-2 flex justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold uppercase cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Update Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
