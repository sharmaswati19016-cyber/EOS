const URL = import.meta.env.VITE_SUPABASE_URL as string
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string
const QUEUE_KEY = 'eos_log_queue'
const MAX_QUEUE = 200

// The ONLY data that ever leaves the device. No sites, no URLs, no identity.
export type LogEntry = {
  room: string
  profile: 'home' | 'lab' | 'public'
  result: 'pass' | 'fail'
  logins_cleared: number
  occurred_at: string
}

async function readQueue(): Promise<LogEntry[]> {
  try {
    const r = await chrome.storage.local.get(QUEUE_KEY)
    return (r[QUEUE_KEY] as LogEntry[]) ?? []
  } catch {
    return []
  }
}

async function writeQueue(q: LogEntry[]): Promise<void> {
  try {
    await chrome.storage.local.set({ [QUEUE_KEY]: q.slice(-MAX_QUEUE) })
  } catch {
    // logging is best-effort; never break the cleanup
  }
}

type SendResult = 'sent' | 'retry' | 'drop'

async function send(entry: LogEntry): Promise<SendResult> {
  try {
    const res = await fetch(`${URL}/rest/v1/cleanup_logs`, {
      method: 'POST',
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(entry),
      signal: AbortSignal.timeout(8000),
    })
    if (res.ok) return 'sent'
    // Server busy: try again later. Rejected data (4xx): retrying can't help.
    return res.status >= 500 || res.status === 429 ? 'retry' : 'drop'
  } catch {
    return 'retry' // offline or timed out
  }
}

let flushing = false

export async function flushQueue(): Promise<void> {
  if (flushing || !URL || !KEY) return
  flushing = true
  try {
    const queue = await readQueue()
    const remaining: LogEntry[] = []
    for (let i = 0; i < queue.length; i++) {
      const result = await send(queue[i])
      if (result === 'retry') {
        remaining.push(...queue.slice(i)) // keep this one and everything after
        break
      }
      // 'sent' and 'drop' both leave the queue
    }
    await writeQueue(remaining)
  } finally {
    flushing = false
  }
}

export async function logCleanup(
  e: Omit<LogEntry, 'occurred_at'>,
): Promise<void> {
  const entry: LogEntry = {
    ...e,
    room: e.room.trim().slice(0, 30) || 'Unnamed',
    occurred_at: new Date().toISOString(),
  }
  // Save locally FIRST so nothing is lost if the popup closes or we are offline
  const queue = await readQueue()
  queue.push(entry)
  await writeQueue(queue)
  await flushQueue()
}