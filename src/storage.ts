export type Profile = 'home' | 'lab' | 'public'
export type Settings = { profile: Profile; room: string }

const KEY = 'eos_settings'

export async function loadSettings(): Promise<Settings | null> {
  try {
    const r = await chrome.storage.local.get(KEY)
    const s = r[KEY] as Settings | undefined
    if (s && ['home', 'lab', 'public'].includes(s.profile)) return s
    return null
  } catch {
    return null
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.local.set({
    [KEY]: { profile: s.profile, room: s.room.trim().slice(0, 30) },
  })
}