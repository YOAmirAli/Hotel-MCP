"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ImageUpload from '@/components/ui/ImageUpload'
import { standardizeHotelAddress } from '@/lib/utils/addressFormatter'

interface RoomTypeForm {
  name: string
  basePrice: number
  capacity: number
  imageUrl: string
  roomCount: number
}

interface FoodItemForm {
  name: string
  category: string
  price: number
  description: string
  imageUrl: string
}

export default function RegisterHotelWizardPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Step 1: Manager
  const [managerForm, setManagerForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })

  const [showManagerPassword, setShowManagerPassword] = useState(false)
  const [showManagerConfirmPassword, setShowManagerConfirmPassword] = useState(false)
  const [showRecPasswords, setShowRecPasswords] = useState<{ [index: number]: boolean }>({})

  // Optional Receptionists
  const [receptionists, setReceptionists] = useState<{
    firstName: string
    lastName: string
    email: string
    phone: string
    password: string
    emailError?: string
  }[]>([])

  const handleAddReceptionist = () => {
    setReceptionists([
      ...receptionists,
      { firstName: '', lastName: '', email: '', phone: '', password: 'Password123!', emailError: '' },
    ])
  }

  const handleRemoveReceptionist = (index: number) => {
    setReceptionists(receptionists.filter((_, idx) => idx !== index))
  }

  const handleUpdateReceptionist = (index: number, field: string, value: string) => {
    const updated = [...receptionists]
    ;(updated[index] as any)[field] = value

    if (field === 'email') {
      const emailTrim = value.trim()
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (emailTrim && !emailRegex.test(emailTrim)) {
        updated[index].emailError = 'Invalid email address. Please enter a valid email address.'
      } else {
        updated[index].emailError = ''
      }
    }
    setReceptionists(updated)
  }

  const handleBlurReceptionistEmail = async (index: number) => {
    const rec = receptionists[index]
    if (!rec || !rec.email.trim()) return
    const emailTrim = rec.email.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailTrim)) {
      const updated = [...receptionists]
      updated[index].emailError = 'Invalid email address. Please enter a valid email address.'
      setReceptionists(updated)
      return
    }
    try {
      const res = await fetch(`/api/auth/check-email?email=${encodeURIComponent(emailTrim)}`)
      const data = await res.json()
      const updated = [...receptionists]
      if (data.exists) {
        updated[index].emailError = `This email address (${emailTrim}) is already registered.`
      } else {
        updated[index].emailError = ''
      }
      setReceptionists(updated)
    } catch (e) {}
  }

  // Step 2: Hotel & Building (One-time floor & room limits setup)
  const [hotelForm, setHotelForm] = useState({
    name: '',
    description: '',
    address: '',
    city: 'Islamabad',
    country: 'Pakistan',
    phone: '',
    email: '',
    website: '',
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop',
    totalFloors: 2,
    floorLimits: { '1': 20, '2': 15 } as Record<string, number | string>,
    totalRoomsCapacity: 35,
    services: [
      'Free High-Speed WiFi',
      'Valet Parking',
      '24/7 Front Desk',
      'Air Conditioning',
      'Room Service',
    ],
  })

  // Available service options (NO Spa, NO Gym)
  const serviceOptions = [
    'Free High-Speed WiFi',
    'Valet Parking',
    'Swimming Pool',
    '24/7 Front Desk',
    'Airport Shuttle',
    'Business Center',
    'Air Conditioning',
    'Laundry & Dry Cleaning',
    'Concierge Service',
    'Room Service',
  ]

  // Step 3: Room Categories
  const [roomTypes, setRoomTypes] = useState<RoomTypeForm[]>([
    {
      name: 'Deluxe King Suite',
      basePrice: 16000,
      capacity: 2,
      imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&auto=format&fit=crop',
      roomCount: 3,
    },
    {
      name: 'Executive Club Suite',
      basePrice: 25000,
      capacity: 4,
      imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&auto=format&fit=crop',
      roomCount: 3,
    },
  ])

  // Step 4: Food & Dining Facilities
  const [hasDining, setHasDining] = useState(true)
  const [diningFacilities, setDiningFacilities] = useState<string[]>([
    'Breakfast',
    'Lunch',
    'Dinner',
    '24/7 Room Dining',
  ])

  const diningFacilityOptions = [
    'Breakfast',
    'Lunch',
    'Dinner',
    'High Tea',
    '24/7 Room Dining',
    'Grand Buffet',
  ]

  const [foodItems, setFoodItems] = useState<FoodItemForm[]>([
    {
      name: 'Continental Breakfast Platter',
      category: 'breakfast',
      price: 1400,
      description: 'Fresh croissants, farm eggs to order, sausage, butter, jam, and fresh orange juice.',
      imageUrl: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&auto=format&fit=crop',
    },
    {
      name: 'Royal Chicken Biryani Special',
      category: 'lunch',
      price: 1850,
      description: 'Aromatic basmati rice cooked with saffron, tender chicken, mint raita, and fresh salad.',
      imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop',
    },
    {
      name: 'Club Sandwich & Crispy Fries',
      category: 'snack',
      price: 1200,
      description: 'Triple-layer toasted sandwich with grilled chicken, egg, cheese, lettuce, and golden fries.',
      imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&auto=format&fit=crop',
    },
    {
      name: 'Charcoal Grilled Beef Steak',
      category: 'dinner',
      price: 3200,
      description: 'Prime cut tenderloin served with black pepper sauce, mashed potatoes, and sautéed veggies.',
      imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop',
    },
  ])

  // Toggle helper for arrays
  const toggleItem = (list: string[], item: string, setter: (val: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item))
    } else {
      setter([...list, item])
    }
  }

  // Room type handlers
  const handleAddRoomType = () => {
    setRoomTypes([
      ...roomTypes,
      {
        name: 'Presidential Suite',
        basePrice: 45000,
        capacity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop',
        roomCount: 2,
      },
    ])
  }

  const handleUpdateRoomType = (index: number, field: keyof RoomTypeForm, value: any) => {
    const updated = [...roomTypes]
    updated[index] = { ...updated[index], [field]: value }
    setRoomTypes(updated)
  }

  const handleRemoveRoomType = (index: number) => {
    if (roomTypes.length <= 1) {
      alert('At least one room category is required.')
      return
    }
    setRoomTypes(roomTypes.filter((_, i) => i !== index))
  }

  // Food item handlers
  const handleAddFoodItem = () => {
    setFoodItems([
      ...foodItems,
      {
        name: 'Fresh Mint Lemonade',
        category: 'beverage',
        price: 450,
        description: 'Chilled refreshing fresh lemon juice blended with mint leaves and crushed ice.',
        imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop',
      },
    ])
  }

  const handleUpdateFoodItem = (index: number, field: keyof FoodItemForm, value: any) => {
    const updated = [...foodItems]
    updated[index] = { ...updated[index], [field]: value }
    setFoodItems(updated)
  }

  const handleRemoveFoodItem = (index: number) => {
    setFoodItems(foodItems.filter((_, i) => i !== index))
  }

  // Step Validation
  const validateStep = async (step: number): Promise<boolean> => {
    setError('')
    if (step === 1) {
      if (!managerForm.firstName || !managerForm.lastName || !managerForm.email || !managerForm.password || !hotelForm.name.trim()) {
        setError('Please fill in all required manager and hotel details (including Hotel Property Name).')
        return false
      }
      if (managerForm.password.length < 6) {
        setError('Password must be at least 6 characters long.')
        return false
      }
      if (managerForm.password !== managerForm.confirmPassword) {
        setError('Passwords do not match.')
        return false
      }

      // STEP 1 REAL-TIME EMAIL UNIQUENESS CHECK
      try {
        const checkRes = await fetch(`/api/auth/check-email?email=${encodeURIComponent(managerForm.email.trim())}`)
        const checkData = await checkRes.json()
        if (checkData.exists) {
          setError(checkData.reason || `This email address (${managerForm.email}) is already registered. Please log in or use a different email address.`)
          return false
        }
      } catch {
        // Continue if network fails
      }
    } else if (step === 2) {
      if (!hotelForm.name.trim()) {
        setError('Hotel name is required.')
        return false
      }
      if (hotelForm.totalFloors < 1) {
        setError('Hotel must have at least 1 floor.')
        return false
      }
    } else if (step === 3) {
      if (roomTypes.length === 0) {
        setError('Please add at least one room category.')
        return false
      }

      // STEP 3 ROOM CAPACITY VALIDATION
      const totalUnits = roomTypes.reduce((sum, rt) => sum + (Number(rt.roomCount) || 0), 0)
      const totalCapacity = Number(hotelForm.totalRoomsCapacity) || 0

      if (totalUnits > totalCapacity) {
        setError(`Total category room units (${totalUnits}) cannot exceed the total building room capacity (${totalCapacity} rooms). Please reduce room category units or increase building capacity.`)
        return false
      }
    }
    return true
  }

  const nextStep = async () => {
    const isValid = await validateStep(currentStep)
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 5))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const prevStep = () => {
    setError('')
    setCurrentStep((prev) => Math.max(prev - 1, 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Submit Registration
  async function handleSubmit() {
    setLoading(true)
    setError('')

    try {
      const payload = {
        managerFirstName: managerForm.firstName,
        managerLastName: managerForm.lastName,
        managerEmail: managerForm.email,
        managerPhone: managerForm.phone,
        password: managerForm.password,

        receptionists: receptionists.filter((r) => r.firstName.trim() && r.email.trim() && r.password.trim()),

        hotelName: hotelForm.name,
        description: hotelForm.description,
        hotelAddress: hotelForm.address,
        hotelCity: hotelForm.city,
        hotelCountry: hotelForm.country,
        hotelPhone: hotelForm.phone,
        hotelEmail: hotelForm.email,
        hotelWebsite: hotelForm.website,
        imageUrl: hotelForm.imageUrl,
        totalFloors: Math.max(1, Number(hotelForm.totalFloors) || 1),
        totalRoomsCapacity: Math.max(1, Number(hotelForm.totalRoomsCapacity) || 1),
        floorLimits: Object.fromEntries(
          Object.entries(hotelForm.floorLimits).map(([k, v]) => [k, Math.max(1, Number(v) || 1)])
        ),
        services: hotelForm.services,

        roomTypes: roomTypes.map((rt) => ({
          ...rt,
          basePrice: Math.max(0, Number(rt.basePrice) || 15000),
          capacity: Math.max(1, Number(rt.capacity) || 2),
          roomCount: Math.max(1, Number(rt.roomCount) || 1),
        })),
        hasDining,
        diningFacilities: hasDining ? diningFacilities : [],
        foodItems: hasDining
          ? foodItems.map((item) => ({
              ...item,
              price: Math.max(0, Number(item.price) || 0),
            }))
          : [],
      }

      const res = await fetch('/api/auth/register-hotel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (data.success) {
        if (data.requiresVerification) {
          router.push(`/auth/verify-email?email=${encodeURIComponent(managerForm.email)}&role=hotel_manager`)
          return
        }
        if (data.token) {
          localStorage.setItem('token', data.token)
          document.cookie = `token=${data.token}; path=/; max-age=2592000; SameSite=Lax`
          setSuccess(true)
          setTimeout(() => {
            router.push('/manager')
          }, 1500)
        }
      } else {
        setError(data.error || 'Registration failed. Please check your data.')
      }
    } catch {
      setError('Network error occurred during registration. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center text-3xl mx-auto">
            ✓
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Hotel Registered Successfully!</h2>
          <p className="text-sm text-gray-600">
            Your hotel profile, floors, rooms, and dining menu have been configured. Launching your Manager Portal...
          </p>
          <div className="pt-2">
            <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-2xl font-bold text-gray-900 tracking-tight block">
              LuxeStay
            </Link>
            <h1 className="text-xl font-bold text-gray-800 mt-1">
              Hotel & Manager Onboarding Registration
            </h1>
            <p className="text-xs text-gray-500">
              Complete your hotel profile, configure room floors, and set up food dining facilities.
            </p>
          </div>

          <Link
            href="/login"
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-all self-start sm:self-center"
          >
            Already have an account? Sign In
          </Link>
        </div>

        {/* STEP PROGRESS BAR */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            {[
              { num: 1, title: '👤 Manager' },
              { num: 2, title: '🏨 Hotel & Floors' },
              { num: 3, title: '🛏️ Rooms' },
              { num: 4, title: '🍽️ Dining' },
              { num: 5, title: '🚀 Review' },
            ].map((s) => (
              <button
                key={s.num}
                onClick={() => {
                  if (s.num < currentStep) setCurrentStep(s.num)
                }}
                disabled={s.num > currentStep}
                className={`py-2 px-1 rounded-xl font-bold transition-all ${
                  currentStep === s.num
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : currentStep > s.num
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-pointer'
                    : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                }`}
              >
                <div className="truncate">{s.title}</div>
              </button>
            ))}
          </div>
        </div>

        {/* ERROR ALERT */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: MANAGER ACCOUNT CREATION */}
        {currentStep === 1 && (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <div className="border-b pb-3">
              <span className="text-xs font-bold uppercase text-emerald-700">Step 1 of 5</span>
              <h2 className="text-lg font-bold text-gray-900">Create Manager Account</h2>
              <p className="text-xs text-gray-500">
                You will use this email and password to log in and manage your hotel dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">First Name *</label>
                <input
                  type="text"
                  value={managerForm.firstName}
                  onChange={(e) => setManagerForm({ ...managerForm, firstName: e.target.value })}
                  placeholder="e.g. Asad"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Last Name *</label>
                <input
                  type="text"
                  value={managerForm.lastName}
                  onChange={(e) => setManagerForm({ ...managerForm, lastName: e.target.value })}
                  placeholder="e.g. Malik"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Hotel Property Name *</label>
                <input
                  type="text"
                  value={hotelForm.name}
                  onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })}
                  placeholder="e.g. LuxeStay Grand Hotel"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Manager Login Email (Hotel Email) *</label>
                <input
                  type="email"
                  value={managerForm.email}
                  onChange={(e) => {
                    const val = e.target.value
                    setManagerForm({ ...managerForm, email: val })
                    setHotelForm((prev) => ({ ...prev, email: val }))
                  }}
                  onBlur={async () => {
                    if (managerForm.email.trim()) {
                      try {
                        const res = await fetch(`/api/auth/check-email?email=${encodeURIComponent(managerForm.email.trim())}`)
                        const data = await res.json()
                        if (data.exists) {
                          setError(data.reason || `This email address (${managerForm.email}) is already registered. Please log in or use a different email.`)
                        } else {
                          setError('')
                        }
                      } catch (err) {}
                    }
                  }}
                  placeholder="manager@yourhotel.com"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm font-semibold"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Manager Phone</label>
              <input
                type="tel"
                value={managerForm.phone}
                onChange={(e) => setManagerForm({ ...managerForm, phone: e.target.value })}
                placeholder="+92 300 1234567"
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Password * (Min 6 chars)</label>
                <div className="relative">
                  <input
                    type={showManagerPassword ? 'text' : 'password'}
                    value={managerForm.password}
                    onChange={(e) => setManagerForm({ ...managerForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full p-2.5 pr-10 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowManagerPassword(!showManagerPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 text-xs font-bold p-1 cursor-pointer select-none"
                    title={showManagerPassword ? "Hide password" : "Show password"}
                  >
                    {showManagerPassword ? '👁️' : '🙈'}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Confirm Password *</label>
                <div className="relative">
                  <input
                    type={showManagerConfirmPassword ? 'text' : 'password'}
                    value={managerForm.confirmPassword}
                    onChange={(e) => setManagerForm({ ...managerForm, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full p-2.5 pr-10 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowManagerConfirmPassword(!showManagerConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 text-xs font-bold p-1 cursor-pointer select-none"
                    title={showManagerConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showManagerConfirmPassword ? '👁️' : '🙈'}
                  </button>
                </div>
              </div>
            </div>

            {/* OPTIONAL RECEPTIONISTS SECTION */}
            <div className="pt-4 border-t space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 uppercase">
                    Front Desk Receptionist Staff (Optional)
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Add initial receptionist staff now, or leave empty and invite staff later from your Manager Console.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddReceptionist}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs rounded-lg transition-all cursor-pointer"
                >
                  + Add Receptionist
                </button>
              </div>

              {receptionists.length > 0 && (
                <div className="space-y-3">
                  {receptionists.map((rec, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700 uppercase">
                          Receptionist #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveReceptionist(idx)}
                          className="text-[11px] text-rose-600 font-bold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">First Name *</label>
                          <input
                            type="text"
                            value={rec.firstName}
                            onChange={(e) => handleUpdateReceptionist(idx, 'firstName', e.target.value)}
                            placeholder="e.g. Tariq"
                            className="w-full p-2 bg-white border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Last Name *</label>
                          <input
                            type="text"
                            value={rec.lastName}
                            onChange={(e) => handleUpdateReceptionist(idx, 'lastName', e.target.value)}
                            placeholder="e.g. Khan"
                            className="w-full p-2 bg-white border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Email *</label>
                          <input
                            type="email"
                            value={rec.email}
                            onChange={(e) => handleUpdateReceptionist(idx, 'email', e.target.value)}
                            onBlur={() => handleBlurReceptionistEmail(idx)}
                            placeholder="receptionist@hotel.com"
                            className={`w-full p-2 bg-white border rounded-lg ${
                              rec.emailError ? 'border-rose-500 bg-rose-50/50 text-rose-950 font-semibold' : 'border-slate-300'
                            }`}
                          />
                          {rec.emailError && (
                            <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                              <span>⚠</span>
                              <span>{rec.emailError}</span>
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Password *</label>
                          <div className="relative">
                            <input
                              type={showRecPasswords[idx] ? 'text' : 'password'}
                              value={rec.password}
                              onChange={(e) => handleUpdateReceptionist(idx, 'password', e.target.value)}
                              placeholder="••••••••"
                              className="w-full p-2 pr-9 bg-white border border-slate-300 rounded-lg text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRecPasswords({ ...showRecPasswords, [idx]: !showRecPasswords[idx] })}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 text-xs font-bold p-1 cursor-pointer select-none"
                              title={showRecPasswords[idx] ? "Hide password" : "Show password"}
                            >
                              {showRecPasswords[idx] ? '👁️' : '🙈'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: HOTEL & BUILDING INFORMATION */}
        {currentStep === 2 && (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <div className="border-b pb-3">
              <span className="text-xs font-bold uppercase text-emerald-700">Step 2 of 5</span>
              <h2 className="text-lg font-bold text-gray-900">Hotel Details & Building Layout</h2>
              <p className="text-xs text-gray-500">
                Provide your property name, location, total floor levels, and general amenities.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Hotel Property Name *</label>
                <input
                  type="text"
                  value={hotelForm.name}
                  onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })}
                  placeholder="e.g. Islamabad Continental Hotel"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">City / Region *</label>
                <select
                  value={hotelForm.city}
                  onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm font-semibold"
                >
                  <option value="Islamabad">Islamabad</option>
                  <option value="Rawalpindi">Rawalpindi</option>
                  <option value="Lahore">Lahore</option>
                  <option value="Karachi">Karachi</option>
                  <option value="Murree">Murree</option>
                  <option value="Bhurban">Bhurban</option>
                  <option value="Hunza">Hunza</option>
                  <option value="Skardu">Skardu</option>
                  <option value="Peshawar">Peshawar</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Full Street Address *</label>
              <input
                type="text"
                value={hotelForm.address}
                onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })}
                onBlur={() => {
                  if (hotelForm.address) {
                    const formatted = standardizeHotelAddress(hotelForm.address, hotelForm.city, hotelForm.country)
                    setHotelForm({ ...hotelForm, address: formatted })
                  }
                }}
                placeholder="e.g. Plot 14, Street 5, F-7/2, Islamabad, Pakistan"
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm font-medium"
              />
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                📍 Standard Format: <code>Plot [Number], Street [Number], Sector/Area, City, Country</code> (auto-formatted on blur)
              </p>
            </div>

            {/* PREDEFINED BUILDING LAYOUT & ONE-TIME FLOOR ROOM LIMITS */}
            <div className="p-5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-300 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base text-emerald-700">apartment</span>
                    <span>Building Floors & Room Capacity Limits</span>
                  </span>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    ⚠️ <strong>One-time registration setup:</strong> Define your floors and max room limits now. Once registered, these limits cannot be edited.
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Capacity</span>
                  <span className="text-sm font-black text-emerald-900">{hotelForm.totalRoomsCapacity} Rooms Total</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Total Building Floors *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={hotelForm.totalFloors === 0 || (hotelForm.totalFloors as any) === '' ? '' : hotelForm.totalFloors}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const raw = e.target.value
                      if (raw === '') {
                        setHotelForm({ ...hotelForm, totalFloors: '' as any })
                        return
                      }
                      const floors = parseInt(raw, 10)
                      if (isNaN(floors)) return
                      const validFloors = Math.max(1, Math.min(30, floors))
                      const nextLimits: Record<string, any> = { ...hotelForm.floorLimits }
                      for (let i = 1; i <= validFloors; i++) {
                        if (nextLimits[String(i)] === undefined) nextLimits[String(i)] = i === 1 ? 20 : 15
                      }
                      // Clean up extra floors if reduced
                      Object.keys(nextLimits).forEach((k) => {
                        if (Number(k) > validFloors) delete nextLimits[k]
                      })
                      const sum = Object.values(nextLimits).reduce((a, b) => a + (Number(b) || 0), 0)
                      setHotelForm({
                        ...hotelForm,
                        totalFloors: validFloors,
                        floorLimits: nextLimits,
                        totalRoomsCapacity: sum,
                      })
                    }}
                    onBlur={() => {
                      if (!hotelForm.totalFloors || Number(hotelForm.totalFloors) < 1) {
                        const nextLimits: Record<string, any> = { '1': 20 }
                        setHotelForm({ ...hotelForm, totalFloors: 1, floorLimits: nextLimits, totalRoomsCapacity: 20 })
                      }
                    }}
                    className="w-full p-2.5 bg-white border border-emerald-300 rounded-lg text-sm font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Total Predefined Hotel Rooms
                  </label>
                  <div className="w-full p-2.5 bg-white/70 border border-emerald-200 rounded-lg text-sm font-black text-emerald-800 flex items-center justify-between">
                    <span>{hotelForm.totalRoomsCapacity || 0} Maximum Rooms</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-200 text-emerald-900 font-bold">Sum of Floor Limits</span>
                  </div>
                </div>
              </div>

              {/* Floor-by-Floor Predefined Room Limit inputs */}
              <div className="pt-2 border-t border-emerald-200/80 space-y-2">
                <label className="block text-[11px] font-bold text-emerald-950 uppercase tracking-wider">
                  Set Predefined Maximum Room Capacity Per Floor:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {Array.from({ length: Number(hotelForm.totalFloors) || 1 }, (_, idx) => idx + 1).map((f) => {
                    const rawLimit = hotelForm.floorLimits[String(f)]
                    const displayLimit = rawLimit === undefined ? (f === 1 ? 20 : 15) : rawLimit
                    const inputValue = displayLimit === '' ? '' : displayLimit
                    const badgeValue = displayLimit === '' || Number(displayLimit) === 0 ? 0 : Number(displayLimit)

                    return (
                      <div key={f} className="p-3 bg-white rounded-xl border border-emerald-200 shadow-xs space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span>{f === 1 ? 'Ground Floor (1)' : `Floor ${f}`}</span>
                          <span className="text-emerald-700 font-black">{badgeValue} max</span>
                        </div>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={inputValue}
                          placeholder="0"
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const raw = e.target.value
                            if (raw === '') {
                              const nextLimits: Record<string, number | string> = { ...hotelForm.floorLimits, [String(f)]: '' }
                              const sum = Object.values(nextLimits).reduce((a: number, b) => a + (Number(b) || 0), 0)
                              setHotelForm({
                                ...hotelForm,
                                floorLimits: nextLimits,
                                totalRoomsCapacity: sum,
                              })
                              return
                            }
                            const val = parseInt(raw, 10)
                            if (isNaN(val)) return
                            const nextLimits: Record<string, number | string> = { ...hotelForm.floorLimits, [String(f)]: Math.max(0, val) }
                            const sum = Object.values(nextLimits).reduce((a: number, b) => a + (Number(b) || 0), 0)
                            setHotelForm({
                              ...hotelForm,
                              floorLimits: nextLimits,
                              totalRoomsCapacity: sum,
                            })
                          }}
                          onBlur={() => {
                            const currentVal = hotelForm.floorLimits[String(f)]
                            if (currentVal === '' || currentVal === undefined || Number(currentVal) < 1) {
                              const nextLimits: Record<string, number | string> = { ...hotelForm.floorLimits, [String(f)]: 1 }
                              const sum = Object.values(nextLimits).reduce((a: number, b) => a + (Number(b) || 0), 0)
                              setHotelForm({
                                ...hotelForm,
                                floorLimits: nextLimits,
                                totalRoomsCapacity: sum,
                              })
                            }
                          }}
                          className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Reception Phone</label>
                <input
                  type="tel"
                  value={hotelForm.phone}
                  onChange={(e) => setHotelForm({ ...hotelForm, phone: e.target.value })}
                  placeholder="+92 51 1234567"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Hotel Email</label>
                <input
                  type="email"
                  value={hotelForm.email}
                  onChange={(e) => setHotelForm({ ...hotelForm, email: e.target.value })}
                  placeholder="contact@hotel.com"
                  className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Hotel Description</label>
              <textarea
                rows={3}
                value={hotelForm.description}
                onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })}
                placeholder="Describe your property, views, signature ambiance, and luxury service standards..."
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <ImageUpload
                label="Main Cover Photo (Enter URL or choose image from computer/local system)"
                folder="hotels"
                value={hotelForm.imageUrl}
                onChange={(url) => setHotelForm({ ...hotelForm, imageUrl: url })}
              />
            </div>

            {/* SERVICES CHECKBOXES */}
            <div className="space-y-2 pt-2 border-t">
              <label className="block text-xs font-bold text-gray-700 uppercase">
                Hotel Features & Services Offered
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {serviceOptions.map((svc) => (
                  <label
                    key={svc}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${
                      hotelForm.services.includes(svc)
                        ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-900'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={hotelForm.services.includes(svc)}
                      onChange={() => toggleItem(hotelForm.services, svc, (val) => setHotelForm({ ...hotelForm, services: val }))}
                      className="rounded text-emerald-600"
                    />
                    <span>{svc}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: ROOM CATEGORIES & UNITS */}
        {currentStep === 3 && (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-xs font-bold uppercase text-emerald-700">Step 3 of 5</span>
                <h2 className="text-lg font-bold text-gray-900">Room Details & Categories</h2>
                <p className="text-xs text-gray-500">
                  Define your suite categories, base rates in PKR, capacity, and number of room units.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddRoomType}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm"
              >
                + Add Category
              </button>
            </div>

            {/* LIVE BUILDING ROOM CAPACITY INDICATOR BANNER */}
            {(() => {
              const allocatedUnits = roomTypes.reduce((sum, rt) => sum + (Number(rt.roomCount) || 0), 0)
              const maxCapacity = Number(hotelForm.totalRoomsCapacity) || 0
              const isOverLimit = allocatedUnits > maxCapacity

              return (
                <div
                  className={`p-4 rounded-xl border text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${
                    isOverLimit
                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{isOverLimit ? '⚠️ Exceeding Capacity!' : '🏢 Building Capacity Check:'}</span>
                    <span>
                      {isOverLimit
                        ? `Total category room units (${allocatedUnits}) exceeds total building room capacity (${maxCapacity} rooms).`
                        : `Building capacity is set to ${maxCapacity} maximum rooms.`}
                    </span>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black shrink-0 ${
                      isOverLimit ? 'bg-rose-200 text-rose-900' : 'bg-emerald-200 text-emerald-950'
                    }`}
                  >
                    Allocated: {allocatedUnits} / {maxCapacity} Units
                  </span>
                </div>
              )
            })()}

            <div className="space-y-4">
              {roomTypes.map((rt, idx) => (
                <div key={idx} className="p-4 bg-gray-50 border border-gray-300 rounded-xl space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-800 text-xs uppercase">
                      Category #{idx + 1}
                    </span>
                    {roomTypes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRoomType(idx)}
                        className="text-xs text-red-600 font-bold hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Room Category Name *</label>
                      <input
                        type="text"
                        value={rt.name}
                        onChange={(e) => handleUpdateRoomType(idx, 'name', e.target.value)}
                        placeholder="e.g. Deluxe Suite"
                        className="w-full p-2 bg-white border border-gray-300 rounded"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Nightly Rate (PKR) *</label>
                      <input
                        type="number"
                        value={rt.basePrice === 0 || (rt.basePrice as any) === '' ? '' : rt.basePrice}
                        placeholder="15000"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleUpdateRoomType(idx, 'basePrice', e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full p-2 bg-white border border-gray-300 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Guest Capacity *</label>
                      <input
                        type="number"
                        value={rt.capacity === 0 || (rt.capacity as any) === '' ? '' : rt.capacity}
                        placeholder="2"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleUpdateRoomType(idx, 'capacity', e.target.value === '' ? '' : Number(e.target.value))}
                        min="1"
                        className="w-full p-2 bg-white border border-gray-300 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Total Room Units *</label>
                      <input
                        type="number"
                        value={rt.roomCount === 0 || (rt.roomCount as any) === '' ? '' : rt.roomCount}
                        placeholder="2"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleUpdateRoomType(idx, 'roomCount', e.target.value === '' ? '' : Number(e.target.value))}
                        min="1"
                        max="50"
                        className="w-full p-2 bg-white border border-gray-300 rounded font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <ImageUpload
                      label="Room Category Photo (Choose image from computer/local system)"
                      folder="rooms"
                      existingImage={rt.imageUrl}
                      onUpload={(url) => handleUpdateRoomType(idx, 'imageUrl', url)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: DINING FACILITIES & FOOD MENU */}
        {currentStep === 4 && (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-6">
            <div className="border-b pb-3">
              <span className="text-xs font-bold uppercase text-emerald-700">Step 4 of 5</span>
              <h2 className="text-lg font-bold text-gray-900">Food & Dining Facilities</h2>
              <p className="text-xs text-gray-500">
                Specify if your hotel offers breakfast, lunch, dinner, or room dining, and add menu dishes with prices.
              </p>
            </div>

            {/* DINING TOGGLE */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl">
              <div>
                <p className="font-bold text-gray-900 text-sm">Provides Food & Dining Facilities?</p>
                <p className="text-xs text-gray-500">Turn on if your property serves food to guests or has an in-house restaurant.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasDining}
                  onChange={(e) => setHasDining(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {hasDining && (
              <>
                {/* DINING CATEGORIES CHECKBOXES */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase">
                    Dining Services Provided
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {diningFacilityOptions.map((facility) => (
                      <label
                        key={facility}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${
                          diningFacilities.includes(facility)
                            ? 'bg-amber-50 border-amber-400 font-semibold text-amber-900'
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={diningFacilities.includes(facility)}
                          onChange={() => toggleItem(diningFacilities, facility, setDiningFacilities)}
                          className="rounded text-amber-600"
                        />
                        <span>{facility}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* FOOD MENU ITEMS BUILDER */}
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">Food Menu Items & Dishes</h3>
                      <p className="text-xs text-gray-500">Add dishes, prices in PKR, photos, and descriptions.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddFoodItem}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-sm"
                    >
                      + Add Menu Dish
                    </button>
                  </div>

                  <div className="space-y-4">
                    {foodItems.map((dish, idx) => (
                      <div key={idx} className="p-4 bg-amber-50/40 border border-amber-200 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-950 text-xs uppercase">
                            Dish #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFoodItem(idx)}
                            className="text-xs text-red-600 font-bold hover:underline"
                          >
                            Remove Dish
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <label className="block font-bold text-gray-700 mb-1">Dish Name *</label>
                            <input
                              type="text"
                              value={dish.name}
                              onChange={(e) => handleUpdateFoodItem(idx, 'name', e.target.value)}
                              placeholder="e.g. Club Sandwich"
                              className="w-full p-2 bg-white border border-gray-300 rounded"
                              required
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-gray-700 mb-1">Meal Category</label>
                            <select
                              value={dish.category}
                              onChange={(e) => handleUpdateFoodItem(idx, 'category', e.target.value)}
                              className="w-full p-2 bg-white border border-gray-300 rounded"
                            >
                              <option value="breakfast">🥐 Breakfast</option>
                              <option value="lunch">🍲 Lunch</option>
                              <option value="dinner">🍛 Dinner</option>
                              <option value="snack">🥪 Snack</option>
                              <option value="beverage">🥤 Beverage</option>
                              <option value="dessert">🍰 Dessert</option>
                            </select>
                          </div>

                          <div>
                            <label className="block font-bold text-gray-700 mb-1">Price / Total Charges (PKR) *</label>
                            <input
                              type="number"
                              value={dish.price === 0 || (dish.price as any) === '' ? '' : dish.price}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => handleUpdateFoodItem(idx, 'price', e.target.value === '' ? '' : Number(e.target.value))}
                              placeholder="1200"
                              className="w-full p-2 bg-white border border-gray-300 rounded font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Culinary Description & Ingredients *</label>
                          <textarea
                            rows={2}
                            value={dish.description}
                            onChange={(e) => handleUpdateFoodItem(idx, 'description', e.target.value)}
                            placeholder="Specify ingredients, sides, and culinary preparation style..."
                            className="w-full p-2 bg-white border border-gray-300 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                          />
                        </div>

                        <div>
                          <ImageUpload
                            label="Dish Photo (Enter URL or choose image from computer/local system)"
                            folder="food"
                            value={dish.imageUrl}
                            onChange={(url) => handleUpdateFoodItem(idx, 'imageUrl', url)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 5: REVIEW & LAUNCH */}
        {currentStep === 5 && (
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-6">
            <div className="border-b pb-3">
              <span className="text-xs font-bold uppercase text-emerald-700">Step 5 of 5</span>
              <h2 className="text-lg font-bold text-gray-900">Review & Launch Property</h2>
              <p className="text-xs text-gray-500">
                Verify your configuration below. Once activated, your hotel will be live and ready for bookings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* MANAGER SUMMARY */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                <span className="font-bold uppercase text-emerald-700">👤 Manager Profile</span>
                <p><strong>Name:</strong> {managerForm.firstName} {managerForm.lastName}</p>
                <p><strong>Login Email:</strong> {managerForm.email}</p>
                <p><strong>Phone:</strong> {managerForm.phone || 'N/A'}</p>
              </div>

              {/* HOTEL SUMMARY */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                <span className="font-bold uppercase text-emerald-700">🏨 Hotel Structure</span>
                <p><strong>Hotel:</strong> {hotelForm.name}</p>
                <p><strong>Location:</strong> {hotelForm.address || 'Address set'}, {hotelForm.city}</p>
                <p><strong>Building Floors:</strong> {hotelForm.totalFloors} Floors</p>
                <p><strong>Services:</strong> {hotelForm.services.length} selected</p>
              </div>

              {/* ROOMS SUMMARY */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                <span className="font-bold uppercase text-emerald-700">🛏️ Rooms & Suites</span>
                <p><strong>Categories:</strong> {roomTypes.length} types</p>
                <p><strong>Total Room Units:</strong> {roomTypes.reduce((sum, r) => sum + Number(r.roomCount), 0)} units</p>
                <p><strong>Pricing:</strong> PKR {Math.min(...roomTypes.map(r => r.basePrice)).toLocaleString()} – PKR {Math.max(...roomTypes.map(r => r.basePrice)).toLocaleString()}/night</p>
              </div>

              {/* FOOD SUMMARY */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                <span className="font-bold uppercase text-emerald-700">🍽️ Dining & Food</span>
                <p><strong>Dining Facilities:</strong> {hasDining ? diningFacilities.join(', ') : 'Not Offered'}</p>
                <p><strong>Menu Dishes:</strong> {hasDining ? `${foodItems.length} dishes configured` : 'None'}</p>
              </div>

              {/* RECEPTIONISTS SUMMARY */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5 md:col-span-2">
                <span className="font-bold uppercase text-emerald-700">👩‍💼 Front Desk Receptionist Staff</span>
                <p><strong>Configured Staff:</strong> {receptionists.length > 0 ? `${receptionists.length} receptionists added` : 'None (Optional - can be added later)'}</p>
              </div>
            </div>

            {/* PENDING ADMIN APPROVAL NOTICE */}
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-xs space-y-1 text-amber-950">
              <p className="font-bold flex items-center gap-1.5">
                <span>⏳</span>
                <span>Property Registration Admin Review Notice</span>
              </p>
              <p className="text-amber-900 leading-relaxed">
                Upon submitting this form, your property registration will be sent to <strong>System Administrator (amirayub011@gmail.com)</strong> for review. Your property status will be set to <strong>Pending Admin Approval</strong> until approved. Once approved by the Administrator, you will receive an automated confirmation email.
              </p>
            </div>
          </div>
        )}

        {/* BOTTOM NAVIGATION BUTTONS */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={prevStep}
              className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase rounded-xl transition-all"
            >
              ← Back
            </button>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 text-gray-500 hover:text-gray-800 text-xs font-semibold"
            >
              Cancel
            </Link>
          )}

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={nextStep}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all"
            >
              Next Step →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
            >
              {loading ? 'Submitting Registration...' : '🚀 Submit Hotel Registration for Admin Approval'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}