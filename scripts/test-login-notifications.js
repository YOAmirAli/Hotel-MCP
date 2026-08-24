require('dotenv').config()

async function testNotifications() {
  console.log('--- 🧪 Testing Login Security Notifications for Admin & Manager ---')

  // 1. Test Admin Login Notification
  console.log('\n1. Logging in as Sole Admin (amirayub011@gmail.com)...')
  const adminRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'amirayub011@gmail.com',
      password: 'admin123',
      role: 'admin',
    }),
  })
  const adminData = await adminRes.json()
  console.log('Admin Login Response:', JSON.stringify(adminData, null, 2))

  // 2. Test Manager Login Notification
  console.log('\n2. Logging in as Hotel Manager (manager@grandislamabad.com)...')
  const managerRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'manager@grandislamabad.com',
      password: 'manager123',
      role: 'hotel_manager',
    }),
  })
  const managerData = await managerRes.json()
  console.log('Manager Login Response:', JSON.stringify(managerData, null, 2))

  console.log('\n✅ Login security notification tests completed!')
}

testNotifications().catch(console.error)
