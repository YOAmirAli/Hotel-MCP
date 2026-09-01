async function testLogin(email, password) {
  try {
    const res = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    console.log(`Login test for [${email}]:`, {
      status: res.status,
      success: data.success,
      role: data.user?.role,
      redirectUrl: data.redirectUrl,
      requiresVerification: data.requiresVerification,
      error: data.error || data.message,
    })
  } catch (err) {
    console.error(`Login error for [${email}]:`, err.message)
  }
}

async function run() {
  console.log('--- Testing Login API ---\n')
  await testLogin('admin@luxestay.com', 'Password123!')
  await testLogin('demo.manager@luxestay.com', 'Password123!')
  await testLogin('demo.receptionist@luxestay.com', 'Password123!')
  await testLogin('demo.guest@luxestay.com', 'Password123!')
  await testLogin('amirayub011@gmail.com', 'Password123!')
}

run()
