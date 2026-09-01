async function testAdminAndManager() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Admin Login (amirayub011@gmail.com) ---')
  const adminRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011@gmail.com', password: '123456' }),
  })
  const adminData = await adminRes.json()
  console.log('Admin Login Response:', adminData)

  console.log('\n--- 2. Testing Manager Login (amirayub011+manager@gmail.com) ---')
  const managerRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const managerData = await managerRes.json()
  console.log('Manager Login Response:', managerData)

  const token = adminData.token || managerData.token
  if (token) {
    console.log('\n--- 3. Testing 2FA Toggle for Admin/Manager ---')
    const disableRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isTwoFactorEnabled: false }),
    })
    console.log('Disable 2FA Result:', await disableRes.json())
  }
}

testAdminAndManager()
