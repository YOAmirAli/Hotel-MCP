import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { verifyToken } from '@/lib/auth/jwt'
import { runAutomations } from '@/lib/automation/jobs'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function secretMatches(given: string | null) {
  const expected = process.env.CRON_SECRET
  if (!expected || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Runs every time-based automation once.
 * Auth: `Authorization: Bearer <CRON_SECRET>` (external cron / Vercel Cron) or an admin login.
 */
async function handle(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || null
  const cookieToken = request.cookies.get('token')?.value || null

  const isCron = secretMatches(bearer)
  const user = !isCron ? verifyToken(bearer || cookieToken || '') : null
  if (!isCron && user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await runAutomations()
  return NextResponse.json({ success: true, ...result })
}

export { handle as GET, handle as POST }
