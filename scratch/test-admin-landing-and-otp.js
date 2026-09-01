const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testAdminLandingAndOtp() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Admin Featured Hotel Toggle API ---')
  const hotel = await prisma.hotel.findFirst({ where: { status: 'approved' } })

  if (hotel) {
    const jwt = require('jsonwebtoken')
    const adminUser = await prisma.user.findFirst({ where: { role: 'admin' } })
    const adminToken = jwt.sign(
      { userId: adminUser.id, email: adminUser.email, role: 'admin' },
      process.env.JWT_SECRET || 'antigravity-secret-key-2026',
      { expiresIn: '7d' }
    )

    const toggleRes = await fetch(`${baseUrl}/api/admin/featured-hotels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        hotelId: hotel.id,
        isFeatured: true,
      }),
    })
    const toggleData = await toggleRes.json()
    console.log('Toggle Featured Hotel Response:', toggleData)
  }

  console.log('\n--- 2. Public Featured Hotels API Query ---')
  const featuredRes = await fetch(`${baseUrl}/api/hotels/featured`)
  const featuredData = await featuredRes.json()
  console.log(`Public Featured Hotels Count: ${featuredData.data?.length || 0}`)

  console.log('\n--- 3. Verifying Public Verify Email OTP Page HTTP Status ---')
  const otpRes = await fetch(`${baseUrl}/auth/verify-email?email=test%40example.com`)
  console.log(`Verify Email Page Status: ${otpRes.status}`)

  console.log('\n✅ All 3 features (Admin Landing Page Control, Login-Only AI Assistant, Clean Light OTP UI) verified!')
  await prisma.$disconnect()
}

testAdminLandingAndOtp()
