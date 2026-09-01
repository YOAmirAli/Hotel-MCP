/**
 * Asynchronous FIFO Queue Manager for Concurrent Logins and Security Verifications.
 * Prevents database connection pool exhaustion, SMTP rate limits, and race conditions
 * when many users (Admin, Managers, Receptionists, Guests) log in simultaneously.
 */

type QueueTask<T> = {
  id: string
  fn: () => Promise<T>
  resolve: (value: { result: T; queueInfo: { position: number; totalInQueue: number } }) => void
  reject: (reason?: any) => void
  timestamp: number
}

class LoginVerificationQueue {
  private queue: QueueTask<any>[] = []
  private activeWorkers = 0
  private maxConcurrent = 3 // Concurrency limit
  private processedCount = 0

  /**
   * Enqueues a verification task and executes it when a slot opens up.
   */
  public async enqueue<T>(taskFn: () => Promise<T>): Promise<{ result: T; queueInfo: { position: number; totalInQueue: number } }> {
    const id = `task_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`
    
    return new Promise<{ result: T; queueInfo: { position: number; totalInQueue: number } }>((resolve, reject) => {
      const task: QueueTask<T> = {
        id,
        fn: taskFn,
        resolve: (res) => resolve(res),
        reject,
        timestamp: Date.now(),
      }

      this.queue.push(task)
      this.processNext()
    })
  }

  private async processNext() {
    if (this.activeWorkers >= this.maxConcurrent || this.queue.length === 0) {
      return
    }

    this.activeWorkers++
    const task = this.queue.shift()!

    try {
      const result = await task.fn()
      this.processedCount++
      task.resolve({ result, queueInfo: this.getQueueInfo(task.id) })
    } catch (error) {
      task.reject(error)
    } finally {
      this.activeWorkers--
      this.processNext()
    }
  }

  public getQueueInfo(taskId?: string) {
    const position = taskId ? this.queue.findIndex((t) => t.id === taskId) + 1 : this.queue.length
    return {
      position: position > 0 ? position : 1,
      totalInQueue: this.queue.length + this.activeWorkers,
      activeWorkers: this.activeWorkers,
      processedCount: this.processedCount,
    }
  }
}

// Global Singleton Queue Instance
const globalForQueue = globalThis as unknown as { loginQueue?: LoginVerificationQueue }
export const loginQueue = globalForQueue.loginQueue || new LoginVerificationQueue()
if (process.env.NODE_ENV !== 'production') globalForQueue.loginQueue = loginQueue
