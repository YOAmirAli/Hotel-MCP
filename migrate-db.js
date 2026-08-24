const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    console.log('Adding spa columns to PostgreSQL...');
    const statements = [
      'ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "has_spa" BOOLEAN DEFAULT false;',
      'ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "spa_services" JSONB;',
      'ALTER TABLE "hotel_registrations" ADD COLUMN IF NOT EXISTS "has_dining" BOOLEAN DEFAULT false;',
      'ALTER TABLE "hotel_registrations" ADD COLUMN IF NOT EXISTS "dining_facilities" JSONB;',
      'ALTER TABLE "hotel_registrations" ADD COLUMN IF NOT EXISTS "has_spa" BOOLEAN DEFAULT false;',
      'ALTER TABLE "hotel_registrations" ADD COLUMN IF NOT EXISTS "spa_services" JSONB;',
      `UPDATE "hotels"
       SET "has_spa" = true,
           "spa_services" = '["Swedish & Deep Tissue Massage", "Turkish Hammam & Steam", "Aromatherapy Oils", "Himalayan Hot Stone Journey", "Yoga & Meditation Sanctuary", "Organic Facial Care"]'::jsonb
       WHERE "name" ILIKE '%Serena%' OR "name" ILIKE '%Spa%';`
    ];

    for (const sql of statements) {
      await prisma.$executeRawUnsafe(sql);
    }

    console.log('Migration successfully completed!');
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

run();
