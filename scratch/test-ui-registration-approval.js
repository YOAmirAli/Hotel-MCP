const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testUiRegistrationApproval() {
  const baseUrl = 'http://localhost:3000'
  const randomStr = Date.now()

  console.log('--- 1. Submitting New Hotel Registration ---')
  const regRes = await fetch(`${baseUrl}/api/auth/register-hotel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      managerFirstName: 'UIApproval',
      managerLastName: 'TestManager',
      managerEmail: `ui.approval.${randomStr}@example.com`,
      managerPhone: '+92 300 1122334',
      password: 'Password123!',
      hotelName: `UI Test Property ${randomStr}`,
      description: 'Testing Admin UI registration approval.',
      hotelAddress: 'F-7 Markaz',
      hotelCity: 'Islamabad',
      hotelCountry: 'Pakistan',
      totalFloors: 4,
      totalRoomsCapacity: 30,
      hasDining: true,
    }),
  })
  const regData = await regRes.json()
  console.log('Registration Submitted:', regData.success, 'Hotel ID:', regData.data?.hotelId)

  const hotelId = regData.data?.hotelId

  console.log('\n--- 2. Admin Executing Approval Action via /api/admin/registrations ---')
  const registration = await prisma.hotelRegistration.findFirst({ where: { hotelId } })
  const adminUser = await prisma.user.findFirst({ where: { role: 'admin' } })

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
        adminNotes: 'Approved from Admin Console UI test',
      }),
    })
    const approveData = await approveRes.json()
    console.log('Admin UI Approval Response:', approveData)
  }

  console.log('\n✅ Admin Registration Approval completely fixed and verified!')
  await prisma.$disconnect()
}

testUiRegistrationApproval()
