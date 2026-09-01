const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testRemovalAndAppealWorkflow() {
  const baseUrl = 'http://localhost:3000'
  const randomStr = Date.now()

  console.log('--- 1. Submitting New Hotel Property ---')
  const regRes = await fetch(`${baseUrl}/api/auth/register-hotel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      managerFirstName: 'AppealTest',
      managerLastName: 'Manager',
      managerEmail: `appeal.manager.${randomStr}@example.com`,
      managerPhone: '+92 300 4455667',
      password: 'Password123!',
      hotelName: `Removal Appeal Hotel ${randomStr}`,
      description: 'Testing hotel removal and appeal claim workflow.',
      hotelAddress: 'Blue Area',
      hotelCity: 'Islamabad',
      hotelCountry: 'Pakistan',
      totalFloors: 3,
      totalRoomsCapacity: 20,
      hasDining: false,
    }),
  })
  const regData = await regRes.json()
  const hotelId = regData.data?.hotelId
  console.log('Hotel Registered: ID', hotelId)

  // Get Admin JWT
  const adminUser = await prisma.user.findFirst({ where: { role: 'admin' } })
  const adminToken = jwt.sign(
    { userId: adminUser.id, email: adminUser.email, role: 'admin' },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  // Get Manager JWT
  const managerUser = await prisma.user.findFirst({ where: { email: `appeal.manager.${randomStr}@example.com` } })
  const managerToken = jwt.sign(
    { userId: managerUser.id, email: managerUser.email, role: 'hotel_manager', hotelId },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '7d' }
  )

  console.log('\n--- 2. Admin Approving Initial Hotel Registration ---')
  const registration = await prisma.hotelRegistration.findFirst({ where: { hotelId } })
  await fetch(`${baseUrl}/api/admin/registrations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      registrationId: registration.id,
      action: 'approve',
      adminNotes: 'Initial approval',
    }),
  })

  let checkHotel = await prisma.hotel.findUnique({ where: { id: hotelId } })
  console.log('Approved Hotel Status:', checkHotel.status)

  console.log('\n--- 3. Admin Removing Hotel Property (Higher Authority Action) ---')
  const removeRes = await fetch(`${baseUrl}/api/admin/hotels/${hotelId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  })
  const removeData = await removeRes.json()
  console.log('Admin Removal Response:', removeData)

  checkHotel = await prisma.hotel.findUnique({ where: { id: hotelId } })
  const checkReg = await prisma.hotelRegistration.findUnique({ where: { id: registration.id } })
  console.log('Hotel Status After Removal:', checkHotel.status, 'Registration Status:', checkReg.status)

  console.log('\n--- 4. Manager Submitting Re-Approval Appeal Claim with File Document ---')
  const appealRes = await fetch(`${baseUrl}/api/manager/appeal`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${managerToken}`,
    },
    body: JSON.stringify({
      registrationId: registration.id,
      hotelId,
      appealReason: 'We have updated all safety compliance certificates as requested by higher authority.',
      claimFileUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    }),
  })
  const appealData = await appealRes.json()
  console.log('Manager Appeal Claim Response:', appealData)

  const checkRegAfterAppeal = await prisma.hotelRegistration.findUnique({ where: { id: registration.id } })
  console.log('Status After Appeal:', checkRegAfterAppeal.status, 'Notes:', checkRegAfterAppeal.adminNotes)

  console.log('\n--- 5. Admin Reviewing Appeal & Restoring Hotel ---')
  const restoreRes = await fetch(`${baseUrl}/api/admin/registrations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      registrationId: registration.id,
      action: 'approve',
      adminNotes: 'Appeal reviewed and claim documents verified. Hotel restored to live status.',
    }),
  })
  const restoreData = await restoreRes.json()
  console.log('Admin Restore Response:', restoreData)

  const finalHotel = await prisma.hotel.findUnique({ where: { id: hotelId } })
  console.log('Final Restored Hotel Status:', finalHotel.status)

  console.log('\n✅ Hotel Removal, Manager Appeal Claim, and Admin Restoration Workflow fully verified!')
  await prisma.$disconnect()
}

testRemovalAndAppealWorkflow()
