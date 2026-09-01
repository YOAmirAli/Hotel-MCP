const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const bcrypt = require('bcryptjs')

async function checkUsers() {
  const users = await prisma.user.findMany({
    include: { hotel: true },
  })

  console.log(`Found ${users.length} users in database:\n`)
  for (const u of users) {
    const isPassValid = bcrypt.compareSync('Password123!', u.password)
    console.log({
      id: u.id,
      email: u.email,
      role: u.role,
      hotelId: u.hotelId,
      hotelName: u.hotel?.name,
      isTwoFactorEnabled: u.isTwoFactorEnabled,
      receptionistStatus: u.receptionistStatus,
      isEmailVerified: u.isEmailVerified,
      passwordMatchesDefault: isPassValid,
    })
  }

  await prisma.$disconnect()
}

checkUsers()
