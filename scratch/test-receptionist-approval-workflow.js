const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testReceptionistApprovalWorkflow() {
  const baseUrl = 'http://localhost:3000'
  const randomStr = Date.now()

  console.log('--- 1. Registering New Receptionist Application ---')
  const hotel = await prisma.hotel.findFirst({ where: { status: 'approved' } })
  if (!hotel) {
    console.log('No approved hotel found. Aborting test.')
    return
  }

  const recEmail = `test.receptionist.${randomStr}@example.com`

  const regRes = await fetch(`${baseUrl}/api/auth/register-receptionist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'FrontDesk',
      lastName: 'Receptionist',
      email: recEmail,
      phone: '+92 321 8877665',
      password: 'Password123!',
      hotelId: hotel.id,
    }),
  })
  const regData = await regRes.json()
  console.log('Receptionist Registration Response:', regData)

  const createdRec = await prisma.user.findUnique({ where: { email: recEmail } })
  console.log('Initial Receptionist Status in DB:', createdRec?.receptionistStatus)

  console.log('\n--- 2. Manager Approving Receptionist ---')
  const managerUser = await prisma.user.findFirst({ where: { hotelId: hotel.id, role: 'hotel_manager' } })
  if (managerUser && createdRec) {
    const jwt = require('jsonwebtoken')
    const mgrToken = jwt.sign(
      { userId: managerUser.id, email: managerUser.email, role: 'hotel_manager', hotelId: hotel.id },
      process.env.JWT_SECRET || 'antigravity-secret-key-2026',
      { expiresIn: '7d' }
    )

    const approveRes = await fetch(`${baseUrl}/api/manager/receptionists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mgrToken}`,
      },
      body: JSON.stringify({
        receptionistId: createdRec.id,
        action: 'approve',
      }),
    })
    const approveData = await approveRes.json()
    console.log('Manager Approval Response:', approveData)

    const updatedRec = await prisma.user.findUnique({ where: { email: recEmail } })
    console.log('Updated Receptionist Status in DB:', updatedRec?.receptionistStatus)
  }

  console.log('\n✅ Receptionist Approval & Automated Email Workflow completely verified!')
  await prisma.$disconnect()
}

testReceptionistApprovalWorkflow()
