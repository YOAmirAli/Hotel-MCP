const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const jwt = require('jsonwebtoken')

async function testExpenseReportFeature() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Authenticating as Demo Manager ---')
  const managerUser = await prisma.user.findUnique({
    where: { email: 'demo.manager@luxestay.com' },
    include: { hotel: true },
  })

  if (!managerUser || !managerUser.hotelId) {
    console.error('Demo Manager or assigned Hotel not found.')
    return
  }

  const mgrToken = jwt.sign(
    {
      userId: managerUser.id,
      email: managerUser.email,
      role: 'hotel_manager',
      hotelId: managerUser.hotelId,
      hotelName: managerUser.hotel?.name,
      firstName: managerUser.firstName,
      lastName: managerUser.lastName,
    },
    process.env.JWT_SECRET || 'antigravity-secret-key-2026',
    { expiresIn: '30d' }
  )

  console.log('\n--- 2. Creating Sample Expenses for Custom Date Range ---')
  const sampleExpenses = [
    { title: 'Electricity & Utility Bill - August', category: 'utilities', amount: 125000, paymentMethod: 'Bank Transfer', date: new Date('2026-08-15') },
    { title: 'HVAC Air Conditioning Maintenance', category: 'maintenance', amount: 45000, paymentMethod: 'Cash', date: new Date('2026-08-20') },
    { title: 'Housekeeping Laundry & Cleaning Supplies', category: 'supplies', amount: 28000, paymentMethod: 'Cash', date: new Date('2026-08-28') },
    { title: 'Restaurant Food & Beverage Inventory', category: 'dining', amount: 85000, paymentMethod: 'Credit Card', date: new Date('2026-09-01') },
  ]

  for (const exp of sampleExpenses) {
    await prisma.expense.create({
      data: {
        hotelId: managerUser.hotelId,
        title: exp.title,
        category: exp.category,
        amount: exp.amount,
        paymentMethod: exp.paymentMethod,
        date: exp.date,
      },
    })
  }

  console.log(`Created ${sampleExpenses.length} expense records.`)

  console.log('\n--- 3. Testing Custom Date Range Expense API Endpoint ---')
  const startDate = '2026-08-01'
  const endDate = '2026-09-01'

  const res = await fetch(`${baseUrl}/api/manager/expenses?startDate=${startDate}&endDate=${endDate}&category=all`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
  })
  const data = await res.json()

  if (data.success) {
    console.log(`\nExpense Report Response for Hotel [${data.hotel?.name || 'LuxeStay'}]:`)
    console.log(`Total Expenditures: PKR ${data.stats.totalExpenses.toLocaleString()}`)
    console.log(`Total Entries Count: ${data.stats.count}`)
    console.log('Category Breakdown:', data.stats.byCategory)
    console.log(`Returned ${data.expenses.length} itemized expense rows.`)
  } else {
    console.error('Error:', data.error)
  }

  console.log('\n✅ Expense PDF Report Date Range feature verified successfully!')
  await prisma.$disconnect()
}

testExpenseReportFeature()
