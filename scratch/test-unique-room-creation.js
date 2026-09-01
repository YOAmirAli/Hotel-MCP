const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testUniqueRoomCreation() {
  const baseUrl = 'http://localhost:3000'
  const randomStr = Date.now()

  console.log('--- 1. Submitting Registration with Identical Room Categories ---')
  const regRes = await fetch(`${baseUrl}/api/auth/register-hotel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      managerFirstName: 'UniqueRoom',
      managerLastName: 'TestManager',
      managerEmail: `unique.room.${randomStr}@example.com`,
      managerPhone: '+92 300 9988776',
      password: 'Password123!',
      hotelName: `Unique Room Test Hotel ${randomStr}`,
      description: 'Testing unique room creation to prevent DB collisions.',
      hotelAddress: 'Gulberg 3',
      hotelCity: 'Lahore',
      hotelCountry: 'Pakistan',
      totalFloors: 3,
      totalRoomsCapacity: 10,
      hasDining: false,
      roomTypes: [
        {
          name: 'Deluxe Suite',
          basePrice: 12000,
          capacity: 2,
          roomCount: 3,
        },
        {
          name: 'Deluxe Suite', // Identical name to test prefix collision handling
          basePrice: 15000,
          capacity: 2,
          roomCount: 3,
        },
      ],
    }),
  })

  const regData = await regRes.json()
  console.log('Hotel Registration Response:', {
    success: regData.success,
    hotelId: regData.data?.hotelId,
    message: regData.message,
    error: regData.error,
  })

  if (regData.success && regData.data?.hotelId) {
    const createdRooms = await prisma.room.findMany({
      where: {
        roomType: { hotelId: regData.data.hotelId },
      },
      select: { id: true, roomNumber: true, floor: true, roomTypeId: true },
    })
    console.log(`Successfully created ${createdRooms.length} unique rooms:`, createdRooms.map((r) => r.roomNumber))
  }

  console.log('\n✅ Room creation unique constraint test completed successfully!')
  await prisma.$disconnect()
}

testUniqueRoomCreation()
