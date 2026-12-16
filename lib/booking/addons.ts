/** An add-on service the guest chose while booking (breakfast, airport transfer...). */
export interface AddOnService {
  name: string
  price: number
}

/**
 * Add-ons are paid at the hotel, not with the booking. This builds the line saved in the
 * booking notes so reception knows what to provide and charge, e.g.
 * "[Add-ons to pay at hotel: Airport chauffeur transfer (PKR 6,000)]". Empty when none.
 */
export function formatPayAtHotelNote(services?: AddOnService[]): string {
  if (!services || services.length === 0) return ''
  const items = services.map((s) => `${s.name} (PKR ${Math.round(s.price).toLocaleString('en-US')})`)
  return `[Add-ons to pay at hotel: ${items.join(', ')}]`
}
