type WelcomeProps = {
  mode: 'first' | 'info'
  onContinue: () => void
}

export default function Welcome({ mode, onContinue }: WelcomeProps) {
  return (
    <main className="p">
      <div className="brand" style={{ marginTop: 12 }}>
        <svg width="48" height="48" viewBox="0 0 22 22" aria-hidden="true">
          <rect x="2" y="3" width="18" height="4" fill="#14110F" />
          <rect x="2" y="9" width="18" height="4" fill="#14110F" />
          <rect x="2" y="15" width="9" height="4" fill="#FF4F2B" />
        </svg>
        <div>
          <div className="logo" style={{ fontSize: 36, lineHeight: 1 }}>EOS</div>
          <div className="m" style={{ marginTop: 4 }}>End of Session</div>
        </div>
      </div>

      <div className="tag" style={{ marginTop: 16 }}>
        Leave the seat as you found it.
      </div>

      <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 8 }}>
        Clears your logins and traces from a shared computer's browser, so the next person starts clean.
      </p>

      <button type="button" className="btn main push" onClick={onContinue}>
        {mode === 'first' ? 'Get started' : 'Back'}
      </button>
    </main>
  )
}