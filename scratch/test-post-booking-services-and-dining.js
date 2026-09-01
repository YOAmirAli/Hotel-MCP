async function testPostBookingServicesAndDining() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Creating Initial Booking ---')
  const checkInStr = new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
  const checkOutStr = new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0]
  const guestEmail = `service.add.${Date.now()}@example.com`

  const createRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestEmail,
      guestFirstName: 'Bilal',
      guestLastName: 'Sheikh',
      roomId: 114,
      checkIn: checkInStr,
      checkOut: checkOutStr,
      guests: 2,
    }),
  })
  const createData = await createRes.json()
  console.log('Initial Booking Created:', createData)

  const bookingId = createData.data?.bookingId
  const initialTotal = createData.data?.totalAmount

  if (!bookingId) {
    console.error('Failed to create booking for service add-on test!')
    return
  }

  console.log('\n--- 2. Guest Adding Extra Add-on Service (VIP Airport Chauffeur: PKR 5,000) ---')
  // Login to get user token
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const loginData = await loginRes.json()
  const token = loginData.token

  const addServiceRes = await fetch(`${baseUrl}/api/user/bookings/${bookingId}/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      serviceName: 'VIP Airport Chauffeur Transfer',
      price: 5000,
    }),
  })
  const addServiceData = await addServiceRes.json()
  console.log('Add Service Result:', addServiceData)

  console.log('\n--- 3. Verifying Stay Total Recalculation ---')
  console.log('Initial Total:', initialTotal)
  console.log('Updated Total:', addServiceData.totalAmount)
  console.log('Price Difference:', addServiceData.totalAmount - initialTotal)

  if (addServiceData.totalAmount - initialTotal === 5000) {
    console.log('\n✅ Post-booking service add-on with dynamic total recalculation verified!')
  } else {
    console.error('\n❌ Total price mismatch after adding service!')
  }
}

testPostBookingServicesAndDining()
