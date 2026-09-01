const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function findRooms() {
  const rooms = await prisma.room.findMany({
    select: { id: true, roomNumber: true, status: true, roomType: { select: { name: true, basePrice: true } } },
    take: 5,
  })
  console.log('Existing Database Rooms:', rooms)
  await prisma.$disconnect()
}

findRooms()
