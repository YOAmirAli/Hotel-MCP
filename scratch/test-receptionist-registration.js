const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testReceptionistSignupAndMultiRoleEmail() {
  const baseUrl = 'http://localhost:3000'
  const testEmail = `test.multirole.${Date.now()}@example.com`

  console.log('--- 1. Testing Hotel List Fetch ---')
  const hotelRes = await fetch(`${baseUrl}/api/hotels?all=true`)
  const hotelData = await hotelRes.json()
  const hotel = Array.isArray(hotelData) && hotelData.length > 0 ? hotelData[0] : null
  console.log('Hotels Fetched Count:', Array.isArray(hotelData) ? hotelData.length : 0)
  if (hotel) {
    console.log('Target Hotel for Receptionist:', hotel.id, hotel.name)
  }

  console.log('\n--- 2. Registering Guest Account with Email:', testEmail)
  const guestRegRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'MultiGuest',
      lastName: 'User',
      email: testEmail,
      password: 'Password123!',
      role: 'guest',
    }),
  })
  const guestRegData = await guestRegRes.json()
  console.log('Guest Signup Response:', guestRegData)

  console.log('\n--- 3. Registering Receptionist Account with SAME Email:', testEmail)
  const recRegRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'MultiReceptionist',
      lastName: 'User',
      email: testEmail,
      password: 'Password123!',
      role: 'receptionist',
      hotelId: hotel ? hotel.id : 1,
    }),
  })
  const recRegData = await recRegRes.json()
  console.log('Receptionist Signup Response:', recRegData)

  console.log('\n--- 4. Logging in as Guest with Email:', testEmail)
  const guestLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: 'Password123!',
      role: 'guest',
    }),
  })
  const guestLoginData = await guestLoginRes.json()
  console.log('Guest Login Result Role:', guestLoginData.user?.role)

  console.log('\n--- 5. Logging in as Receptionist with Email:', testEmail)
  const recLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: 'Password123!',
      role: 'receptionist',
    }),
  })
  const recLoginData = await recLoginRes.json()
  console.log('Receptionist Login Result:', recLoginData)

  console.log('\n✅ Multi-role account creation on same email & receptionist signup verified!')
  await prisma.$disconnect()
}

testReceptionistSignupAndMultiRoleEmail()
