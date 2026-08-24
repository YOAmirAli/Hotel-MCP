const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  const adminEmail = 'amirayub011@gmail.com'
  const hashedPassword = bcrypt.hashSync('1234567', 10)
  
  // 1. Check if amirayub011@gmail.com exists
  let user = await prisma.user.findUnique({
    where: { email: adminEmail }
  })

  if (user) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        role: 'admin',
        isEmailVerified: true,
        firstName: 'Amir',
        lastName: 'Ayub',
      }
    })
    console.log(`✅ Updated ${adminEmail} to Admin with password '1234567'.`)
  } else {
    // Check if old admin exists and rename
    const oldAdmin = await prisma.user.findUnique({
      where: { email: 'admin@luxestay.com' }
    })

    if (oldAdmin) {
      user = await prisma.user.update({
        where: { id: oldAdmin.id },
        data: {
          email: adminEmail,
          password: hashedPassword,
          firstName: 'Amir',
          lastName: 'Ayub',
          role: 'admin',
          isEmailVerified: true,
        }
      })
      console.log(`✅ Renamed old admin account to ${adminEmail} with password '1234567'.`)
    } else {
      user = await prisma.user.create({
        data: {
          email: adminEmail,
          password: hashedPassword,
          firstName: 'Amir',
          lastName: 'Ayub',
          role: 'admin',
          isEmailVerified: true,
        }
      })
      console.log(`✅ Created fresh Admin account ${adminEmail} with password '1234567'.`)
    }
  }

  // Demote any other admin users to prevent multi-admin
  const otherAdmins = await prisma.user.findMany({
    where: {
      role: 'admin',
      email: { not: adminEmail }
    }
  })

  for (const other of otherAdmins) {
    await prisma.user.update({
      where: { id: other.id },
      data: { role: 'guest' }
    })
    console.log(`ℹ️ Demoted ${other.email} to guest.`)
  }

  console.log('🎉 Admin setup completed! Sole admin email:', adminEmail)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
