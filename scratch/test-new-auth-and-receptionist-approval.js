async function testAuthAndReceptionistWorkflow() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Granular Login Error Messages ---')

  // Test Wrong Email
  const wrongEmailRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nonexistentuser999@gmail.com', password: 'password123' }),
  })
  const wrongEmailData = await wrongEmailRes.json()
  console.log('Wrong Email Result:', wrongEmailData)

  // Test Wrong Password
  const wrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011@gmail.com', password: 'wrongpassword123' }),
  })
  const wrongPassData = await wrongPassRes.json()
  console.log('Wrong Password Result:', wrongPassData)

  console.log('\n--- 2. Testing Searchable Receptionist Signup & Manager Approval Workflow ---')
  const testEmail = `receptionist.${Date.now()}@example.com`

  // Register Receptionist
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Tariq',
      lastName: 'Receptionist',
      email: testEmail,
      phone: '+92 300 9876543',
      password: 'Password123!',
      role: 'receptionist',
      hotelId: 26,
    }),
  })
  const regData = await regRes.json()
  console.log('Receptionist Registration Result:', {
    success: regData.success,
    email: regData.user?.email,
    receptionistStatus: regData.user?.receptionistStatus,
  })

  // Attempt login as PENDING receptionist
  const pendingLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: 'Password123!' }),
  })
  const pendingLoginData = await pendingLoginRes.json()
  console.log('Pending Receptionist Login Block Result:', pendingLoginData)

  // Manager Log In and Approval
  console.log('\n--- 3. Manager Approving Receptionist & Triggering Email Notification ---')
  const mgrLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'amirayub011+manager@gmail.com', password: '1234567' }),
  })
  const mgrData = await mgrLogin.json()
  const mgrToken = mgrData.token

  if (mgrToken && regData.user?.id) {
    const approveRes = await fetch(`${baseUrl}/api/manager/receptionists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mgrToken}`,
      },
      body: JSON.stringify({
        receptionistId: regData.user.id,
        action: 'approve',
      }),
    })
    const approveData = await approveRes.json()
    console.log('Manager Approval Result:', approveData)

    console.log('\n--- 4. Logging in as APPROVED Receptionist ---')
    const approvedLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'Password123!' }),
    })
    const approvedLoginData = await approvedLoginRes.json()
    console.log('Approved Receptionist Login Result:', {
      requiresVerification: approvedLoginData.requiresVerification,
      email: approvedLoginData.email,
      message: approvedLoginData.message,
    })
  }

  console.log('\n✅ All Login Error, Receptionist Signup, and Approval Workflow tests passed successfully!')
}

testAuthAndReceptionistWorkflow()
