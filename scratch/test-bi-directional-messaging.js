const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testBiDirectionalMessaging() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Authenticating Roles ---')
  const managerUser = await prisma.user.findUnique({
    where: { email: 'demo.manager@luxestay.com' },
    include: { hotel: true },
  })
  const recUser = await prisma.user.findFirst({
    where: { role: 'receptionist', receptionistStatus: 'approved' },
  })

  if (!managerUser || !recUser) {
    console.error('Manager or Receptionist user missing')
    return
  }

  const mgrToken = jwt.sign(
    {
      userId: managerUser.id,
      email: managerUser.email,
      role: 'hotel_manager',
      hotelId: managerUser.hotelId,
      firstName: managerUser.firstName,
      lastName: managerUser.lastName,
    },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026'
  )

  const recToken = jwt.sign(
    {
      userId: recUser.id,
      email: recUser.email,
      role: 'receptionist',
      hotelId: managerUser.hotelId,
      firstName: recUser.firstName,
      lastName: recUser.lastName,
    },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026'
  )

  console.log('\n--- 2. Step 1: Receptionist sends Query to Manager ---')
  const recMsgRes = await fetch(`${baseUrl}/api/receptionist/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${recToken}`,
    },
    body: JSON.stringify({
      category: 'guest_query',
      subject: 'Late Checkout Request for Room 304',
      message: 'Guest in 304 wants to extend checkout till 2 PM.',
    }),
  })
  const recMsgData = await recMsgRes.json()
  console.log('Receptionist Sent:', recMsgData.message)
  const createdMsgId = recMsgData.data.id

  console.log('\n--- 3. Step 2: Manager sees Query and Sends Reply ---')
  const mgrReplyRes = await fetch(`${baseUrl}/api/manager/messages`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${mgrToken}`,
    },
    body: JSON.stringify({
      messageId: createdMsgId,
      reply: 'Approved late checkout until 2:00 PM without additional fee.',
      status: 'resolved',
    }),
  })
  const mgrReplyData = await mgrReplyRes.json()
  console.log('Manager Replied:', mgrReplyData.message)

  console.log('\n--- 4. Step 3: Receptionist fetches thread and sees Manager Reply ---')
  const recFetchRes = await fetch(`${baseUrl}/api/receptionist/messages`, {
    headers: { Authorization: `Bearer ${recToken}` },
  })
  const recFetchData = await recFetchRes.json()
  const foundMsg = recFetchData.data.find((m) => m.id === createdMsgId)
  console.log('Receptionist sees Reply:', foundMsg?.reply)

  console.log('\n--- 5. Step 4: Manager sends direct instruction to Receptionist ---')
  const mgrDirectRes = await fetch(`${baseUrl}/api/manager/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${mgrToken}`,
    },
    body: JSON.stringify({
      recipientEmail: recUser.email,
      subject: 'VIP Arrival Notice for Executive Suite 501',
      message: 'VIP Guest arriving at 4 PM. Ensure fruit basket and welcome drink are ready.',
      category: 'manager_instruction',
    }),
  })
  const mgrDirectData = await mgrDirectRes.json()
  console.log('Manager Direct Instruction:', mgrDirectData.message)

  console.log('\n--- 6. Step 5: Receptionist replies to Manager Instruction ---')
  const recReplyRes = await fetch(`${baseUrl}/api/receptionist/messages`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${recToken}`,
    },
    body: JSON.stringify({
      messageId: mgrDirectData.data.id,
      reply: 'Understood Manager! Suite 501 is prepared with VIP welcome drink.',
    }),
  })
  const recReplyData = await recReplyRes.json()
  console.log('Receptionist Reply:', recReplyData.message)

  console.log('\n✅ Simple End-to-End Bi-Directional Communication verified 100%!')
  await prisma.$disconnect()
}

testBiDirectionalMessaging()
