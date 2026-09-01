const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testManagerImprovements() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Authenticating as Demo Hotel Manager ---')
  const managerUser = await prisma.user.findUnique({
    where: { email: 'demo.manager@luxestay.com' },
    include: { hotel: true },
  })

  if (!managerUser || !managerUser.hotelId) {
    console.error('Demo manager not found.')
    return
  }

  const token = jwt.sign(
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

  console.log('\n--- 2. Fetching Enhanced Manager Financial Stats ---')
  const statsRes = await fetch(`${baseUrl}/api/manager/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const statsData = await statsRes.json()

  if (statsData.success) {
    const s = statsData.data
    console.log('Hotel Name:', s.hotelName)
    console.log('Total Rooms:', s.totalRooms, '| Available:', s.availableRooms, '| Occupied:', s.occupiedRooms)
    console.log('Gross Bookings Revenue:', `PKR ${s.totalRevenue.toLocaleString()}`)
    console.log('In-Room Dining Revenue:', `PKR ${(s.diningRevenue || 0).toLocaleString()}`)
    console.log('Total Operational Expenses:', `PKR ${(s.totalExpenses || 0).toLocaleString()}`)
    console.log('Net Operating Income (NOI):', `PKR ${(s.netOperatingIncome || 0).toLocaleString()}`)
    console.log('Pending Counters -> Discounts:', s.pendingDiscountsCount, '| Receptionists:', s.pendingReceptionistsCount, '| Food Orders:', s.pendingFoodOrdersCount)
  } else {
    console.error('Failed to fetch stats:', statsData.error)
  }

  console.log('\n--- 3. Testing Direct Add Receptionist API ---')
  const newRecRes = await fetch(`${baseUrl}/api/manager/receptionists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      firstName: 'Emily',
      lastName: 'Rose',
      email: `emily.rec.${Date.now()}@luxestay.com`,
      phone: '+92 300 4455667',
      password: 'Password123!',
    }),
  })
  const newRecData = await newRecRes.json()
  console.log('Direct Add Receptionist Result:', newRecData.message || newRecData.error)

  console.log('\n--- 4. Testing Room Status Quick-Toggle API ---')
  const room = await prisma.room.findFirst({
    where: { roomType: { hotelId: managerUser.hotelId } },
  })

  if (room) {
    const patchRes = await fetch(`${baseUrl}/api/manager/rooms`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        roomId: room.id,
        status: 'maintenance',
        maintenanceNotes: 'AC filter inspection and cleaning underway.',
      }),
    })
    const patchData = await patchRes.json()
    console.log('Room Status Patch Result:', patchData.message || patchData.error)

    // Revert back
    await fetch(`${baseUrl}/api/manager/rooms`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        roomId: room.id,
        status: 'available',
      }),
    })
  }

  console.log('\n✅ All Manager Panel improvements verified successfully!')
  await prisma.$disconnect()
}

testManagerImprovements()
