// Runs once when the Next.js server starts. Used to start the booking automations scheduler.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startAutomationScheduler } = await import('./lib/automation/scheduler')
    startAutomationScheduler()
  }
}
