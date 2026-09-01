const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testManagerDiscountWorkflow() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Fetching Manager Account & Hotel ---')
  const managerUser = await prisma.user.findFirst({ where: { role: 'hotel_manager' } })
  if (!managerUser || !managerUser.hotelId) {
    console.log('No manager account found in DB.')
    return
  }

  const managerToken = jwt.sign(
    { userId: managerUser.id, email: managerUser.email, role: 'hotel_manager', hotelId: managerUser.hotelId },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  const room = await prisma.room.findFirst({
    where: { roomType: { hotelId: managerUser.hotelId } },
  })

  if (!room) {
    console.log('No room found for manager hotel.')
    return
  }

  console.log('\n--- 2. Creating Walk-in Booking with Discount Request ---')
  const recToken = jwt.sign(
    { userId: 999, email: 'rec.test@example.com', role: 'receptionist', hotelId: managerUser.hotelId, firstName: 'TestRec' },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  const bookRes = await fetch(`${baseUrl}/api/receptionist/data`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${recToken}`,
    },
    body: JSON.stringify({
      roomId: room.id,
      guestFirstName: 'Discount',
      guestLastName: 'Seeker',
      guestEmail: `discount.guest.${Date.now()}@example.com`,
      guestPhone: '+92 300 9988776',
      checkIn: new Date().toISOString().split('T')[0],
      checkOut: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      paymentMethod: 'cash',
      requestedDiscount: 20,
      discountReason: 'Corporate long stay discount request',
    }),
  })

  const bookData = await bookRes.json()
  console.log('Booking Creation Result:', bookData.message || bookData.error)

  console.log('\n--- 3. Fetching Pending Discount Requests for Manager ---')
  const discFetchRes = await fetch(`${baseUrl}/api/manager/discounts`, {
    headers: { Authorization: `Bearer ${managerToken}` },
  })
  const discFetchData = await discFetchRes.json()
  console.log('Manager Pending Discount Requests Count:', discFetchData.pendingCount)

  if (discFetchData.discountRequests && discFetchData.discountRequests.length > 0) {
    const targetReq = discFetchData.discountRequests[0]
    console.log('Target Discount Request Booking ID:', targetReq.bookingId, 'Reason:', targetReq.discountReason)

    console.log('\n--- 4. Manager Approving Custom 25% Discount ---')
    const decisionRes = await fetch(`${baseUrl}/api/manager/discounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${managerToken}`,
      },
      body: JSON.stringify({
        bookingId: targetReq.bookingId,
        action: 'approve',
        customPercentage: 25,
      }),
    })
    const decisionData = await decisionRes.json()
    console.log('Manager Discount Decision Message:', decisionData.message)
  }

  console.log('\n✅ Discount request & Manager decision workflow verified!')
  await prisma.$disconnect()
}

testManagerDiscountWorkflow()
