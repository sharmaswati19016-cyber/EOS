import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from './supabase'
import './admin.css'

type Row = {
  occurred_at: string
  room: string
  profile: string
  result: 'pass' | 'fail'
  logins_cleared: number
  is_sample: boolean
}
type Screen = 'loading' | 'login' | 'dash'

const dayKey = (d: Date) => d.toLocaleDateString('en-CA') // YYYY-MM-DD, local time

async function isAdmin(): Promise<boolean> {
  // RLS only lets a signed-in user see their own row in `admins`.
  const { data, error } = await supabase.from('admins').select('user_id').maybeSingle()
  return !error && !!data
}

function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
      <rect x="2" y="3" width="18" height="4" fill="#14110F" />
      <rect x="2" y="9" width="18" height="4" fill="#14110F" />
      <rect x="2" y="15" width="9" height="4" fill="#FF4F2B" />
    </svg>
  )
}

/* ---------- Screen 1: Login ---------- */
function Login({ onLogin, error }: { onLogin: (e: string, p: string) => Promise<void>; error: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <main className="wrap narrow">
      <div className="brand">
        <Logo />
        <div>
          <div className="logo">EOS</div>
          <div className="m" style={{ marginTop: 4 }}>Admin</div>
        </div>
      </div>
      <h1>Sign in</h1>
      <p className="note">Admins only. You see counts per room, never who anyone is.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          await onLogin(email, password)
          setBusy(false)
        }}
      >
        <label className="m" htmlFor="email">Email</label>
        <input id="email" className="inp" type="email" required autoComplete="username"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="m" htmlFor="pw">Password</label>
        <input id="pw" className="inp" type="password" required autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <div className="warn" role="alert" style={{ marginTop: 12 }}>{error}</div>}
        <div style={{ marginTop: 16 }}>
          <button className="btn main" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
      </form>
    </main>
  )
}

/* ---------- Screen 2: Dashboard ---------- */
function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const [rows, setRows] = useState<Row[]>([])
  const [error, setError] = useState('')
  const [includeSample, setIncludeSample] = useState(true)
  const [updated, setUpdated] = useState('')

  const load = useCallback(async () => {
    const since = new Date()
    since.setDate(since.getDate() - 6)
    since.setHours(0, 0, 0, 0)
    const { data, error } = await supabase
      .from('cleanup_logs')
      .select('occurred_at,room,profile,result,logins_cleared,is_sample')
      .gte('occurred_at', since.toISOString())
      .order('occurred_at', { ascending: false })
      .limit(1000)
    if (error) {
      setError('Could not load data. Check your connection and sign in again.')
      return
    }
    setError('')
    setRows((data ?? []) as Row[])
    setUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }))
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 30000) // live-ish for the demo
    return () => clearInterval(t)
  }, [load])

  const hasSample = rows.some((r) => r.is_sample)
  const visible = useMemo(() => (includeSample ? rows : rows.filter((r) => !r.is_sample)), [rows, includeSample])

  const { chart, today, byRoom } = useMemo(() => {
    const days: Date[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      days.push(d)
    }
    const chart = days.map((d) => {
      const key = dayKey(d)
      const inDay = visible.filter((r) => dayKey(new Date(r.occurred_at)) === key)
      return {
        day: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }),
        Passed: inDay.filter((r) => r.result === 'pass').length,
        Failed: inDay.filter((r) => r.result === 'fail').length,
      }
    })

    const todayKey = dayKey(new Date())
    const todayRows = visible.filter((r) => dayKey(new Date(r.occurred_at)) === todayKey)
    const today = {
      passed: todayRows.filter((r) => r.result === 'pass').length,
      failed: todayRows.filter((r) => r.result === 'fail').length,
      rooms: new Set(todayRows.map((r) => r.room)).size,
    }

    const map = new Map<string, { room: string; profile: string; today: number; week: number; failed: number; last: string }>()
    for (const r of visible) {
      const e = map.get(r.room) ?? { room: r.room, profile: r.profile, today: 0, week: 0, failed: 0, last: '' }
      e.week += 1
      if (dayKey(new Date(r.occurred_at)) === todayKey) e.today += 1
      if (r.result === 'fail') e.failed += 1
      if (r.occurred_at > e.last) {
        e.last = r.occurred_at
        e.profile = r.profile
      }
      map.set(r.room, e)
    }
    const byRoom = [...map.values()].sort((a, b) => b.week - a.week)
    return { chart, today, byRoom }
  }, [visible])

  return (
    <main className="wrap">
      <div className="top">
        <div className="brand">
          <Logo />
          <div>
            <div className="logo">EOS</div>
            <div className="m" style={{ marginTop: 4 }}>Admin · cleanups per room</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn" onClick={load}>Refresh</button>
          <button className="btn" onClick={onSignOut}>Sign out</button>
        </div>
      </div>

      {error && <div className="warn" role="alert">{error}</div>}

      {hasSample && (
        <div className="warn">
          <b style={{ fontWeight: 500 }}>Sample data.</b> Some rows are demo data, not real cleanups.{' '}
          <label className="chk">
            <input type="checkbox" checked={includeSample} onChange={(e) => setIncludeSample(e.target.checked)} />
            Include sample data
          </label>
        </div>
      )}

      <div className="stats">
        <div className="card stat"><div className="m">Cleanups today</div><div className="n">{today.passed}</div></div>
        <div className="card stat"><div className="m">Failed today</div><div className={'n' + (today.failed > 0 ? ' bad' : '')}>{today.failed}</div></div>
        <div className="card stat"><div className="m">Active rooms today</div><div className="n">{today.rooms}</div></div>
      </div>

      <section className="card" aria-label="Cleanups in the last 7 days">
        <h2>Last 7 days</h2>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer>
            <BarChart data={chart} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#14110F" strokeOpacity={0.25} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }} />
              <Tooltip />
              <Bar dataKey="Passed" stackId="a" fill="#FFB48A" stroke="#14110F" isAnimationActive={false} />
              <Bar dataKey="Failed" stackId="a" fill="#FF4F2B" stroke="#14110F" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card" aria-label="Rooms">
        <h2>Rooms</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Room</th><th>Profile</th><th>Today</th><th>7 days</th><th>Failed</th><th>Last cleanup</th></tr>
            </thead>
            <tbody>
              {byRoom.map((r) => (
                <tr key={r.room}>
                  <td>{r.room}</td>
                  <td><span className="chip">{r.profile.toUpperCase()}</span></td>
                  <td>{r.today}</td>
                  <td>{r.week}</td>
                  <td className={r.failed > 0 ? 'bad' : ''}>{r.failed}</td>
                  <td>{new Date(r.last).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}</td>
                </tr>
              ))}
              {byRoom.length === 0 && (
                <tr><td colSpan={6} className="note">No cleanups in the last 7 days.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="note">
        Eos only records: room name, profile, pass/fail, number of logins cleared, and time. No names, sites or
        identities. {updated && `Updated ${updated}.`}
      </p>
    </main>
  )
}

/* ---------- App shell ---------- */
export default function App() {
  const [screen, setScreen] = useState<Screen>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.auth.getSession()
      if (data.session && (await isAdmin())) setScreen('dash')
      else setScreen('login')
    })()
  }, [])

  async function onLogin(email: string, password: string) {
    setError('')
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) {
      setError('Sign-in failed. Check your email and password.')
      return
    }
    if (!(await isAdmin())) {
      await supabase.auth.signOut()
      setError("This account isn't an admin.")
      return
    }
    setScreen('dash')
  }

  async function onSignOut() {
    await supabase.auth.signOut()
    setScreen('login')
  }

  if (screen === 'loading') return <main className="wrap"><p className="m">Loading…</p></main>
  if (screen === 'login') return <Login onLogin={onLogin} error={error} />
  return <Dashboard onSignOut={onSignOut} />
}