/**
 * Demo accounts for the quick-login buttons (seeded by prisma/seed.ts).
 * One list shared by the login page and the booking page, so the two cannot drift apart.
 */
export const DEMO_PASSWORD = 'Password123!'

export const DEMO_ACCOUNTS = {
  guest: 'demo.guest@luxestay.com',
  manager: 'demo.manager@luxestay.com',
  receptionist: 'demo.receptionist@luxestay.com',
  admin: 'admin@luxestay.com',
} as const
