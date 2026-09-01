const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testDemoHotelAndPdfInvoice() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Verifying Single Demo Hotel in Database ---')
  const hotels = await prisma.hotel.findMany()
  console.log('Total Hotels Count in System:', hotels.length)
  if (hotels.length === 1) {
    console.log('✓ Successfully confirmed exactly 1 Single Demo Hotel property:', hotels[0].name)
  } else {
    console.warn('⚠️ Warning: Multiple hotels detected:', hotels.map(h => h.name))
  }

  console.log('\n--- 2. Verifying Demo Accounts & 2FA Bypass ---')
  const manager = await prisma.user.findUnique({ where: { email: 'demo.manager@luxestay.com' } })
  const receptionist = await prisma.user.findUnique({ where: { email: 'demo.receptionist@luxestay.com' } })
  const guest = await prisma.user.findUnique({ where: { email: 'demo.guest@luxestay.com' } })

  console.log('Manager Email Verified:', manager?.isEmailVerified, '| Role:', manager?.role)
  console.log('Receptionist Email Verified:', receptionist?.isEmailVerified, '| Status:', receptionist?.receptionistStatus)
  console.log('Guest Email Verified:', guest?.isEmailVerified, '| Role:', guest?.role)

  console.log('\n--- 3. Testing PDF Invoice Generation API ---')
  const sampleBooking = await prisma.booking.findFirst({
    include: { guest: true, room: { include: { roomType: true } } }
  })

  if (sampleBooking) {
    console.log('Found Sample Booking ID:', sampleBooking.id, 'for Guest:', sampleBooking.guest.firstName)

    const invoiceRes = await fetch(`${baseUrl}/api/bookings/${sampleBooking.id}/invoice`)
    const invoiceData = await invoiceRes.json()

    if (invoiceData.success && invoiceData.invoice) {
      const inv = invoiceData.invoice
      console.log('✓ PDF Tax Invoice Generated Successfully!')
      console.log('Invoice Number:', inv.invoiceNumber)
      console.log('Hotel Name:', inv.hotel.name)
      console.log('Guest Name:', inv.guest.name)
      console.log('Room Unit & Type:', `Room #${inv.stay.roomNumber} (${inv.stay.roomTypeName})`)
      console.log('Nights Stayed:', inv.stay.nights)
      console.log('Itemized Services Count:', inv.itemizedServices.length)
      inv.itemizedServices.forEach((item, idx) => {
        console.log(`  [Item ${idx + 1}] ${item.category}: ${item.description} -> PKR ${item.amount.toLocaleString()}`)
      })
      console.log('Subtotal:', `PKR ${inv.subtotal.toLocaleString()}`)
      console.log('Luxury Tax (5%):', `PKR ${inv.taxAmount.toLocaleString()}`)
      console.log('Grand Total Amount:', `PKR ${inv.grandTotal.toLocaleString()}`)
      console.log('Payment Status:', inv.paymentStatus)
    } else {
      console.error('❌ Failed to generate invoice:', invoiceData.error)
    }
  } else {
    console.error('No sample booking found to generate invoice.')
  }

  console.log('\n✅ Demo Hotel & PDF Invoice Verification Completed!')
  await prisma.$disconnect()
}

testDemoHotelAndPdfInvoice()
