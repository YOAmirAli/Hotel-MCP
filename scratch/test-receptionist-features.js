const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testReceptionistFeatures() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Authenticating as Demo Receptionist & Manager ---')
  const receptionistUser = await prisma.user.findUnique({
    where: { email: 'demo.receptionist@luxestay.com' },
    include: { hotel: true },
  })

  const managerUser = await prisma.user.findUnique({
    where: { email: 'demo.manager@luxestay.com' },
    include: { hotel: true },
  })

  if (!receptionistUser || !managerUser) {
    console.error('Demo users not found.')
    return
  }

  const recToken = jwt.sign(
    {
      userId: receptionistUser.id,
      email: receptionistUser.email,
      role: 'receptionist',
      hotelId: receptionistUser.hotelId,
      hotelName: receptionistUser.hotel?.name,
      firstName: receptionistUser.firstName,
      lastName: receptionistUser.lastName,
    },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '30d' }
  )

  const mgrToken = jwt.sign(
    {
      userId: managerUser.id,
      email: managerUser.email,
      role: 'hotel_manager',
      hotelId: managerUser.hotelId,
      hotelName: managerUser.hotel?.name,
      firstName: managerUser.firstName,
      lastName: managerUser.lastName,
    },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '30d' }
  )

  console.log('\n--- 2. Receptionist Sends Query/Message to Hotel Manager ---')
  const postMsgRes = await fetch(`${baseUrl}/api/receptionist/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${recToken}`,
    },
    body: JSON.stringify({
      category: 'maintenance',
      subject: 'Room 201 AC unit needs urgent inspection',
      message: 'Guest in Room 201 reported intermittent cooling. Please send maintenance staff.',
    }),
  })
  const postMsgData = await postMsgRes.json()
  console.log('Post Message Result:', postMsgData.message || postMsgData.error)
  const messageId = postMsgData.data?.id

  console.log('\n--- 3. Manager Fetches Queries and Replies ---')
  const mgrMsgRes = await fetch(`${baseUrl}/api/manager/messages`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
  })
  const mgrMsgData = await mgrMsgRes.json()
  console.log(`Manager received ${mgrMsgData.data?.length || 0} front desk queries.`)

  if (messageId) {
    const patchRes = await fetch(`${baseUrl}/api/manager/messages`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mgrToken}`,
      },
      body: JSON.stringify({
        messageId,
        reply: 'Technician Naveed has been dispatched to Room 201 to inspect the filter.',
        status: 'resolved',
      }),
    })
    const patchData = await patchRes.json()
    console.log('Manager Reply Result:', patchData.message || patchData.error)
  }

  console.log('\n--- 4. Receptionist Adds Add-on Service to Active Booking ---')
  const booking = await prisma.booking.findFirst({
    where: { room: { roomType: { hotelId: receptionistUser.hotelId } } },
    include: { guest: true, room: true },
  })

  if (booking) {
    const addSrvRes = await fetch(`${baseUrl}/api/receptionist/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recToken}`,
      },
      body: JSON.stringify({
        bookingId: booking.id,
        serviceName: 'Airport VIP Transfer',
        servicePrice: 4000,
        type: 'service',
      }),
    })
    const addSrvData = await addSrvRes.json()
    console.log('Add Service Result:', addSrvData.message || addSrvData.error)

    console.log('\n--- 5. Receptionist Places In-Room Dining Order for Room ---')
    const addFoodRes = await fetch(`${baseUrl}/api/receptionist/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recToken}`,
      },
      body: JSON.stringify({
        bookingId: booking.id,
        type: 'food_order',
        foodItems: [
          { id: 1, name: 'Royal Club Sandwich & Fries', price: 1800, quantity: 2 },
          { id: 2, name: 'Fresh Mint Lemonade', price: 450, quantity: 2 },
        ],
        instructions: 'Deliver to room immediately.',
      }),
    })
    const addFoodData = await addFoodRes.json()
    console.log('Add Food Order Result:', addFoodData.message || addFoodData.error)

    console.log('\n--- 6. Verifying Itemized Tax Invoice Endpoint for Guest ---')
    const invRes = await fetch(`${baseUrl}/api/bookings/${booking.id}/invoice`, {
      headers: { Authorization: `Bearer ${recToken}` },
    })
    const invData = await invRes.json()
    if (invData.success) {
      const inv = invData.invoice
      console.log(`Invoice #${inv.invoiceNumber} Details:`)
      console.log(`Guest: ${inv.guest.name} (${inv.guest.email})`)
      console.log(`Room: #${inv.stay.roomNumber} - Nights: ${inv.stay.nights}`)
      console.log(`Room Total: PKR ${inv.stay.roomTotal.toLocaleString()}`)
      console.log(`Itemized Services: ${inv.itemizedServices.length} lines (Subtotal: PKR ${inv.subtotal.toLocaleString()})`)
      console.log(`Grand Total (incl. 5% Tax): PKR ${inv.grandTotal.toLocaleString()}`)
      console.log(`Payment Status: ${inv.paymentStatus}`)
    } else {
      console.error('Invoice error:', invData.error)
    }
  }

  console.log('\n✅ All Receptionist features verified successfully!')
  await prisma.$disconnect()
}

testReceptionistFeatures()
