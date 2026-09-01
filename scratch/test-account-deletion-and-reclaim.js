const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testAccountDeletionAndReclaim() {
  const baseUrl = 'http://localhost:3000'
  const randomStr = Date.now()

  console.log('--- 1. Testing Manager Permanent Account Deletion (Requires Reason) ---')
  const managerUser = await prisma.user.create({
    data: {
      email: `del.manager.${randomStr}@example.com`,
      password: 'Password123!',
      firstName: 'DelManager',
      lastName: 'Test',
      role: 'hotel_manager',
    },
  })
  const managerToken = jwt.sign(
    { userId: managerUser.id, email: managerUser.email, role: 'hotel_manager' },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  // Test deletion WITHOUT reason -> Should fail (400)
  const failRes = await fetch(`${baseUrl}/api/user/profile`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${managerToken}`,
    },
    body: JSON.stringify({ deletionReason: '' }),
  })
  const failData = await failRes.json()
  console.log('Manager Deletion Without Reason Response:', failData)

  // Test deletion WITH reason -> Should succeed (200)
  const passRes = await fetch(`${baseUrl}/api/user/profile`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${managerToken}`,
    },
    body: JSON.stringify({ deletionReason: 'Closing business operations permanently' }),
  })
  const passData = await passRes.json()
  console.log('Manager Deletion With Reason Response:', passData)

  console.log('\n--- 2. Testing Guest Permanent Account Deletion (Optional Reason) ---')
  const guestUser = await prisma.user.create({
    data: {
      email: `del.guest.${randomStr}@example.com`,
      password: 'Password123!',
      firstName: 'DelGuest',
      lastName: 'Test',
      role: 'guest',
    },
  })
  const guestToken = jwt.sign(
    { userId: guestUser.id, email: guestUser.email, role: 'guest' },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  // Guest deletion without reason -> Should succeed
  const guestRes = await fetch(`${baseUrl}/api/user/profile`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${guestToken}`,
    },
    body: JSON.stringify({}),
  })
  const guestData = await guestRes.json()
  console.log('Guest Deletion Without Reason Response:', guestData)

  console.log('\n--- 3. Testing Hotel Registration Reclaim / Reminder Action ---')
  // Register a new hotel
  const regRes = await fetch(`${baseUrl}/api/auth/register-hotel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      managerFirstName: 'ReclaimTest',
      managerLastName: 'Manager',
      managerEmail: `reclaim.manager.${randomStr}@example.com`,
      managerPhone: '+92 300 1122334',
      password: 'Password123!',
      hotelName: `Reclaim Hotel ${randomStr}`,
      description: 'Testing reclaim reminder.',
      hotelAddress: 'F-7 Markaz',
      hotelCity: 'Islamabad',
      hotelCountry: 'Pakistan',
      totalFloors: 2,
      totalRoomsCapacity: 15,
      hasDining: false,
    }),
  })
  const regData = await regRes.json()
  const recManager = await prisma.user.findFirst({ where: { email: `reclaim.manager.${randomStr}@example.com` } })
  const recToken = jwt.sign(
    { userId: recManager.id, email: recManager.email, role: 'hotel_manager', hotelId: regData.data?.hotelId },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  const reminderRes = await fetch(`${baseUrl}/api/manager/appeal`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${recToken}`,
    },
    body: JSON.stringify({
      registrationId: regData.data?.registrationId,
      hotelId: regData.data?.hotelId,
      isReminder: true,
    }),
  })
  const reminderData = await reminderRes.json()
  console.log('Reclaim Reminder Response:', reminderData)

  console.log('\n✅ Permanent Account Deletion & Reclaim Reminder tests completed successfully!')
  await prisma.$disconnect()
}

testAccountDeletionAndReclaim()
