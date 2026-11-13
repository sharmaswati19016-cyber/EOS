import type { Profile } from './storage'
import { siteOf } from './scan'

export const CLEANUP_IMPLEMENTED = true

export type CleanupResult = { loginsCleared: number }

// Home: remove cookies and site storage for the detected sites only.
async function cleanSites(sites: string[]): Promise<void> {
  const wanted = new Set(sites)
  const cookies = await chrome.cookies.getAll({})
  const origins = new Set<string>()

  for (const c of cookies) {
    if (!wanted.has(siteOf(c.domain))) continue
    const host = c.domain.replace(/^\./, '')
    origins.add(`https://${host}`)
    origins.add(`http://${host}`)
    try {
      await chrome.cookies.remove({
        url: `${c.secure ? 'https' : 'http'}://${host}${c.path}`,
        name: c.name,
        storeId: c.storeId,
        ...(c.partitionKey ? { partitionKey: c.partitionKey } : {}),
      })
    } catch {
      // keep going; one stubborn cookie shouldn't stop the cleanup
    }
  }

    if (origins.size > 0) {
    const list = [...origins] as [string, ...string[]]
    await chrome.browsingData.remove(
      { origins: list },
      {
        localStorage: true,
        indexedDB: true,
        cacheStorage: true,
        serviceWorkers: true,
      },
    )
  }
}

// Lab / Public: close other tabs first so pages can't re-create data, then wipe.
async function closeTabs(): Promise<void> {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true })
  const all = await chrome.tabs.query({})
  const ids = all
    .map((t) => t.id)
    .filter((id): id is number => id !== undefined && id !== active?.id)
  if (ids.length > 0) await chrome.tabs.remove(ids)
  if (active?.id !== undefined) {
    await chrome.tabs.update(active.id, { url: 'chrome://newtab' })
  }
}

async function wipeEverything(): Promise<void> {
  await chrome.browsingData.remove(
    { since: 0 },
    {
      cache: true,
      cookies: true,
      formData: true,
      history: true,
      passwords: true,
      downloads: true, // the downloads LIST only, not the files on disk
      localStorage: true,
      indexedDB: true,
      cacheStorage: true,
      serviceWorkers: true,
      fileSystems: true,
      webSQL: true,
    },
  )
}

export async function runCleanup(
  profile: Profile,
  sites: string[],
): Promise<CleanupResult> {
  if (profile === 'home') {
    await cleanSites(sites)
  } else {
    await closeTabs()
    await wipeEverything()
  }
  return { loginsCleared: sites.length }
}