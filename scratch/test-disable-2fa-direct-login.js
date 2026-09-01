const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testDirectLoginWhen2FADisabled() {
  const baseUrl = 'http://localhost:3000'

  console.log('1. Setting isTwoFactorEnabled = false for admin account...')
  await prisma.user.update({
    where: { email: 'amirayub011@gmail.com' },
    data: { isTwoFactorEnabled: false },
  })

  console.log('2. Attempting Admin Login with 2FA disabled...')
  const adminRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011@gmail.com', password: '123456' }),
  })
  const adminData = await adminRes.json()
  console.log('Admin Direct Login Response:', adminData)

  console.log('\n3. Toggling 2FA back ON via /api/auth/two-factor API...')
  if (adminData.token) {
    const toggleRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminData.token}`,
      },
      body: JSON.stringify({ isTwoFactorEnabled: true }),
    })
    const toggleData = await toggleRes.json()
    console.log('Toggle 2FA Response:', toggleData)
  }

  await prisma.$disconnect()
}

testDirectLoginWhen2FADisabled()
