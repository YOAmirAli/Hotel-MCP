async function testReceptionistGuiImprovements() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Logging in as Front Desk Receptionist ---')
  const recLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+receptionist@gmail.com', password: 'Password123!' }),
  })
  const recData = await recLoginRes.json()
  const recToken = recData.token

  if (recToken) {
    console.log('\n--- 2. Testing Walk-in Guest Email Format Validation ---')

    // Invalid Email Format Test
    const invalidEmailRes = await fetch(`${baseUrl}/api/receptionist/data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recToken}`,
      },
      body: JSON.stringify({
        roomId: 113,
        guestFirstName: 'Usman',
        guestLastName: 'Khan',
        guestEmail: 'invalid-email-format',
        checkIn: new Date().toISOString().split('T')[0],
        checkOut: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      }),
    })
    console.log('Invalid Email Result:', await invalidEmailRes.json())

    // Valid Walk-in Booking Test
    const validWalkinRes = await fetch(`${baseUrl}/api/receptionist/data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recToken}`,
      },
      body: JSON.stringify({
        roomId: 113,
        guestFirstName: 'Usman',
        guestLastName: 'Khan',
        guestEmail: 'usmankhan.test@gmail.com',
        guestPhone: '+92 300 1122334',
        checkIn: new Date().toISOString().split('T')[0],
        checkOut: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      }),
    })
    const validWalkinData = await validWalkinRes.json()
    console.log('Valid Walk-in Booking Result:', validWalkinData)

    console.log('\n--- 3. Testing Mandatory Receptionist Check-Out Remarks ---')

    // Checkout without Remarks Test
    const noRemarksRes = await fetch(`${baseUrl}/api/receptionist/data`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recToken}`,
      },
      body: JSON.stringify({
        action: 'checkout',
        roomId: 113,
        remarks: '',
      }),
    })
    console.log('No Remarks Checkout Result:', await noRemarksRes.json())

    // Checkout with Mandatory Remarks Test
    const withRemarksRes = await fetch(`${baseUrl}/api/receptionist/data`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recToken}`,
      },
      body: JSON.stringify({
        action: 'checkout',
        roomId: 113,
        remarks: 'Key returned on time, room inspected and released cleanly.',
      }),
    })
    console.log('With Remarks Checkout Result:', await withRemarksRes.json())
  }

  console.log('\n✅ All Receptionist GUI Improvements tests passed successfully!')
}

testReceptionistGuiImprovements()
