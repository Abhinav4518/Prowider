'use client'
import { useState, useEffect } from 'react'

type Service = { id: number; name: string }

export default function RequestServicePage() {
  const [services, setServices] = useState<Service[]>([])
  const [form, setForm] = useState({ name: '', phone: '', city: '', serviceId: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success?: boolean; error?: string; assignedProviders?: number[] } | null>(null)

  useEffect(() => {
    fetch('/api/services').then(r => r.json()).then(setServices)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, serviceId: Number(form.serviceId) }),
      })
      const data = await res.json()
      if (!res.ok) {
        setResult({ error: data.error || 'Something went wrong' })
      } else {
        setResult({ success: true, assignedProviders: data.assignedProviders })
        setForm({ name: '', phone: '', city: '', serviceId: '', description: '' })
      }
    } catch {
      setResult({ error: 'Network error. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <p className="page-title">Request a Service</p>
      <p className="page-subtitle">Fill in your details below. A lead will be created and assigned to providers automatically.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem', alignItems: 'start' }}>
        <div className="card fade-up">
          <div className="card-header">
            <span style={{ fontWeight: 700 }}>Service Enquiry Form</span>
          </div>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="John Doe" />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" required value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="9999999999" />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" required value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Mumbai" />
              </div>
              <div className="form-group">
                <label className="form-label">Service Type</label>
                <select className="form-select" required value={form.serviceId} onChange={e => setForm(f => ({ ...f, serviceId: e.target.value }))}>
                  <option value="">Select service...</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" required value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe your requirement..." />
            </div>

            {result?.error && (
              <div className="alert alert-error">⚠ {result.error}</div>
            )}
            {result?.success && (
              <div className="alert alert-success">
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>✓ Lead submitted successfully!</div>
                  <div style={{ fontSize: '0.8rem' }}>Assigned to providers: {result.assignedProviders?.map(id => `P${id}`).join(', ')}</div>
                </div>
              </div>
            )}

            <button className="btn btn-primary" type="submit" disabled={loading} style={{ alignSelf: 'flex-start' }}>
              {loading ? <><div className="spinner" /> Processing...</> : 'Submit Enquiry →'}
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="card fade-up fade-up-1">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'Space Mono', marginBottom: '0.75rem' }}>HOW IT WORKS</div>
            {[
              ['01', 'Fill in your contact details and select a service type'],
              ['02', 'Lead is saved to database with duplicate protection'],
              ['03', 'System automatically assigns exactly 3 providers'],
              ['04', 'Provider dashboards update in real time via SSE'],
            ].map(([n, t]) => (
              <div key={n} style={{ display: 'flex', gap: '0.75rem', padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'Space Mono', fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 700, minWidth: '24px' }}>{n}</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{t}</span>
              </div>
            ))}
          </div>
          <div className="card fade-up fade-up-2">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'Space Mono', marginBottom: '0.75rem' }}>DUPLICATE RULE</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              The same phone number can submit leads for <span style={{ color: 'var(--success)' }}>different services</span> but cannot submit the same service twice. Enforced at the database level.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
