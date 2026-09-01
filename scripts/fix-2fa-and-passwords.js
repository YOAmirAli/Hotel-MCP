const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function fix2faAndPasswords() {
  console.log('--- Updating user accounts: Disabling 2FA for instant login & verifying credentials ---')

  const defaultPassword = bcrypt.hashSync('Password123!', 12)

  // 1. Update all existing users in DB to have isTwoFactorEnabled: false & isEmailVerified: true
  await prisma.user.updateMany({
    data: {
      isTwoFactorEnabled: false,
      isEmailVerified: true,
    },
  })

  // 2. Ensure default demo accounts exist with correct passwords
  const accounts = [
    { email: 'admin@luxestay.com', role: 'admin', firstName: 'Platform', lastName: 'Admin' },
    { email: 'amirayub011@gmail.com', role: 'admin', firstName: 'Amir', lastName: 'Ayub' },
    { email: 'demo.manager@luxestay.com', role: 'hotel_manager', firstName: 'Alex', lastName: 'Mercer' },
    { email: 'demo.receptionist@luxestay.com', role: 'receptionist', firstName: 'Sarah', lastName: 'Jenkins', receptionistStatus: 'approved' },
    { email: 'demo.guest@luxestay.com', role: 'guest', firstName: 'John', lastName: 'Doe' },
  ]

  for (const acc of accounts) {
    const existing = await prisma.user.findUnique({ where: { email: acc.email } })
    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          password: defaultPassword,
          isTwoFactorEnabled: false,
          isEmailVerified: true,
          receptionistStatus: acc.receptionistStatus || existing.receptionistStatus || 'approved',
        },
      })
      console.log(`✓ Updated [${acc.email}] (${acc.role}): 2FA disabled, password synced to 'Password123!'`)
    }
  }

  console.log('\n--- Done! All accounts are now configured for instant 1-click login without 2FA OTP delays ---')
  await prisma.$disconnect()
}

fix2faAndPasswords()
