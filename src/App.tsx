import { useEffect, useState } from 'react'
import './eos.css'
import { scanLogins } from './scan'
import { loadSettings, saveSettings, type Profile } from './storage'
import { runCleanup, CLEANUP_IMPLEMENTED } from './cleanup'

type Screen = 'loading' | 'home' | 'confirm' | 'cleaning' | 'receipt' | 'settings'

const PROFILES: { id: Profile; name: string; blurb: string }[] = [
  { id: 'home', name: 'Home', blurb: 'Gentle. Logins only, keeps your history.' },
  { id: 'lab', name: 'Lab', blurb: 'Full wipe of browser data.' },
  { id: 'public', name: 'Public', blurb: 'Full wipe, plus stronger reminders.' },
]

function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
      <rect x="2" y="3" width="18" height="4" fill="#14110F" />
      <rect x="2" y="9" width="18" height="4" fill="#14110F" />
      <rect x="2" y="15" width="9" height="4" fill="#FF4F2B" />
    </svg>
  )
}

function SmallBrand({ right }: { right: React.ReactNode }) {
  return (
    <div className="brand small">
      <Logo size={20} />
      <span className="logo">EOS</span>
      <span style={{ marginLeft: 'auto' }}>{right}</span>
    </div>
  )
}

function nowHHMM() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('loading')
  const [profile, setProfile] = useState<Profile>('lab')
  const [room, setRoom] = useState('')
  const [draftProfile, setDraftProfile] = useState<Profile>('lab')
  const [draftRoom, setDraftRoom] = useState('')
  const [sites, setSites] = useState<string[] | null>(null)
  const [cleared, setCleared] = useState(0)
  const [time, setTime] = useState('')
  const [error, setError] = useState('')

  const profileLabel = `PROFILE: ${profile.toUpperCase()}`
  const isFull = profile !== 'home'

  async function rescan() {
    try {
      const found = await scanLogins()
      setSites(found.map((f) => f.site))
    } catch {
      setSites([])
    }
  }

  useEffect(() => {
    loadSettings().then((s) => {
      if (s) {
        setProfile(s.profile)
        setRoom(s.room)
        setDraftProfile(s.profile)
        setDraftRoom(s.room)
        setScreen('home')
        rescan()
      } else {
        // First run: Install -> Settings -> Home
        setScreen('settings')
      }
    })
  }, [])

  async function onSaveSettings() {
    setError('')
    try {
      await saveSettings({ profile: draftProfile, room: draftRoom })
      setProfile(draftProfile)
      setRoom(draftRoom.trim().slice(0, 30))
      setScreen('home')
      rescan()
    } catch {
      setError('Could not save settings. Reload the extension and try again.')
    }
  }

  async function onClean() {
    setScreen('cleaning')
    setError('')
    try {
      const result = await runCleanup(profile, sites ?? [])
      setCleared(result.loginsCleared)
      setTime(nowHHMM())
      setScreen('receipt')
    } catch {
      setError('Cleanup failed. Nothing was recorded. Try again.')
      setScreen('confirm')
    }
  }

  function onDone() {
    setSites(null)
    setScreen('home')
    rescan()
  }

  if (screen === 'loading') {
    return <main className="p"><p className="m">Loading…</p></main>
  }

  /* 4. Settings */
  if (screen === 'settings') {
    return (
      <main className="p">
        <SmallBrand right={<span className="m">Settings</span>} />
        <div className="m">Place profile</div>
        {PROFILES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={'opt' + (draftProfile === p.id ? ' sel' : '')}
            aria-pressed={draftProfile === p.id}
            onClick={() => setDraftProfile(p.id)}
          >
            <span className="name">{p.name}{draftProfile === p.id ? ' · selected' : ''}</span>
            <span className="note" style={draftProfile === p.id ? { color: '#14110F' } : undefined}>
              {p.blurb}
            </span>
          </button>
        ))}
        <label className="m" htmlFor="room">Room name</label>
        <input
          id="room"
          className="inp"
          value={draftRoom}
          maxLength={30}
          placeholder="Lab 3"
          onChange={(e) => setDraftRoom(e.target.value)}
        />
        <div className="note">Saved on this device. Only the room name is ever logged.</div>
        {error && <div className="warn" role="alert">{error}</div>}
        <div className="push stack">
          <button type="button" className="btn main" onClick={onSaveSettings}>
            Save settings
          </button>
          {room !== '' || sites !== null ? (
            <button type="button" className="btn" onClick={() => setScreen('home')}>
              Cancel
            </button>
          ) : null}
        </div>
      </main>
    )
  }

  /* 2. Confirm */
  if (screen === 'confirm' || screen === 'cleaning') {
    const busy = screen === 'cleaning'
    const n = sites?.length ?? 0
    return (
      <main className="p">
        <SmallBrand right={<span className="chip">{profileLabel}</span>} />
        <div className="m">Confirm</div>
        <h2 className="title">End this session?</h2>
        <div className="warn">
          <b style={{ fontWeight: 500 }}>Save your work first.</b> This can't be undone.
        </div>
        <div className="m">Will be removed</div>
        <div className="list tight">
          <div><span className="accent">×</span> logins on {n} {n === 1 ? 'site' : 'sites'}</div>
          {isFull && (
            <>
              <div><span className="accent">×</span> cache and history</div>
              <div><span className="accent">×</span> saved form data</div>
              <div><span className="accent">×</span> saved passwords</div>
              <div><span className="accent">×</span> downloads list</div>
            </>
          )}
        </div>
        {profile === 'public' && (
          <div className="warn">
            Public computer: also sign out of any apps you opened, and check your downloads folder.
          </div>
        )}
        {isFull && <div className="note">Your open tabs will close.</div>}
        {error && <div className="warn" role="alert">{error}</div>}
        <div className="push stack">
          <button type="button" className="btn main" disabled={busy} onClick={onClean}>
            {busy ? 'Cleaning…' : isFull ? 'Clean and close tabs' : 'Clean logins'}
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => setScreen('home')}>
            Go back
          </button>
        </div>
      </main>
    )
  }

  /* 3. Receipt */
  if (screen === 'receipt') {
    return (
      <main className="p">
        <div className="brand">
          <Logo />
          <div>
            <div className="logo">EOS</div>
            <div className="m" style={{ marginTop: 4 }}>End of Session</div>
          </div>
        </div>
        <div className="m">Session receipt</div>
        <h2 className="title">Browser session cleaned</h2>
        {!CLEANUP_IMPLEMENTED && (
          <div className="warn" role="status">
            Dev build: cleanup is not connected yet. Nothing was deleted.
          </div>
        )}
        <div className="list receipt">
          <div className="m" style={{ color: '#14110F' }}>Cleared</div>
          <div><span className="accent">+</span> {cleared} {cleared === 1 ? 'login' : 'logins'}</div>
          {isFull && (
            <>
              <div><span className="accent">+</span> cache and history</div>
              <div><span className="accent">+</span> saved form data</div>
            </>
          )}
        </div>
        <div className="list muted">
          <div className="m">Not cleared</div>
          {!isFull && <div>- history and other browser data</div>}
          <div>- files saved to disk</div>
          <div>- other browsers</div>
        </div>
        <div className="m">{room ? `${room} · ` : ''}{time}</div>
        <button type="button" className="btn done push" onClick={onDone}>Done</button>
      </main>
    )
  }

  /* 1. Home with scan results */
  const count = sites ? sites.length : null
  return (
    <main className="p">
      <div className="head">
        <div className="brand">
          <Logo />
          <div>
            <div className="logo">EOS</div>
            <div className="m" style={{ marginTop: 4 }}>End of Session</div>
          </div>
        </div>
        <span className="chip">{profileLabel}</span>
      </div>
      <div className="tag">Leave the seat as you found it.</div>
      <div className="m" style={{ marginTop: 4 }}>
        Likely logged in · {count === null ? '…' : count}
      </div>
      {sites?.map((s) => (
        <div className="row" key={s}>
          <span>{s}</span>
          <span className="chip">LIKELY</span>
        </div>
      ))}
      {sites?.length === 0 && <div className="note">No likely logins found.</div>}
      <div className="note">Save your work first. This can't be undone.</div>
      <div className="push stack">
        <button type="button" className="btn main" onClick={() => setScreen('confirm')}>
          End session
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setDraftProfile(profile)
            setDraftRoom(room)
            setScreen('settings')
          }}
        >
          Settings
        </button>
      </div>
    </main>
  )
}