const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testPasswords() {
  const users = await prisma.user.findMany()
  const passwordsToTest = ['123456', '1234567', 'Password123!', 'admin123', 'manager123']

  for (const u of users) {
    console.log(`Checking user: ${u.email} (Role: ${u.role})`)
    for (const p of passwordsToTest) {
      const match = await bcrypt.compare(p, u.password)
      if (match) {
        console.log(`  -> MATCH FOUND! Password: "${p}"`)
      }
    }
  }

  await prisma.$disconnect()
}

testPasswords()
