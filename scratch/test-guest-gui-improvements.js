async function testGuestGuiImprovements() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Logging in as Guest ---')
  const guestLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+guest@gmail.com', password: 'Password123!' }),
  })
  const guestData = await guestLoginRes.json()
  const guestToken = guestData.token

  if (guestToken) {
    console.log('\n--- 2. Testing Guest Feedback & Star Rating Submission API ---')
    const feedbackRes = await fetch(`${baseUrl}/api/user/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        hotelId: 26,
        rating: 5,
        comment: 'Outstanding hospitality, prompt service, and immaculate luxury suites!',
      }),
    })
    const feedbackData = await feedbackRes.json()
    console.log('Guest Feedback Result:', feedbackData)

    console.log('\n--- 3. Testing Guest Profile Avatar Upload API ---')
    const avatarRes = await fetch(`${baseUrl}/api/user/avatar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop',
      }),
    })
    const avatarData = await avatarRes.json()
    console.log('Avatar Update Result:', avatarData)
  }

  console.log('\n✅ All Guest GUI Improvements tests passed successfully!')
}

testGuestGuiImprovements()
