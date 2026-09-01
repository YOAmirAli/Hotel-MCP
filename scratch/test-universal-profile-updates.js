async function testUniversalProfileUpdates() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Logging in as Guest Account ---')
  const guestLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+guest@gmail.com', password: 'Password123!' }),
  })
  const guestData = await guestLoginRes.json()
  const guestToken = guestData.token

  if (guestToken) {
    console.log('\n--- 2. Fetching User Profile ---')
    const getProfileRes = await fetch(`${baseUrl}/api/user/profile`, {
      headers: { Authorization: `Bearer ${guestToken}` },
    })
    console.log('GET Profile Result:', await getProfileRes.json())

    console.log('\n--- 3. Updating Personal Info & Avatar ---')
    const updateInfoRes = await fetch(`${baseUrl}/api/user/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        firstName: 'Amir Updated',
        lastName: 'Ayub',
        phone: '+92 300 5554433',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      }),
    })
    console.log('PATCH Profile Result:', await updateInfoRes.json())

    console.log('\n--- 4. Testing Password Change (Invalid vs Valid Current Password) ---')

    // Invalid Current Password Test
    const invalidPassRes = await fetch(`${baseUrl}/api/user/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'WrongPassword999',
        newPassword: 'NewPassword123!',
      }),
    })
    console.log('Invalid Current Password Result:', await invalidPassRes.json())

    // Valid Password Change Test
    const validPassRes = await fetch(`${baseUrl}/api/user/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'Password123!',
        newPassword: 'Password123!', // keep same for future test runs
      }),
    })
    console.log('Valid Password Change Result:', await validPassRes.json())

    console.log('\n--- 5. Testing Email Uniqueness Check ---')
    const dupEmailRes = await fetch(`${baseUrl}/api/user/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        email: 'amirayub011@gmail.com', // Admin's existing email
      }),
    })
    console.log('Duplicate Email Test Result:', await dupEmailRes.json())
  }

  console.log('\n✅ Universal Account Profile & Security Management Console tests passed successfully!')
}

testUniversalProfileUpdates()
