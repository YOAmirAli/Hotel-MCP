"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { formatPrice } from "@/lib/utils/currency"

interface FeaturedHotel {
  id: number
  name: string
  description: string
  imageUrl: string
  city: string
  rating: number
  roomCount: number
  availableRooms: number
  minPrice: number
}

export default function HomePage() {
  const [hotels, setHotels] = useState<FeaturedHotel[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeaturedHotels()
  }, [])

  async function fetchFeaturedHotels() {
    try {
      const res = await fetch('/api/hotels/featured')
      const data = await res.json()
      if (data.success) {
        setHotels(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch hotels:', error)
    } finally {
      setLoading(false)
    }
  }

  const fallbackHotels = [
    {
      id: 1,
      name: 'Grand Islamabad Hotel',
      city: 'Islamabad',
      rating: 5,
      minPrice: 15000,
      imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop',
    },
    {
      id: 2,
      name: 'Serena Luxury Resort & Suites',
      city: 'Islamabad',
      rating: 5,
      minPrice: 22000,
      imageUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&h=600&fit=crop',
    },
    {
      id: 3,
      name: 'Margalla Heights Residency',
      city: 'Islamabad',
      rating: 5,
      minPrice: 18000,
      imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=600&fit=crop',
    },
  ]

  return (
    <div className="bg-[#1a1d1e] text-white">
      {/* HERO SECTION */}
      <section className="relative min-h-screen w-full flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 z-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&h=1080&fit=crop')"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-[#1a1d1e] z-10" />
        <div className="relative z-20 text-center px-6 max-w-4xl mx-auto pt-32 pb-40">
          <p className="font-body-md tracking-[0.3em] uppercase text-white/60 mb-8">
            Luxury Hotel Sanctuary
          </p>
          <h1 className="font-display-lg text-5xl md:text-7xl lg:text-8xl mb-10 leading-[1.1] font-normal tracking-tight">
            Discover <br />
            <span className="italic text-gradient-gold">Editorial Hospitality</span>
          </h1>
          <p className="text-white/70 text-lg md:text-xl max-w-2xl mx-auto mb-14 leading-relaxed font-light">
            Awaken your senses at LuxeStay — where premier architectural elegance
            meets refined luxury. Experience handpicked hotel sanctuaries designed for unforgettable stays.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link
              href="/dashboard"
              className="inline-block bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 px-10 py-5 rounded-full font-bold text-sm tracking-[0.15em] uppercase transition-all duration-300 shadow-xl shadow-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
            >
              Explore Hotels
            </Link>
            <Link
              href="/rooms"
              className="inline-block bg-white/15 backdrop-blur-sm text-white px-10 py-5 rounded-full font-medium text-sm tracking-[0.15em] uppercase hover:bg-white/25 transition-all duration-300 border border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
            >
              Browse Rooms
            </Link>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-4 motion-safe:animate-bounce">
          <div className="w-10 h-16 rounded-full border-2 border-white/30 flex items-start justify-center p-2">
            <div className="w-1 h-3 bg-white/60 rounded-full" />
          </div>
        </div>
      </section>

      {/* FEATURED HOTELS / LAST VISITED */}
      <section className="relative py-28 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display-lg text-4xl md:text-6xl mb-5 font-normal">
            Featured Hotels
          </h2>
          <p className="text-white/50 max-w-xl mx-auto">
            Discover handpicked luxury properties across Pakistan
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white/5 rounded-3xl overflow-hidden">
                <div className="skeleton-pulse h-[260px] w-full bg-white/10" />
                <div className="p-8 space-y-4">
                  <div className="skeleton-pulse h-6 w-3/4 rounded bg-white/10" />
                  <div className="skeleton-pulse h-4 w-1/2 rounded bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : hotels.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {fallbackHotels.map((hotel) => (
              <Link
                key={hotel.id}
                href={`/dashboard?hotel=${hotel.id}`}
                className="group bg-white/[0.03] rounded-3xl overflow-hidden border border-white/5 hover:border-white/15 hover:bg-white/[0.06] transition-all duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              >
                <div className="relative h-[260px] overflow-hidden">
                  <div
                    className="w-full h-full bg-cover bg-center group-hover:scale-105 transition-transform duration-1000"
                    style={{ backgroundImage: `url(${hotel.imageUrl})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <div className="absolute bottom-4 left-4">
                    <span className="bg-white/15 backdrop-blur-md text-white/90 text-xs tracking-wide px-4 py-1.5 rounded-full border border-white/10">
                      From {formatPrice(hotel.minPrice)} / night
                    </span>
                  </div>
                </div>
                <div className="p-7 text-center">
                  <h3 className="font-display-lg text-2xl mb-1">{hotel.name}</h3>
                  <p className="text-white/40 text-sm mb-3">{hotel.city}</p>
                  <div className="flex items-center justify-center gap-1 text-amber-400">
                    {Array.from({ length: hotel.rating }).map((_, i) => (
                      <span key={i} className="text-sm">★</span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {hotels.slice(0, 6).map((hotel) => (
              <Link
                key={hotel.id}
                href={`/dashboard?hotel=${hotel.id}`}
                className="group bg-white/[0.03] rounded-3xl overflow-hidden border border-white/5 hover:border-amber-400/40 hover:bg-white/[0.06] transition-all duration-500 hover:-translate-y-1 shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              >
                <div className="relative h-[260px] overflow-hidden">
                  <div
                    className="w-full h-full bg-cover bg-center group-hover:scale-105 transition-transform duration-1000"
                    style={{
                      backgroundImage: `url(${hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop'})`
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  {hotel.minPrice ? (
                    <div className="absolute bottom-4 left-4">
                      <span className="bg-black/60 backdrop-blur-md text-amber-300 font-bold text-xs tracking-wide px-4 py-1.5 rounded-full border border-amber-400/30">
                        From {formatPrice(hotel.minPrice)} / night
                      </span>
                    </div>
                  ) : null}
                  <div className="absolute top-4 right-4 bg-amber-500/90 backdrop-blur text-slate-900 text-xs font-black px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                    <span>★</span>
                    <span>4.9</span>
                  </div>
                </div>
                <div className="p-7 text-center space-y-1.5">
                  <h3 className="font-display-lg text-2xl font-bold text-white group-hover:text-amber-200 transition-colors line-clamp-1">{hotel.name}</h3>
                  <p className="text-white/50 text-xs tracking-wider uppercase font-semibold">{hotel.city || 'Islamabad, Pakistan'}</p>
                  <div className="flex items-center justify-center gap-1 text-amber-400 pt-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className="text-xs">★</span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* LUXURY HOSPITALITY HIGHLIGHTS */}
      <section className="relative py-28 px-6 md:px-10 max-w-6xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="font-display-lg text-4xl md:text-5xl mb-5 font-normal italic">
            Hospitality Standards
          </h2>
          <p className="text-white/50 max-w-xl mx-auto text-sm">
            Uncompromising quality and attention to detail across every LuxeStay property
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {[
            {
              icon: "restaurant",
              title: "Fine Dining & Cuisine",
              desc: "Gourmet multi-cuisine restaurants, 24/7 room service, and rooftop dining experiences prepared by master chefs.",
            },
            {
              icon: "king_bed",
              title: "Handcrafted Suites",
              desc: "Soundproof architecture, premium orthopedic bedding, smart climate control, and breathtaking mountain and skyline views.",
            },
            {
              icon: "support_agent",
              title: "Concierge & Butler",
              desc: "Dedicated 24/7 concierge assistance, express check-in, valet parking, and personalized itinerary management.",
            },
          ].map((item) => (
            <div key={item.title} className="text-center group bg-white/[0.02] p-8 rounded-3xl border border-white/5 hover:border-white/10 transition-all">
              <div className="inline-flex items-center justify-center mb-6 w-16 h-16 rounded-2xl bg-amber-400/10 text-amber-300 group-hover:scale-110 transition-transform duration-500">
                <span className="material-symbols-outlined text-[32px]">{item.icon}</span>
              </div>
              <h3 className="font-display-lg text-2xl mb-4 text-white">{item.title}</h3>
              <p className="text-white/50 leading-relaxed text-sm font-light">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="relative py-28 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              quote: '"LuxeStay properties set a new benchmark for hospitality in Pakistan. Pristine suites, exquisite dining, and unmatched service."',
              author: 'Ayesha & Faraz, Islamabad',
              avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop',
              avatar2: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
            },
            {
              quote: '"From instant WhatsApp booking confirmations to effortless check-in, every detail was seamlessly orchestrated."',
              author: 'Dr. Tariq Mahmood, Lahore',
              avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
            },
          ].map((t, idx) => (
            <div
              key={idx}
              className="bg-white/[0.04] rounded-3xl p-10 md:p-12 border border-white/5 hover:border-white/10 transition-all duration-500"
            >
              <div className="flex -space-x-4 mb-8">
                {t.avatar2 ? (
                  <>
                    <img
                      src={t.avatar}
                      alt=""
                      className="w-12 h-12 rounded-full object-cover border-2 border-[#1a1d1e]"
                    />
                    <img
                      src={t.avatar2}
                      alt=""
                      className="w-12 h-12 rounded-full object-cover border-2 border-[#1a1d1e]"
                    />
                  </>
                ) : (
                  <img
                    src={t.avatar}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#1a1d1e]"
                  />
                )}
              </div>
              <p className="text-white/80 leading-relaxed mb-8 font-light text-lg italic">
                {t.quote}
              </p>
              <p className="font-medium tracking-wide text-sm">
                — {t.author}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative py-32 px-6">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1920&h=1080&fit=crop')"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a1d1e] via-transparent to-[#1a1d1e]" />
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="font-display-lg text-4xl md:text-6xl mb-8 font-normal leading-tight">
            Your retreat <br /> <span className="italic text-amber-200">awaits</span>
          </h2>
          <p className="text-white/60 text-lg mb-12 max-w-xl mx-auto leading-relaxed font-light">
            Discover verified hotels and reserve your luxury suite today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link
              href="/dashboard"
              className="inline-block bg-amber-500/90 hover:bg-amber-400 text-[#1a1d1e] px-12 py-5 rounded-full font-bold text-sm tracking-[0.15em] uppercase transition-all duration-500 shadow-xl"
            >
              Explore Hotels
            </Link>
            <Link
              href="/rooms"
              className="inline-block bg-white/10 hover:bg-white/20 text-white px-12 py-5 rounded-full font-bold text-sm tracking-[0.15em] uppercase transition-all duration-500 border border-white/20"
            >
              Browse All Rooms
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
