async function runTest() {
  const baseUrl = 'http://localhost:3000'
  console.log('--- 1. Testing Automatic Role Resolution Login (No Role Specified) ---')

  // Test Guest Login
  const guestRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'guest@example.com', password: 'Password123!' }),
  })
  const guestData = await guestRes.json()
  console.log('Guest Login Response:', guestData)

  // Test Manager Login
  const managerRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'manager@grandislamabad.com', password: 'manager123' }),
  })
  const managerData = await managerRes.json()
  console.log('Manager Login Response:', managerData)

  // Test Admin Login
  const adminRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@luxestay.com', password: 'admin123' }),
  })
  const adminData = await adminRes.json()
  console.log('Admin Login Response:', adminData)

  const testToken = guestData.token || managerData.token || adminData.token
  if (testToken) {
    console.log('\n--- 2. Testing Optional 2FA Toggle API for User Roles ---')

    const getRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
      headers: { Authorization: `Bearer ${testToken}` },
    })
    const getData = await getRes.json()
    console.log('2FA Status GET:', getData)

    const disableRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testToken}`,
      },
      body: JSON.stringify({ isTwoFactorEnabled: false }),
    })
    const disableData = await disableRes.json()
    console.log('Disable 2FA Result:', disableData)

    const enableRes = await fetch(`${baseUrl}/api/auth/two-factor`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testToken}`,
      },
      body: JSON.stringify({ isTwoFactorEnabled: true }),
    })
    const enableData = await enableRes.json()
    console.log('Enable 2FA Result:', enableData)
  }

  console.log('\n✅ Test execution complete!')
}

runTest()
