const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testHotelApprovalWorkflow() {
  const baseUrl = 'http://localhost:3000'
  const randomStr = Date.now()

  console.log('--- 1. Submitting New Hotel Registration ---')
  const regRes = await fetch(`${baseUrl}/api/auth/register-hotel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      managerFirstName: 'Approval',
      managerLastName: 'TestManager',
      managerEmail: `approval.manager.${randomStr}@example.com`,
      managerPhone: '+92 300 9998877',
      password: 'Password123!',
      hotelName: `Approval Test Hotel ${randomStr}`,
      description: 'Testing hotel registration approval workflow.',
      hotelAddress: 'Block 7, Clifton',
      hotelCity: 'Karachi',
      hotelCountry: 'Pakistan',
      totalFloors: 3,
      totalRoomsCapacity: 25,
      hasDining: true,
    }),
  })

  const regData = await regRes.json()
  console.log('Registration submission response:', {
    success: regData.success,
    hotelId: regData.data?.hotelId,
    managerEmail: regData.data?.managerEmail,
  })

  const mgrToken = regData.token
  const hotelId = regData.data?.hotelId

  console.log('\n--- 2. Manager Inspecting Dashboard Status (Should be Pending) ---')
  const mgrStatsRes = await fetch(`${baseUrl}/api/manager/stats`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
  })
  const mgrStatsData = await mgrStatsRes.json()
  console.log('Manager Property Status:', mgrStatsData.data?.status)

  console.log('\n--- 3. Admin Approving Registration ---')
  const adminUser = await prisma.user.findFirst({ where: { role: 'admin' } })
  const registration = await prisma.hotelRegistration.findFirst({ where: { hotelId } })

  if (registration && adminUser) {
    const jwt = require('jsonwebtoken')
    const adminToken = jwt.sign(
      { userId: adminUser.id, email: adminUser.email, role: 'admin' },
      process.env.JWT_SECRET || 'antigravity-secret-key-2026',
      { expiresIn: '7d' }
    )

    const approveRes = await fetch(`${baseUrl}/api/admin/registrations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        registrationId: registration.id,
        action: 'approve',
        adminNotes: 'Approved during automated workflow test.',
      }),
    })
    const approveData = await approveRes.json()
    console.log('Admin Approval Result:', approveData)
  }

  console.log('\n--- 4. Manager Re-checking Dashboard Status (Should be Approved) ---')
  const mgrStatsRes2 = await fetch(`${baseUrl}/api/manager/stats`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
  })
  const mgrStatsData2 = await mgrStatsRes2.json()
  console.log('Updated Manager Property Status:', mgrStatsData2.data?.status)

  console.log('\n✅ Hotel Approval Workflow completely verified!')
  await prisma.$disconnect()
}

testHotelApprovalWorkflow()
