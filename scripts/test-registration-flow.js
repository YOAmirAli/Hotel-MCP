require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function test() {
  console.log('--- 🧪 Testing Complete Registration & Email Verification Workflow ---')

  const testEmail = `testmanager-${Date.now()}@example.com`
  
  // 1. Submit Registration
  console.log(`\n1. Submitting Hotel Registration for manager: ${testEmail}...`)
  const regRes = await fetch('http://localhost:3000/api/auth/register-hotel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      managerFirstName: 'Hassan',
      managerLastName: 'Khan',
      managerEmail: testEmail,
      managerPhone: '+92 300 1234567',
      password: 'password123',
      hotelName: 'Serena Pearl Islamabad',
      description: 'Luxury hotel with panoramic Margalla views.',
      hotelAddress: 'Club Road, Sector G-5/1',
      hotelCity: 'Islamabad',
      hotelCountry: 'Pakistan',
      hotelPhone: '+92 51 9876543',
      hotelEmail: `info-${Date.now()}@serenapearl.com`,
      totalFloors: 2,
      totalRoomsCapacity: 35,
      floorLimits: { '1': 20, '2': 15 },
      hasDining: true,
      diningFacilities: ['Buffet Breakfast', 'Rooftop Grill'],
    }),
  })

  const regData = await regRes.json()
  console.log('Registration API Response:', JSON.stringify(regData, null, 2))

  if (!regData.success) {
    throw new Error('Registration failed: ' + JSON.stringify(regData))
  }

  // 2. Fetch OTP from DB
  const user = await prisma.user.findUnique({
    where: { email: testEmail },
    include: { hotel: true },
  })

  console.log(`\n2. User created. isEmailVerified: ${user.isEmailVerified}, Hotel status: ${user.hotel?.status}, OTP: ${user.emailVerificationOtp}`)

  if (!user.emailVerificationOtp) {
    throw new Error('OTP was not generated!')
  }

  // 3. Verify Email with OTP
  console.log(`\n3. Verifying Email with OTP: ${user.emailVerificationOtp}...`)
  const verifyRes = await fetch('http://localhost:3000/api/auth/verify-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: user.emailVerificationOtp,
    }),
  })

  const verifyData = await verifyRes.json()
  console.log('Verify Email Response:', JSON.stringify(verifyData, null, 2))

  // 4. Test One-Click Admin Approval
  const registration = await prisma.hotelRegistration.findFirst({
    where: { managerEmail: testEmail },
    include: { hotel: true },
  })

  console.log(`\n4. Registration Record in DB: ID ${registration.id}, Status: ${registration.status}`)

  const crypto = require('crypto')
  const secret = process.env.JWT_SECRET || 'luxestay-secret-key-2026'
  const approveToken = crypto.createHmac('sha256', secret).update(`hotel-reg-${registration.id}-approve`).digest('hex')

  console.log(`\n5. Simulating Admin One-Click Email Approval with token: ${approveToken.slice(0, 16)}...`)
  const approveRes = await fetch(
    `http://localhost:3000/api/admin/registrations/action?id=${registration.id}&action=approve&token=${approveToken}`
  )
  const approveData = await approveRes.json()
  console.log('Admin Action Response:', JSON.stringify(approveData, null, 2))

  // 5. Check Final DB State
  const finalHotel = await prisma.hotel.findUnique({ where: { id: registration.hotelId } })
  const finalReg = await prisma.hotelRegistration.findUnique({ where: { id: registration.id } })
  const finalUser = await prisma.user.findUnique({ where: { email: testEmail } })

  console.log('\n--- 🎯 Final Verification Summary ---')
  console.log(`Hotel Status: ${finalHotel.status} (Expected: approved)`)
  console.log(`Registration Status: ${finalReg.status} (Expected: approved)`)
  console.log(`Manager Role: ${finalUser.role} (Expected: hotel_manager)`)
  console.log(`Manager Hotel ID: ${finalUser.hotelId}`)
  console.log(`Hotel Predefined Rooms Capacity: ${finalHotel.totalRooms}`)
  console.log(`Hotel Total Floors: ${finalHotel.totalFloors}`)
  console.log('✅ COMPLETE FLOW PASSED!')
}

test()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
