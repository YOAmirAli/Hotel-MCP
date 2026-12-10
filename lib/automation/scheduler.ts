import { automationConfig } from './config'
import { runAutomations } from './jobs'

/**
 * Built-in scheduler for `next dev` / `next start` on a normal server or PC.
 * On serverless hosts (Vercel) the process does not stay alive, so call
 * GET /api/cron/automations from a cron service instead (see README).
 */
export function startAutomationScheduler() {
  const g = globalThis as unknown as { __luxestayAutomationTimer?: NodeJS.Timeout }
  if (g.__luxestayAutomationTimer) return // already started (hot reload)

  if (process.env.AUTOMATION_SCHEDULER === 'off' || process.env.VERCEL) {
    console.log('[Automation] built-in scheduler disabled; use /api/cron/automations')
    return
  }

  const tick = async () => {
    try {
      const result = await runAutomations()
      console.log('[Automation] run complete:', JSON.stringify(result))
    } catch (error) {
      console.error('[Automation] run failed:', error)
    }
  }

  const everyMs = automationConfig.intervalMinutes * 60 * 1000
  setTimeout(tick, 30_000) // first run shortly after start-up
  g.__luxestayAutomationTimer = setInterval(tick, everyMs)
  console.log(`[Automation] scheduler started: every ${automationConfig.intervalMinutes} min (${automationConfig.timeZone})`)
}
