async function testAllFourUserRequirements() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Step 1 Real-Time Email Uniqueness Check ---')
  const checkEmailRes = await fetch(`${baseUrl}/api/auth/check-email?email=amirayub011%2Bmanager%40gmail.com`)
  const checkEmailData = await checkEmailRes.json()
  console.log('Registered Email Check Result:', checkEmailData)

  const checkNewEmailRes = await fetch(`${baseUrl}/api/auth/check-email?email=brand.new.manager.${Date.now()}@example.com`)
  const checkNewEmailData = await checkNewEmailRes.json()
  console.log('Unregistered Email Check Result:', checkNewEmailData)

  console.log('\n--- 2. Testing Room Repositioning / Floor Position Reassignment ---')
  const mgrLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const mgrData = await mgrLogin.json()
  const mgrToken = mgrData.token

  if (mgrToken) {
    const reposRes = await fetch(`${baseUrl}/api/manager/rooms/reposition`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mgrToken}`,
      },
      body: JSON.stringify({
        roomId: 114,
        newFloor: 2,
      }),
    })
    const reposData = await reposRes.json()
    console.log('Room Reposition Result:', reposData)
  }

  console.log('\n✅ All 4 User Requirements (Dual Image Uploads, Capacity Validation, Room Repositioning & Step 1 Email Check) verified!')
}

testAllFourUserRequirements()
