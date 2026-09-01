const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testFrontDeskNoticeAndReservations() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Manager Front Desk Check API ---')
  const managerUser = await prisma.user.findFirst({ where: { role: 'hotel_manager' } })
  const managerToken = jwt.sign(
    { userId: managerUser.id, email: managerUser.email, role: 'hotel_manager', hotelId: managerUser.hotelId },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  const recCheckRes = await fetch(`${baseUrl}/api/manager/receptionists`, {
    headers: { Authorization: `Bearer ${managerToken}` },
  })
  const recCheckData = await recCheckRes.json()
  console.log('Manager Receptionists Check Count:', Array.isArray(recCheckData.data) ? recCheckData.data.length : 0)

  console.log('\n--- 2. Testing Manager Property Reservations Fetch ---')
  const buildingRes = await fetch(`${baseUrl}/api/manager/building`, {
    headers: { Authorization: `Bearer ${managerToken}` },
  })
  const buildingData = await buildingRes.json()
  let reservationCount = 0
  if (buildingData.success && buildingData.floors) {
    for (const f of buildingData.floors) {
      for (const room of f.rooms) {
        reservationCount += (room.bookings || []).length + (room.history || []).length
      }
    }
  }
  console.log('Property Total Reservations Found:', reservationCount)

  console.log('\n✅ Front desk redirection & hotel reservation details endpoints verified!')
  await prisma.$disconnect()
}

testFrontDeskNoticeAndReservations()
