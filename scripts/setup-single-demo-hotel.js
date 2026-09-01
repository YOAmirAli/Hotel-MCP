const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function setupSingleDemoHotel() {
  console.log('🧹 Starting single demo hotel cleanup & setup...')

  // 1. Delete old test bookings, payments, food orders, rooms, room types, registrations, and hotels
  await prisma.payment.deleteMany().catch(() => {})
  await prisma.housekeeping.deleteMany().catch(() => {})
  await prisma.foodOrder.deleteMany().catch(() => {})
  await prisma.foodItem.deleteMany().catch(() => {})
  await prisma.booking.deleteMany().catch(() => {})
  await prisma.room.deleteMany().catch(() => {})
  await prisma.roomType.deleteMany().catch(() => {})
  await prisma.expense.deleteMany().catch(() => {})
  await prisma.feedback.deleteMany().catch(() => {})

  // Delete all users except admin
  await prisma.user.deleteMany({
    where: {
      role: { not: 'admin' },
    },
  }).catch(() => {})

  await prisma.guest.deleteMany().catch(() => {})
  await prisma.hotel.deleteMany().catch(() => {})
  await prisma.hotelRegistration.deleteMany().catch(() => {})

  console.log('✅ Cleared all previous test data.')

  // 2. Ensure Admin User
  const adminPassword = bcrypt.hashSync('Password123!', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@luxestay.com' },
    update: { password: adminPassword, role: 'admin', isEmailVerified: true },
    create: {
      email: 'admin@luxestay.com',
      password: adminPassword,
      firstName: 'Platform',
      lastName: 'Admin',
      role: 'admin',
      isEmailVerified: true,
    },
  })

  await prisma.user.upsert({
    where: { email: 'amirayub011@gmail.com' },
    update: { password: adminPassword, role: 'admin', isEmailVerified: true },
    create: {
      email: 'amirayub011@gmail.com',
      password: adminPassword,
      firstName: 'Amir',
      lastName: 'Ayub',
      role: 'admin',
      isEmailVerified: true,
    },
  })

  // 3. Create Single Official Demo Hotel Registration
  const demoRegistration = await prisma.hotelRegistration.create({
    data: {
      hotelName: 'LuxeStay Grand Resort & Spa',
      managerEmail: 'demo.manager@luxestay.com',
      managerFirstName: 'Alex',
      managerLastName: 'Mercer',
      managerPhone: '+92 300 1122334',
      hotelAddress: 'Margalla Hills Avenue, Sector F-6 Markaz',
      hotelCity: 'Islamabad',
      hotelCountry: 'Pakistan',
      hotelPhone: '+92 51 111 234 567',
      hotelEmail: 'info@luxestay.com',
      description: "Pakistan's premier 5-star luxury resort featuring royal Margalla mountain views, 24/7 front desk concierge, executive dining facilities, and luxury spa suites.",
      hasDining: true,
      diningFacilities: ['Breakfast Buffet', 'Executive High Tea', 'Royal Dinner', '24/7 Room Service'],
      hasSpa: true,
      spaServices: ['Swedish Deep Tissue Massage', 'Margalla Aromatherapy', 'Royal Hydrafacial'],
      status: 'approved',
      submittedAt: new Date(),
      processedAt: new Date(),
    },
  })

  // 4. Create Single Official Demo Hotel Property
  const demoHotel = await prisma.hotel.create({
    data: {
      name: 'LuxeStay Grand Resort & Spa',
      description: "Pakistan's premier 5-star luxury resort featuring royal Margalla mountain views, 24/7 front desk concierge, executive dining facilities, and luxury spa suites.",
      address: 'Margalla Hills Avenue, Sector F-6 Markaz',
      city: 'Islamabad',
      country: 'Pakistan',
      phone: '+92 51 111 234 567',
      email: 'info@luxestay.com',
      imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop',
      totalFloors: 3,
      totalRooms: 9,
      hasDining: true,
      diningFacilities: ['Breakfast Buffet', 'Executive High Tea', 'Royal Dinner', '24/7 Room Service'],
      hasSpa: true,
      spaServices: ['Swedish Deep Tissue Massage', 'Margalla Aromatherapy', 'Royal Hydrafacial'],
      isFeatured: true,
      status: 'approved',
      registrationId: demoRegistration.id,
    },
  })

  console.log(`✅ Created Single Demo Hotel: ${demoHotel.name} (ID: ${demoHotel.id})`)

  // 5. Create Demo Manager Account
  const managerPassword = bcrypt.hashSync('Password123!', 12)
  const demoManager = await prisma.user.create({
    data: {
      email: 'demo.manager@luxestay.com',
      password: managerPassword,
      firstName: 'Alex',
      lastName: 'Mercer',
      phone: '+92 300 1122334',
      role: 'hotel_manager',
      hotelId: demoHotel.id,
      isEmailVerified: true,
    },
  })

  // Link manager to registration
  await prisma.hotelRegistration.update({
    where: { id: demoRegistration.id },
    data: { managerId: demoManager.id, hotelId: demoHotel.id },
  })

  console.log(`✅ Created Demo Manager: demo.manager@luxestay.com / Password123!`)

  // 6. Create Demo Receptionist Account
  const receptionistPassword = bcrypt.hashSync('Password123!', 12)
  const demoReceptionist = await prisma.user.create({
    data: {
      email: 'demo.receptionist@luxestay.com',
      password: receptionistPassword,
      firstName: 'Sarah',
      lastName: 'Jenkins',
      phone: '+92 300 9988776',
      role: 'receptionist',
      hotelId: demoHotel.id,
      receptionistStatus: 'approved',
      isEmailVerified: true,
    },
  })

  console.log(`✅ Created Demo Receptionist: demo.receptionist@luxestay.com / Password123!`)

  // 7. Create Demo Guest Account & Profile
  const guestPassword = bcrypt.hashSync('Password123!', 12)
  const demoGuestUser = await prisma.user.create({
    data: {
      email: 'demo.guest@luxestay.com',
      password: guestPassword,
      firstName: 'John',
      lastName: 'Doe',
      phone: '+92 300 5544332',
      role: 'guest',
      isEmailVerified: true,
    },
  })

  const demoGuest = await prisma.guest.create({
    data: {
      userId: demoGuestUser.id,
      email: 'demo.guest@luxestay.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+92 300 5544332',
      preferences: {
        bookingFor: 'myself',
        notes: 'VIP Guest Demo Reservation',
      },
    },
  })

  console.log(`✅ Created Demo Guest: demo.guest@luxestay.com / Password123!`)

  // 8. Create Room Types & Rooms
  const roomTypesData = [
    {
      name: 'Royal Margalla Suite',
      description: 'Exclusive penthouse suite featuring panoramic views of the Margalla Hills, private Jacuzzi, butler service, and complimentary high tea.',
      basePrice: 25000,
      capacity: 2,
      imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop',
      amenities: ['Margalla Mountain View', 'Private Jacuzzi', 'Personal Butler', 'High Speed Fiber WiFi', 'Mini Bar', 'Breakfast Included'],
      rooms: [
        { roomNumber: 'RM-101', floor: 1, status: 'occupied' },
        { roomNumber: 'RM-102', floor: 1, status: 'available' },
        { roomNumber: 'RM-103', floor: 1, status: 'available' },
      ],
    },
    {
      name: 'Executive Club Suite',
      description: 'Spacious club suite designed for business executives with ergonomic workstation, king-size bed, and lounge access.',
      basePrice: 18000,
      capacity: 3,
      imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=600&fit=crop',
      amenities: ['Executive Lounge Access', 'Workstation', 'Smart LED TV', 'Coffee Maker', 'Air Conditioning'],
      rooms: [
        { roomNumber: 'EC-201', floor: 2, status: 'available' },
        { roomNumber: 'EC-202', floor: 2, status: 'available' },
        { roomNumber: 'EC-203', floor: 2, status: 'available' },
      ],
    },
    {
      name: 'Deluxe King Suite',
      description: 'Elegant suite with luxurious king bedding, modern marble bathroom, and peaceful garden ambiance.',
      basePrice: 12000,
      capacity: 2,
      imageUrl: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=800&h=600&fit=crop',
      amenities: ['Garden View', 'King Bed', 'Marble Bathroom', 'Complimentary Water', '24/7 Room Service'],
      rooms: [
        { roomNumber: 'DK-301', floor: 3, status: 'available' },
        { roomNumber: 'DK-302', floor: 3, status: 'available' },
        { roomNumber: 'DK-303', floor: 3, status: 'available' },
      ],
    },
  ]

  let targetOccupiedRoomId = null

  for (const rtData of roomTypesData) {
    const roomType = await prisma.roomType.create({
      data: {
        hotelId: demoHotel.id,
        name: rtData.name,
        description: rtData.description,
        basePrice: rtData.basePrice,
        capacity: rtData.capacity,
        imageUrl: rtData.imageUrl,
        amenities: rtData.amenities,
      },
    })

    for (const rData of rtData.rooms) {
      const room = await prisma.room.create({
        data: {
          roomTypeId: roomType.id,
          roomNumber: rData.roomNumber,
          floor: rData.floor,
          status: rData.status,
        },
      })
      if (rData.roomNumber === 'RM-101') {
        targetOccupiedRoomId = room.id
      }
    }
  }

  console.log('✅ Created 3 Room Categories & 9 Room Units.')

  // 9. Create Food Items
  const foodItemsData = [
    { name: 'Royal Margalla Breakfast Buffet', category: 'breakfast', price: 2500, description: 'Unlimited hot breakfast selection with live omelette station, fresh juices, and pastries.' },
    { name: 'Executive High Tea Platter', category: 'snack', price: 3500, description: 'Selection of finger sandwiches, artisanal cakes, scones, and premium teas.' },
    { name: 'Gourmet Grilled Steak Dinner', category: 'dinner', price: 5000, description: 'Tenderloin beef steak served with truffle mash, grilled asparagus, and pepper sauce.' },
    { name: 'Fresh Artisan Margalla Coffee', category: 'beverage', price: 1200, description: 'Freshly roasted espresso coffee with house-made hazelnut biscuits.' },
  ]

  for (const item of foodItemsData) {
    await prisma.foodItem.create({
      data: {
        hotelId: demoHotel.id,
        name: item.name,
        category: item.category,
        price: item.price,
        description: item.description,
        isAvailable: true,
      },
    })
  }

  console.log('✅ Created 4 Gourmet Food & Dining Items.')

  // 10. Create Sample Active Demo Booking for Guest with In-Room Dining Services
  if (targetOccupiedRoomId) {
    const checkIn = new Date()
    const checkOut = new Date(Date.now() + 2 * 86400000)

    const sampleBooking = await prisma.booking.create({
      data: {
        guestId: demoGuest.id,
        roomId: targetOccupiedRoomId,
        roomCount: 1,
        checkIn,
        checkOut,
        status: 'checked_in',
        totalAmount: 50000,
        paymentStatus: 'paid',
      },
    })

    // Create Payment Record
    await prisma.payment.create({
      data: {
        bookingId: sampleBooking.id,
        stripePaymentIntentId: `pi_demo_${Date.now()}`,
        amount: 50000,
        status: 'succeeded',
        paidAt: new Date(),
      },
    })

    // Create Sample In-Room Dining Food Order for Guest
    await prisma.foodOrder.create({
      data: {
        hotelId: demoHotel.id,
        guestName: `${demoGuest.firstName} ${demoGuest.lastName}`,
        guestEmail: demoGuest.email,
        guestPhone: demoGuest.phone,
        roomNumber: 'RM-101',
        items: [
          { name: 'Royal Margalla Breakfast Buffet', price: 2500, quantity: 2 },
          { name: 'Executive High Tea Platter', price: 3500, quantity: 1 },
        ],
        totalAmount: 8500,
        status: 'delivered',
        orderedByRole: 'guest',
      },
    })

    console.log(`✅ Created Sample Active Demo Booking (ID: #${sampleBooking.id}) for John Doe with Food Orders.`)
  }

  console.log('\n======================================================')
  console.log('🎉 SINGLE DEMO HOTEL & FAKE DEMO ACCOUNTS SETUP COMPLETE!')
  console.log('======================================================')
  console.log('🏨 Hotel Name: LuxeStay Grand Resort & Spa')
  console.log('👤 Manager Account: demo.manager@luxestay.com / Password123!')
  console.log('🛎️ Receptionist Account: demo.receptionist@luxestay.com / Password123!')
  console.log('🧳 Demo Guest Account: demo.guest@luxestay.com / Password123!')
  console.log('👑 Admin Account: admin@luxestay.com / Password123!')
  console.log('======================================================\n')
}

setupSingleDemoHotel()
  .catch((e) => {
    console.error('❌ Error setting up demo hotel:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
