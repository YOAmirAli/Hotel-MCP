const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isTwoFactorEnabled: true,
      receptionistStatus: true,
    },
    orderBy: { id: 'asc' },
  })

  console.log('=== REGISTERED ACCOUNTS ===')
  console.log(JSON.stringify(users, null, 2))
  await prisma.$disconnect()
}

main()
