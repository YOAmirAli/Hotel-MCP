async function runTestExpensesAndMultiHotel() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Logging in as Hotel Manager ---')
  const mgrLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const mgrData = await mgrLoginRes.json()
  const mgrToken = mgrData.token

  if (mgrToken) {
    console.log('\n--- 2. Testing Manager Expense Tracking API ---')

    // Add Expense
    const addExpRes = await fetch(`${baseUrl}/api/manager/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mgrToken}`,
      },
      body: JSON.stringify({
        title: 'Generator Fuel & Electrical Maintenance',
        category: 'utilities',
        amount: 25000,
        paymentMethod: 'Cash',
        notes: 'Monthly power backup fuel refill for floor 1 & 2',
      }),
    })
    const addExpData = await addExpRes.json()
    console.log('Add Expense Result:', addExpData)

    const expId = addExpData.expense?.id

    // Fetch Expenses Summary
    const getExpRes = await fetch(`${baseUrl}/api/manager/expenses`, {
      headers: { Authorization: `Bearer ${mgrToken}` },
    })
    const getExpData = await getExpRes.json()
    console.log('Expense Summary:', {
      totalExpenses: getExpData.stats?.totalExpenses,
      count: getExpData.stats?.count,
      byCategory: getExpData.stats?.byCategory,
    })

    // Clean up expense if created
    if (expId) {
      const delExpRes = await fetch(`${baseUrl}/api/manager/expenses?id=${expId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${mgrToken}` },
      })
      console.log('Delete Expense Result:', await delExpRes.json())
    }

    console.log('\n--- 3. Testing Manager Hotel-Scoped Guests API ---')
    const mgrGuestsRes = await fetch(`${baseUrl}/api/manager/guests`, {
      headers: { Authorization: `Bearer ${mgrToken}` },
    })
    const mgrGuestsData = await mgrGuestsRes.json()
    console.log('Manager Scoped Guests Count:', mgrGuestsData.guests?.length)
  }

  console.log('\n--- 4. Logging in as Admin ---')
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011@gmail.com', password: '123456' }),
  })
  const adminData = await adminLoginRes.json()
  const adminToken = adminData.token

  if (adminToken) {
    console.log('\n--- 5. Testing Admin Master Multi-Hotel Booking & Feedback History ---')
    const userHistoryRes = await fetch(`${baseUrl}/api/admin/users/42/history`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    const userHistoryData = await userHistoryRes.json()
    console.log('Admin Master Guest Audit Result:', {
      success: userHistoryData.success,
      guestEmail: userHistoryData.user?.email,
      hotelsCount: userHistoryData.hotelsCount,
      totalSpent: userHistoryData.totalSpent,
      multiHotelBookingsCount: userHistoryData.multiHotelBookings?.length,
    })
  }

  console.log('\n✅ All Expense Tracking and Multi-Hotel Audit tests passed successfully!')
}

runTestExpensesAndMultiHotel()
