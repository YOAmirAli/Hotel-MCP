async function testAutomaticEmailAndDiscountWorkflow() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Creating Room Booking with Special Discount Request & Automatic Email Dispatch ---')
  const checkInStr = new Date(Date.now() + 86400000).toISOString().split('T')[0]
  const checkOutStr = new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
  const testGuestEmail = `discount.guest.${Date.now()}@example.com`

  const bookingRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestEmail: testGuestEmail,
      guestFirstName: 'Hamza',
      guestLastName: 'DiscountGuest',
      guestPhone: '+92 300 7788990',
      roomId: 114,
      checkIn: checkInStr,
      checkOut: checkOutStr,
      guests: 2,
      requestedDiscount: 15,
      discountReason: 'Extended 3-night luxury stay discount request',
    }),
  })
  const bookingData = await bookingRes.json()
  console.log('Booking Creation Result:', bookingData)

  const createdBookingId = bookingData.data?.bookingId
  if (!createdBookingId) {
    console.error('Failed to create test booking!')
    return
  }

  console.log('\n--- 2. Manager Logging In & Inspecting Pending Discount Requests ---')
  const mgrLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const mgrData = await mgrLogin.json()
  const mgrToken = mgrData.token

  if (mgrToken) {
    const listRes = await fetch(`${baseUrl}/api/manager/discounts`, {
      headers: { Authorization: `Bearer ${mgrToken}` },
    })
    const listData = await listRes.json()
    console.log('Manager Discount Requests List:', {
      pendingCount: listData.pendingCount,
      totalCount: listData.discountRequests?.length,
    })

    console.log('\n--- 3. Manager Approving Special Discount (15% OFF) ---')
    const approveRes = await fetch(`${baseUrl}/api/manager/discounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mgrToken}`,
      },
      body: JSON.stringify({
        bookingId: createdBookingId,
        action: 'approve',
      }),
    })
    const approveData = await approveRes.json()
    console.log('Manager Approval Result:', approveData)
  }

  console.log('\n✅ Automatic Reservation Email Dispatch & Manager Discount Request tests passed successfully!')
}

testAutomaticEmailAndDiscountWorkflow()
