import { useState } from 'react'

export default function App() {
  const [message, setMessage] = useState('')

  return (
    <main className="p-4 font-sans text-slate-900">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Eos</h1>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
          Profile: Lab
        </span>
      </header>

      <p className="mt-1 text-sm text-slate-600">
        Leave the seat as you found it.
      </p>

      <button
        className="mt-4 w-full rounded-lg bg-slate-900 py-3 font-semibold text-white hover:bg-slate-700"
        onClick={() => setMessage('Scanning arrives on Day 2.')}
      >
        End Session
      </button>

      {message && <p className="mt-3 text-sm text-slate-500">{message}</p>}
    </main>
  )
}