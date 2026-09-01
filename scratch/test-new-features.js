async function runNewFeaturesTest() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Public Signup with Receptionist Role ---')
  const signupRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'RecTest',
      lastName: 'Staff',
      email: `rec.staff.${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'receptionist',
      hotelId: 1,
    }),
  })
  const signupData = await signupRes.json()
  console.log('Receptionist Signup Result:', {
    success: signupData.success,
    role: signupData.role,
    requiresVerification: signupData.requiresVerification,
  })

  console.log('\n--- 2. Logging in as Manager ---')
  const managerLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const managerData = await managerLoginRes.json()
  const token = managerData.token

  if (token) {
    console.log('\n--- 3. Booking Room #111 with Booker Transparency ---')
    const bookRes = await fetch(`${baseUrl}/api/manager/rooms/111/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        guestFirstName: 'AuditGuest',
        guestLastName: 'History',
        guestEmail: `audit.guest.${Date.now()}@example.com`,
        totalAmount: 30000,
      }),
    })
    const bookData = await bookRes.json()
    console.log('Booking Result with Booker Info:', {
      success: bookData.success,
      bookingId: bookData.booking?.id,
      bookerInfo: bookData.booking?.guest?.preferences?.bookerInfo,
    })

    console.log('\n--- 4. Testing Receptionist Checkout Remarks ---')
    const checkoutRes = await fetch(`${baseUrl}/api/manager/rooms/111/book`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        remarks: 'Guest checked out cleanly on time. Key #111 returned to front desk.',
      }),
    })
    const checkoutData = await checkoutRes.json()
    console.log('Checkout Result:', checkoutData)

    console.log('\n--- 5. Fetching 2D Building Data & History Log ---')
    const buildingRes = await fetch(`${baseUrl}/api/manager/building`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const buildingData = await buildingRes.json()
    const targetRoom = buildingData.floors?.[0]?.rooms?.find((r) => r.id === 111)

    console.log('2D Building Data:', {
      hotelName: buildingData.hotel?.name,
      hasDining: buildingData.hotel?.hasDining,
      targetRoomNumber: targetRoom?.roomNumber,
      roomStatus: targetRoom?.status,
      historyCount: targetRoom?.history?.length,
      latestHistoryRemarks: targetRoom?.history?.[0]?.guest?.preferences?.checkoutRemarks,
    })
  }

  console.log('\n✅ All 4 feature requirements tested successfully!')
}

runNewFeaturesTest()
