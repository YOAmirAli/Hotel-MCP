const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testRealUsers() {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true, isTwoFactorEnabled: true }
    })
    console.log('Registered Database Users:', users)

    if (users.length > 0) {
      const targetUser = users[0]
      console.log('\nTesting login for DB User:', targetUser.email)

      const baseUrl = 'http://localhost:3000'
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetUser.email, password: '1234567' }),
      })
      const loginData = await loginRes.json()
      console.log('Login Response:', loginData)

      if (loginData.token) {
        console.log('\nTesting 2FA Toggle for user:', targetUser.email)
        const disableRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${loginData.token}`,
          },
          body: JSON.stringify({ isTwoFactorEnabled: false }),
        })
        const disableData = await disableRes.json()
        console.log('Disable 2FA Result:', disableData)

        const enableRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${loginData.token}`,
          },
          body: JSON.stringify({ isTwoFactorEnabled: true }),
        })
        const enableData = await enableRes.json()
        console.log('Enable 2FA Result:', enableData)
      }
    }
  } catch (err) {
    console.error('Error:', err)
  } finally {
    await prisma.$disconnect()
  }
}

testRealUsers()
