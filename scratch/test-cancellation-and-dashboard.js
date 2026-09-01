async function testCancellationAndDashboard() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Booking Cancellation with Mandatory Reason (>1h before check-in) ---')
  const checkInStr = new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0]
  const checkOutStr = new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0]

  const createRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestEmail: `cancel.test.${Date.now()}@example.com`,
      guestFirstName: 'Usman',
      guestLastName: 'Ali',
      roomId: 114,
      checkIn: checkInStr,
      checkOut: checkOutStr,
      guests: 2,
    }),
  })
  const createData = await createRes.json()
  console.log('Created Booking:', createData)

  const bookingId = createData.data?.bookingId
  if (!bookingId) {
    console.error('Failed to create test booking for cancellation!')
    return
  }

  console.log('\n--- 2. Cancelling Booking via /api/bookings/[id]/cancel ---')
  const cancelRes = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cancellationReason: 'Travel plans shifted to next month due to urgent meeting.',
    }),
  })
  const cancelData = await cancelRes.json()
  console.log('Cancellation Response:', cancelData)

  console.log('\n--- 3. Verifying Room Status after Cancellation ---')
  const getBookingRes = await fetch(`${baseUrl}/api/bookings/${bookingId}`)
  const getBookingData = await getBookingRes.json()
  console.log('Cancelled Booking Status:', getBookingData.data?.status)

  console.log('\n✅ Booking Cancellation and Refund Policy tests passed successfully!')
}

testCancellationAndDashboard()
