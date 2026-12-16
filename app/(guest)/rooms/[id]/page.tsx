import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db/prisma'
import { formatPrice } from '@/lib/utils/currency'
import RoomDetailsClient from './RoomDetailsClient'
import { pricingEngine } from '@/lib/pricing'

interface RoomPageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }>
}

export default async function RoomDetailPage({ params, searchParams }: RoomPageProps) {
  const { id } = await params
  const search = await searchParams

  const roomId = parseInt(id, 10)
  if (isNaN(roomId)) {
    notFound()
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      roomType: {
        include: {
          hotel: true,
        },
      },
    },
  })

  if (!room) {
    notFound()
  }

  const checkIn = search.checkIn || new Date(Date.now() + 86400000).toISOString().split('T')[0]
  const checkOut = search.checkOut || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
  const guests = parseInt(search.guests || '2', 10)

  const checkInDate = new Date(checkIn)
  const checkOutDate = new Date(checkOut)
  // Same pricing rules as the booking itself (weekend surcharge, long-stay discount)
  const quote = checkInDate < checkOutDate
    ? pricingEngine.quote({ basePrice: room.roomType.basePrice, checkIn: checkInDate, checkOut: checkOutDate })
    : null
  const nights = Math.max(1, quote?.nights ?? 1)
  const totalPrice = quote?.total ?? room.roomType.basePrice

  const rawAmenities = room.roomType.amenities
  let amenitiesList: string[] = []
  if (Array.isArray(rawAmenities)) {
    amenitiesList = rawAmenities.map(a => String(a))
  } else if (typeof rawAmenities === 'string') {
    amenitiesList = [rawAmenities]
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 md:px-10 py-10 space-y-10 animate-fade-in-scale">
        {/* Breadcrumb Navigation */}
        <div className="animate-slide-up" style={{ animationDelay: '0.05s' }}>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 glass-card px-4 py-2.5 rounded-xl w-fit border-gradient-emerald">
            <Link href="/" className="hover:text-emerald-600 transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">home</span>
              <span>Home</span>
            </Link>
            <span className="text-slate-300">/</span>
            <Link href="/rooms" className="hover:text-emerald-600 transition-colors">Rooms & Suites</Link>
            <span className="text-slate-300">/</span>
            <span className="text-slate-900 font-bold">{room.roomType.name}</span>
          </div>
        </div>

        {/* Header Banner */}
        <div className="space-y-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="bg-gradient-to-r from-emerald-50 to-emerald-100/50 text-emerald-700 border border-emerald-200/70 text-[11px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]"></span>
              <span>{room.status}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-white/70 backdrop-blur-sm px-3 py-1.5 rounded-full border border-slate-200/70 shadow-sm">
              <span className="material-symbols-outlined text-emerald-500 text-[15px]">location_on</span>
              <span>{room.roomType.hotel.name} • {room.roomType.hotel.city || 'Islamabad'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 bg-amber-50/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-amber-200/70 shadow-sm">
              <span className="material-symbols-filled text-amber-500 text-[15px]">grade</span>
              <span>5-Star Premium</span>
            </span>
          </div>
          <div className="emerald-glow-strong">
            <h1 className="text-4xl md:text-6xl font-bold font-serif-title text-gradient-dark tracking-tight leading-[1.05]">
              {room.roomType.name}
            </h1>
          </div>
          <p className="text-sm md:text-base text-slate-500 font-medium flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-emerald-500 text-[18px]">confirmation_number</span>
              Unit <span className="font-semibold text-slate-700">#{room.roomNumber}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-blue-500 text-[18px]">layers</span>
              Floor Level <span className="font-semibold text-slate-700">{room.floor}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-purple-500 text-[18px]">group</span>
              Max <span className="font-semibold text-slate-700">{room.roomType.capacity} Guests</span>
            </span>
          </p>
        </div>

        {/* Main Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Room Presentation */}
          <div className="lg:col-span-2 space-y-8">
            {/* Room Image Frame */}
            <div className="animate-slide-up relative" style={{ animationDelay: '0.15s' }}>
              <div className="aspect-[16/9] rounded-[2rem] overflow-hidden bg-slate-100 border border-white/60 relative card-shadow-strong image-frame-premium group noise-overlay">
                <img
                  src={room.roomType.imageUrl || `https://picsum.photos/seed/${room.roomType.name.replace(/\s/g, '')}${room.id}/1600/1000`}
                  alt={room.roomType.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-all duration-[1500ms] cubic-bezier(0.16, 1, 0.3, 1) animate-slow-zoom"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/10 pointer-events-none" />
                <div className="absolute top-5 left-5 flex items-center gap-2">
                  <span className="glass-card-dark text-emerald-300 border border-emerald-400/20 text-[11px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 backdrop-blur-md shadow-lg">
                    <span className="material-symbols-filled text-emerald-400 text-[14px]">check_circle</span>
                    <span>LuxeStay Verified</span>
                  </span>
                </div>
                <div className="absolute top-5 right-5 flex items-center gap-2">
                  <span className="glass-card-dark text-amber-300 border border-amber-400/20 text-[11px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 backdrop-blur-md shadow-lg">
                    <span className="material-symbols-filled text-amber-400 text-[14px]">workspace_premium</span>
                    <span>Best Rate Guarantee</span>
                  </span>
                </div>
                <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    {[1,2,3,4,5].map(s => (
                      <span key={s} className="material-symbols-filled text-amber-400 text-lg drop-shadow-lg">star</span>
                    ))}
                    <span className="text-xs font-semibold text-white/90 ml-1">Exceptional · 4.9/5</span>
                  </div>
                  <p className="text-[15px] font-libre italic text-white/85 max-w-xl leading-relaxed drop-shadow-lg">
                    "{room.roomType.description ? room.roomType.description.slice(0, 80) : 'Experience premium luxury and unmatched comfort, designed for elegance.'}..."
                  </p>
                </div>
              </div>
            </div>

            {/* Key Specs Card Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="glass-card p-5 rounded-2xl border border-white/80 card-hover-lift card-hover-glow flex items-center gap-3.5 relative overflow-hidden noise-overlay">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-emerald-600 rounded-l-2xl"></div>
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner-premium animate-float">
                  <span className="material-symbols-filled text-2xl">group</span>
                </span>
                <div className="space-y-0.5">
                  <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Capacity</p>
                  <p className="text-sm font-extrabold text-gradient-dark">{room.roomType.capacity} Guests</p>
                </div>
              </div>

              <div className="glass-card p-5 rounded-2xl border border-white/80 card-hover-lift card-hover-glow flex items-center gap-3.5 relative overflow-hidden noise-overlay">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-blue-400 to-blue-600 rounded-l-2xl"></div>
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 flex items-center justify-center shadow-inner-premium animate-float" style={{ animationDelay: '0.5s' }}>
                  <span className="material-symbols-filled text-2xl">king_bed</span>
                </span>
                <div className="space-y-0.5">
                  <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Bed Type</p>
                  <p className="text-sm font-extrabold text-gradient-dark">King Suite Bed</p>
                </div>
              </div>

              <div className="glass-card p-5 rounded-2xl border border-white/80 card-hover-lift card-hover-glow flex items-center gap-3.5 relative overflow-hidden noise-overlay">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-purple-400 to-purple-600 rounded-l-2xl"></div>
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-100 to-purple-50 text-purple-600 flex items-center justify-center shadow-inner-premium animate-float" style={{ animationDelay: '1s' }}>
                  <span className="material-symbols-filled text-2xl">layers</span>
                </span>
                <div className="space-y-0.5">
                  <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Floor Level</p>
                  <p className="text-sm font-extrabold text-gradient-dark">Floor {room.floor}</p>
                </div>
              </div>

              <div className="glass-card p-5 rounded-2xl border border-white/80 card-hover-lift card-hover-glow flex items-center gap-3.5 relative overflow-hidden noise-overlay">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-amber-400 to-amber-600 rounded-l-2xl"></div>
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-50 text-amber-600 flex items-center justify-center shadow-inner-premium animate-float" style={{ animationDelay: '1.5s' }}>
                  <span className="material-symbols-filled text-2xl">verified</span>
                </span>
                <div className="space-y-0.5">
                  <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Sanitized</p>
                  <p className="text-sm font-extrabold text-gradient-dark">5-Star Clean</p>
                </div>
              </div>
            </div>

            {/* Room Description */}
            <div className="animate-slide-up glass-card rounded-[2rem] border border-white/80 p-7 md:p-9 space-y-4 card-shadow-soft gold-emerald-dual noise-overlay relative overflow-hidden" style={{ animationDelay: '0.25s' }}>
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 text-white flex items-center justify-center shadow-lg">
                  <span className="material-symbols-outlined text-xl">info</span>
                </span>
                <div>
                  <h2 className="text-2xl font-bold font-serif-title text-gradient-dark">About This Suite</h2>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your Private Sanctuary</p>
                </div>
              </div>
              <div className="h-px bg-gradient-to-r from-emerald-200 via-slate-200 to-transparent"></div>
              <p className="text-slate-600 text-[15px] leading-[1.9] font-medium first-letter:text-5xl first-letter:font-serif-title first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-gradient-emerald">
                {room.roomType.description || 'Experience premium luxury and unmatched comfort. Designed for elegance, featuring state-of-the-art furnishings, high-speed WiFi, panoramic views, and signature hospitality. Every detail has been thoughtfully curated to create an atmosphere of refined sophistication and absolute relaxation for the most discerning guests.'}
              </p>
            </div>

            {/* Included Amenities */}
            <div className="animate-slide-up glass-card rounded-[2rem] border border-white/80 p-7 md:p-9 space-y-5 card-shadow-soft noise-overlay relative overflow-hidden" style={{ animationDelay: '0.3s' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-float">
                    <span className="material-symbols-filled text-xl">task_alt</span>
                  </span>
                  <div>
                    <h2 className="text-2xl font-bold font-serif-title text-gradient-dark">Included Amenities</h2>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Premium In-Room Features</p>
                  </div>
                </div>
                <span className="bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-black px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-sm">
                  {amenitiesList.length} Exclusive
                </span>
              </div>
              <div className="h-px bg-gradient-to-r from-emerald-200 via-slate-200 to-transparent"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {amenitiesList.map((amenity, idx) => (
                  <div key={idx} className="group flex items-center gap-3 text-slate-700 bg-gradient-to-br from-slate-50 to-white border border-slate-200/70 p-4 rounded-2xl hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-300 hover:-translate-y-0.5 relative overflow-hidden" style={{ animationDelay: `${0.02 * idx}s` }}>
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/5 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 translate-x-[-100%] group-hover:translate-x-[100%]"></div>
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-300">
                      <span className="material-symbols-filled text-lg">check_circle</span>
                    </span>
                    <span className="text-xs font-bold text-slate-700 relative z-10">{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Booking & Phone Notification Sidebar */}
          <div className="space-y-6 animate-slide-up" style={{ animationDelay: '0.35s' }}>
            <div className="glass-card rounded-[2rem] border border-white/80 p-7 card-shadow-strong space-y-6 sticky top-24 relative overflow-hidden noise-overlay gold-emerald-dual border-gradient-emerald">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-br from-emerald-400/15 to-transparent rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="pb-5 border-b border-slate-100 relative z-10">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Nightly Rate</span>
                  <span className="text-[10px] bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 px-2.5 py-1 rounded-full font-black border border-emerald-200/70 shadow-sm flex items-center gap-1">
                    <span className="material-symbols-filled text-[12px]">verified</span>
                    Best Rate
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-black text-gradient-emerald tracking-tight">{formatPrice(room.roomType.basePrice)}</span>
                  <span className="text-sm text-slate-400 font-bold uppercase">/ night</span>
                </div>
              </div>

              {/* Selected Booking Info */}
              <div className="bg-gradient-to-br from-slate-50 via-white to-slate-50 rounded-2xl p-5 space-y-3.5 text-sm font-semibold border border-slate-200/70 shadow-inner-premium relative z-10">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-500 text-[18px]">calendar_today</span>
                    Check-in
                  </span>
                  <span className="font-black text-slate-800 bg-white px-2.5 py-1 rounded-lg shadow-sm">{checkIn}</span>
                </div>
                <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                <div className="flex items-center justify-between text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-blue-500 text-[18px]">event_available</span>
                    Check-out
                  </span>
                  <span className="font-black text-slate-800 bg-white px-2.5 py-1 rounded-lg shadow-sm">{checkOut}</span>
                </div>
                <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                <div className="flex items-center justify-between text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-purple-500 text-[18px]">group</span>
                    Guests
                  </span>
                  <span className="font-black text-slate-800 bg-white px-2.5 py-1 rounded-lg shadow-sm">{guests} Adults</span>
                </div>
                <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                <div className="flex items-center justify-between text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-amber-500 text-[18px]">moon</span>
                    Duration
                  </span>
                  <span className="font-black text-slate-800 bg-white px-2.5 py-1 rounded-lg shadow-sm">{nights} {nights === 1 ? 'Night' : 'Nights'}</span>
                </div>
              </div>

              {/* Total Price Box */}
              <div className="relative z-10 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-5 text-white shadow-xl border border-slate-700/50 overflow-hidden noise-overlay">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none"></div>
                <div className="flex items-center justify-between relative z-10">
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Amount</p>
                    <p className="text-xs text-slate-400 font-semibold">All fees included · No surprises</p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-black text-gradient-emerald tracking-tight">{formatPrice(totalPrice)}</span>
                  </div>
                </div>
              </div>

              {/* Interactive Phone Details Client Component */}
              <div className="relative z-10">
                <RoomDetailsClient
                  roomId={room.id}
                  roomNumber={room.roomNumber}
                  roomTypeName={room.roomType.name}
                  hotelName={room.roomType.hotel.name}
                  basePrice={room.roomType.basePrice}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  guests={guests}
                  totalPrice={totalPrice}
                  nights={nights}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
