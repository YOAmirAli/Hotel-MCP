/**
 * Utility for standardizing hotel addresses into a uniform format:
 * Format: Plot [Plot Number], Street [Street Number], Sector/Area [Sector/Area], [City], [Country]
 */

export function standardizeHotelAddress(
  rawAddress: string,
  city: string = 'Islamabad',
  country: string = 'Pakistan'
): string {
  if (!rawAddress || !rawAddress.trim()) {
    return `Plot 1, Street 1, Main Boulevard, ${city.trim() || 'Islamabad'}, ${country.trim() || 'Pakistan'}`
  }

  let address = rawAddress.trim()

  // Extract Plot number if present
  let plotMatch = address.match(/(?:plot|house|building|no\.?|#)\s*[:#-]?\s*([a-z0-9/-]+)/i)
  let plotNum = plotMatch ? plotMatch[1] : null

  // Extract Street number if present
  let streetMatch = address.match(/(?:street|st\.?|lane)\s*[:#-]?\s*([a-z0-9/-]+)/i)
  let streetNum = streetMatch ? streetMatch[1] : null

  // Extract Sector/Area if present
  let sectorMatch = address.match(/(?:sector|sec\.?|area|block)\s*[:#-]?\s*([a-z0-9/-\s]+)/i) ||
                     address.match(/\b([FfGgHhIiEe]-\d{1,2}(?:\/\d)?|[A-Za-z\s]+Enclave|Blue Area|Gulberg|DHA|Bahria|G-11|F-7|F-6|F-8|F-10|E-7|G-6|G-7|G-8|G-9|G-10)\b/i)
  let sectorName = sectorMatch ? sectorMatch[1].trim() : null

  // If numbers exist but weren't prefixed with "plot" or "street"
  if (!plotNum || !streetNum) {
    const numMatches = [...address.matchAll(/\b\d+[a-z]?\b/gi)]
    if (numMatches.length >= 2) {
      if (!plotNum) plotNum = numMatches[0][0]
      if (!streetNum) streetNum = numMatches[1][0]
    } else if (numMatches.length === 1) {
      if (!plotNum) plotNum = numMatches[0][0]
    }
  }

  // Fallbacks
  const finalPlot = plotNum ? plotNum.toUpperCase() : '1'
  const finalStreet = streetNum ? streetNum.toUpperCase() : '1'

  // Clean sector/area text by stripping duplicate plot/street tokens
  let cleanedSector = address
    .replace(/(?:plot|house|building|no\.?|#)\s*[:#-]?\s*[a-z0-9/-]+/gi, '')
    .replace(/(?:street|st\.?|lane)\s*[:#-]?\s*[a-z0-9/-]+/gi, '')
    .replace(/islamabad|pakistan/gi, '')
    .replace(/[,;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleanedSector || cleanedSector.length < 2) {
    cleanedSector = sectorName ? sectorName : 'Diplomatic Enclave'
  }

  // Normalize city & country
  const finalCity = city && city.trim() ? city.trim() : 'Islamabad'
  const finalCountry = country && country.trim() ? country.trim() : 'Pakistan'

  return `Plot ${finalPlot}, Street ${finalStreet}, ${cleanedSector}, ${finalCity}, ${finalCountry}`
}
