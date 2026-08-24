require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const crypto = require('crypto')

async function testAction() {
  const reg = await prisma.hotelRegistration.findFirst({
    where: { status: 'pending' },
    orderBy: { id: 'desc' }
  })

  if (!reg) {
    console.log('No pending registration found')
    return
  }

  const secret = process.env.JWT_SECRET || 'dev-jwt-secret-change-me'
  const approveToken = crypto.createHmac('sha256', secret).update(`hotel-reg-${reg.id}-approve`).digest('hex')

  console.log('Testing Admin Action for Reg ID', reg.id, 'with token', approveToken.slice(0, 16))

  const res = await fetch(`http://localhost:3000/api/admin/registrations/action?id=${reg.id}&action=approve&token=${approveToken}`)
  const data = await res.json()
  console.log('API Result:', JSON.stringify(data, null, 2))

  const updatedHotel = await prisma.hotel.findUnique({ where: { id: reg.hotelId } })
  console.log('Hotel Status in DB:', updatedHotel.status)
}

testAction()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
