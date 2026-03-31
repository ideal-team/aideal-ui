export type UploadRecord = Readonly<{
  state: 'queued' | 'sending' | 'done' | 'error'
  url?: string
}>
type Job = { file: File; snapshot: UploadRecord; controller?: AbortController }

export function createUploadQueue(
  limit: number, send: (file: File, signal: AbortSignal) => Promise<string>,
) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw RangeError('并发数无效')
  const jobs = new Map<string, Job>()
  const listeners = new Set<() => void>()
  let running = 0
  const notify = () => { for (const fn of [...listeners]) fn() }
  async function start(id: string, job: Job) {
    running++
    const controller = job.controller = new AbortController()
    job.snapshot = { state: 'sending' }
    try {
      const url = await send(job.file, controller.signal)
      if (jobs.get(id) === job) job.snapshot = { state: 'done', url }
    } catch {
      if (jobs.get(id) === job) job.snapshot = { state: 'error' }
    } finally {
      running--
      pump()
    }
  }
  function pump() {
    for (const [id, job] of jobs) {
      if (running >= limit) break
      if (job.snapshot.state === 'queued') void start(id, job)
    }
    notify()
  }
  return {
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } },
    read(id: string) { return jobs.get(id)?.snapshot },
    add(id: string, file: File) {
      if (jobs.has(id)) throw Error('文件编号重复')
      jobs.set(id, { file, snapshot: { state: 'queued' } })
      pump()
    },
    retry(id: string) {
      const job = jobs.get(id)
      if (job?.snapshot.state !== 'error') return
      job.snapshot = { state: 'queued' }
      pump()
    },
    remove(id: string) {
      const job = jobs.get(id)
      jobs.delete(id)
      job?.controller?.abort()
      notify()
    },
    clear() {
      const previous = [...jobs.values()]
      jobs.clear()
      for (const job of previous) job.controller?.abort()
      notify()
    },
  }
}
