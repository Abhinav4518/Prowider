import Link from 'next/link'

export default function HomePage() {
  const features = [
    { label: 'Mandatory Routing', desc: 'Service-specific providers always receive leads per business rules', badge: 'Core' },
    { label: 'Fair Round-Robin', desc: 'Remaining slots distributed fairly across eligible providers, state persisted in DB', badge: 'Allocation' },
    { label: 'Quota Enforcement', desc: 'Providers capped at 10 leads/month, enforced at database level', badge: 'Limits' },
    { label: 'Concurrency Safe', desc: 'Serializable transactions prevent duplicate assignments under load', badge: 'Safety' },
    { label: 'Real-Time Updates', desc: 'Server-Sent Events push new lead notifications to dashboard instantly', badge: 'Live' },
    { label: 'Webhook Idempotency', desc: 'Quota reset webhook is safe to call multiple times without side effects', badge: 'Webhooks' },
  ]

  const rules = [
    { service: 'Service 1', mandatory: 'Provider 1', pool: 'Pool: 2, 3, 4' },
    { service: 'Service 2', mandatory: 'Provider 5', pool: 'Pool: 6, 7, 8' },
    { service: 'Service 3', mandatory: 'Provider 1 + 4', pool: 'Pool: 2, 3, 5, 6, 7, 8' },
  ]

  return (
    <div className="page">
      <div className="hero">
        <p className="hero-label">Prowider Mini Lead Distribution System</p>
        <h1 className="hero-title">
          Smart leads.<br /><em>Fair distribution.</em>
        </h1>
        <p className="hero-desc">
          A production-grade lead management platform with automatic provider assignment,
          real-time dashboards, and concurrency-safe allocation logic.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.75rem' }}>
          <Link href="/request-service" className="btn btn-primary">Submit a Lead →</Link>
          <Link href="/dashboard" className="btn btn-outline">View Dashboard</Link>
        </div>
      </div>

      <div style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'Space Mono, monospace' }}>
          ASSIGNMENT RULES
        </h2>
        <div style={{ display: 'grid', gap: '1px', background: 'var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', background: 'var(--surface)' }}>
            <div style={{ padding: '0.6rem 1rem', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'Space Mono, monospace', borderBottom: '1px solid var(--border)' }}>Service</div>
            <div style={{ padding: '0.6rem 1rem', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'Space Mono, monospace', borderBottom: '1px solid var(--border)' }}>Mandatory</div>
            <div style={{ padding: '0.6rem 1rem', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'Space Mono, monospace', borderBottom: '1px solid var(--border)' }}>Fair Pool</div>
          </div>
          {rules.map((r) => (
            <div key={r.service} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', background: 'var(--surface)' }}>
              <div style={{ padding: '0.75rem 1rem', fontWeight: 700 }}>{r.service}</div>
              <div style={{ padding: '0.75rem 1rem' }}><span className="badge badge-yellow">{r.mandatory}</span></div>
              <div style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{r.pool}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'Space Mono, monospace' }}>
          SYSTEM FEATURES
        </h2>
        <div className="grid-3" style={{ gap: '0.75rem' }}>
          {features.map((f) => (
            <div key={f.label} className="card fade-up">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{f.label}</span>
                <span className="badge badge-blue">{f.badge}</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
