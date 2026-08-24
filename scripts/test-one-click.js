require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testOneClick() {
  const reg = await prisma.hotelRegistration.findFirst({
    where: { status: 'pending' },
    orderBy: { id: 'desc' }
  })

  if (!reg) {
    console.log('No pending registration')
    return
  }

  const crypto = require('crypto')
  const secret = process.env.JWT_SECRET || 'dev-jwt-secret-change-me'
  const token = crypto.createHmac('sha256', secret).update(`hotel-reg-${reg.id}-approve`).digest('hex')

  console.log(`Calling /api/admin/registrations/action with ID: ${reg.id}, token: ${token.slice(0, 16)}...`)

  const res = await fetch(`http://localhost:3000/api/admin/registrations/action?id=${reg.id}&action=approve&token=${token}`)
  const data = await res.json()

  console.log('Result:', JSON.stringify(data, null, 2))

  const finalHotel = await prisma.hotel.findUnique({ where: { id: reg.hotelId } })
  const finalReg = await prisma.hotelRegistration.findUnique({ where: { id: reg.id } })

  console.log('Final Hotel Status:', finalHotel.status)
  console.log('Final Reg Status:', finalReg.status)
}

testOneClick()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
