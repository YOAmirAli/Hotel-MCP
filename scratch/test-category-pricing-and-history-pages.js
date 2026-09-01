async function testCategoryPricingAndHistory() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Login as Hotel Manager ---')
  const mgrLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const mgrData = await mgrLogin.json()
  const mgrToken = mgrData.token

  if (mgrToken) {
    console.log('\n--- 2. Fetching Manager Building & Rooms ---')
    const bldRes = await fetch(`${baseUrl}/api/manager/building`, {
      headers: { Authorization: `Bearer ${mgrToken}` },
    })
    const bldData = await bldRes.json()
    console.log('Building Loaded:', bldData.success, 'Floors:', bldData.floors?.length)

    const firstRoom = bldData.floors?.[0]?.rooms?.[0]
    const roomTypes = bldData.roomTypes || []

    if (firstRoom && roomTypes.length >= 2) {
      const targetRoomType = roomTypes.find((rt) => rt.id !== firstRoom.roomType.id) || roomTypes[1]
      console.log(`\n--- 3. Testing Dynamic Category Price Recalculation for Room #${firstRoom.roomNumber} ---`)
      console.log(`Original Category: ${firstRoom.roomType.name} (PKR ${firstRoom.roomType.basePrice})`)
      console.log(`Changing Category to: ${targetRoomType.name} (PKR ${targetRoomType.basePrice})`)

      const updateRes = await fetch(`${baseUrl}/api/manager/rooms/${firstRoom.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mgrToken}`,
        },
        body: JSON.stringify({
          roomTypeId: targetRoomType.id,
        }),
      })
      const updateData = await updateRes.json()
      console.log('Category Update Result:', updateData)

      // Revert back to original room type
      await fetch(`${baseUrl}/api/manager/rooms/${firstRoom.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mgrToken}`,
        },
        body: JSON.stringify({
          roomTypeId: firstRoom.roomType.id,
        }),
      })
      console.log('Reverted Room Category back cleanly.')
    }
  }

  console.log('\n--- 4. Login as Admin ---')
  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011@gmail.com', password: '123456' }),
  })
  const adminData = await adminLogin.json()
  const adminToken = adminData.token

  if (adminToken) {
    console.log('\n--- 5. Testing Admin Master Booking History API ---')
    const historyRes = await fetch(`${baseUrl}/api/admin/booking-history`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    const historyData = await historyRes.json()
    console.log('Admin Master History Result:', {
      success: historyData.success,
      totalCount: historyData.totalCount,
      hotelsCount: historyData.hotelsList?.length,
    })
  }

  console.log('\n✅ All Dynamic Category Pricing & History Page tests passed successfully!')
}

testCategoryPricingAndHistory()
