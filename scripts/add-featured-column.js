require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function migrate() {
  await prisma.$executeRawUnsafe(`
    ALTER TABLE hotels ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
  `)
  console.log('✅ Column is_featured added/verified on hotels table!')

  // Set the premier hotel (Hotel ID 1) as featured initially
  await prisma.$executeRawUnsafe(`
    UPDATE hotels SET is_featured = true WHERE id = 1;
  `)

  // Check unique hotels and set distinct ones if needed
  const hotels = await prisma.$queryRawUnsafe(`SELECT id, name, city, is_featured, status FROM hotels ORDER BY id ASC`)
  console.log('Current Hotels in Database:')
  console.table(hotels)
}

migrate()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
