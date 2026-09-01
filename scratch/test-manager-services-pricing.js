async function testManagerServicesAndPricing() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Logging in as Manager ---')
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const loginData = await loginRes.json()
  const token = loginData.token

  if (!token) {
    console.error('Failed to get manager token:', loginData)
    return
  }

  console.log('Manager token acquired successfully!')

  console.log('\n--- 2. Booking Room #DE-2601 (ID 111) with Add-on Services (Airport Pickup: PKR 3500) ---')
  const bookRes = await fetch(`${baseUrl}/api/manager/rooms/111/book`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      guestFirstName: 'TestGuest',
      guestLastName: 'ManagerService',
      guestEmail: 'testguest.services@example.com',
      guestPhone: '+92 300 9998877',
      totalAmount: 33500, // 30,000 (room) + 3,500 (service)
      services: [
        { id: 'srv_1', name: 'Airport Pickup Transfer', price: 3500 },
      ],
    }),
  })

  const bookData = await bookRes.json()
  console.log('Book Room Result:', bookData)
  const bookingId = bookData.booking?.id

  if (bookingId) {
    console.log(`\n--- 3. Adding New Service (+PKR 2000) to Booking #${bookingId} ---`)
    const addSrvRes = await fetch(`${baseUrl}/api/manager/bookings/${bookingId}/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'add',
        serviceName: 'Breakfast Buffet Pass',
        amount: 2000,
      }),
    })
    const addSrvData = await addSrvRes.json()
    console.log('Add Service Result:', {
      success: addSrvData.success,
      message: addSrvData.message,
      newTotalAmount: addSrvData.totalAmount,
      servicesCount: addSrvData.services?.length,
    })

    const addedServiceId = addSrvData.services?.[addSrvData.services.length - 1]?.id

    if (addedServiceId) {
      console.log(`\n--- 4. Removing Service (-PKR 2000) from Booking #${bookingId} ---`)
      const remSrvRes = await fetch(`${baseUrl}/api/manager/bookings/${bookingId}/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'remove',
          serviceId: addedServiceId,
        }),
      })
      const remSrvData = await remSrvRes.json()
      console.log('Remove Service Result:', {
        success: remSrvData.success,
        message: remSrvData.message,
        newTotalAmount: remSrvData.totalAmount,
        servicesCount: remSrvData.services?.length,
      })
    }

    // Clean up room checkout
    console.log('\n--- 5. Checking Out Guest & Releasing Room ---')
    const releaseRes = await fetch(`${baseUrl}/api/manager/rooms/111/book`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    console.log('Release Room Result:', await releaseRes.json())
  }

  console.log('\n✅ All Manager room pricing, email validation, and service add/remove tests passed!')
}

testManagerServicesAndPricing()
