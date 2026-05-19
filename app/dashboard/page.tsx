'use client'
import { useState, useEffect, useRef, useCallback } from 'react'

type Lead = { id: number; name: string; phone: string; city: string; service: { name: string }; createdAt: string }
type Assignment = { id: number; lead: Lead; createdAt: string }
type Provider = { id: number; name: string; monthlyQuota: number; leadsReceived: number; leadAssignments: Assignment[] }

export default function DashboardPage() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<number | null>(null)
  const [liveStatus, setLiveStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting')
  const [newLeadIds, setNewLeadIds] = useState<Set<number>>(new Set())
  const eventSourceRef = useRef<EventSource | null>(null)

  const fetchProviders = useCallback(async () => {
    const res = await fetch('/api/providers')
    const data = await res.json()
    setProviders(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchProviders()

    // Setup SSE
    const es = new EventSource('/api/events')
    eventSourceRef.current = es

    es.onopen = () => setLiveStatus('connected')
    es.onerror = () => setLiveStatus('disconnected')

    es.onmessage = (event) => {
      const payload = JSON.parse(event.data)
      const { leadId, assignedProviders } = payload
      // Mark this lead as new for highlight animation
      setNewLeadIds(prev => new Set([...prev, leadId]))
      setTimeout(() => setNewLeadIds(prev => { const n = new Set(prev); n.delete(leadId); return n }), 3000)
      fetchProviders()
    }

    return () => { es.close(); setLiveStatus('disconnected') }
  }, [fetchProviders])

  const selectedProvider = providers.find(p => p.id === selected)

  if (loading) {
    return <div className="page" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingTop: '4rem' }}>
      <div className="spinner" /> Loading dashboard...
    </div>
  }

  const totalLeads = providers.reduce((s, p) => s + p.leadsReceived, 0)
  const totalQuota = providers.reduce((s, p) => s + p.monthlyQuota, 0)
  const saturation = Math.round((totalLeads / totalQuota) * 100)

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <p className="page-title">Provider Dashboard</p>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Real-time lead assignment overview</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.75rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '5px', fontSize: '0.8rem' }}>
          <span className={liveStatus === 'connected' ? 'live-dot' : ''} style={liveStatus !== 'connected' ? { width: 8, height: 8, borderRadius: '50%', background: 'var(--error)', display: 'inline-block' } : undefined} />
          <span style={{ color: liveStatus === 'connected' ? 'var(--success)' : 'var(--error)', fontFamily: 'Space Mono', fontWeight: 700, fontSize: '0.7rem' }}>
            {liveStatus.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Summary stats */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', borderRadius: '4px', overflow: 'hidden' }}>
          <div className="stat-item">
            <div className="stat-label">Total Providers</div>
            <div className="stat-value">{providers.length}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Total Leads</div>
            <div className="stat-value" style={{ color: 'var(--accent)' }}>{totalLeads}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Total Capacity</div>
            <div className="stat-value">{totalQuota}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Saturation</div>
            <div className="stat-value" style={{ color: saturation > 70 ? 'var(--error)' : saturation > 40 ? 'var(--warning)' : 'var(--success)' }}>{saturation}%</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Provider list */}
        <div className="card">
          <div className="card-header">
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Providers</span>
            <button className="btn btn-outline" style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem' }} onClick={fetchProviders}>Refresh</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {providers.map(p => {
              const pct = Math.round((p.leadsReceived / p.monthlyQuota) * 100)
              const remaining = p.monthlyQuota - p.leadsReceived
              return (
                <div
                  key={p.id}
                  onClick={() => setSelected(selected === p.id ? null : p.id)}
                  style={{
                    padding: '0.9rem 1rem',
                    background: selected === p.id ? 'rgba(232,255,71,0.06)' : 'var(--surface2)',
                    border: `1px solid ${selected === p.id ? 'rgba(232,255,71,0.3)' : 'var(--border)'}`,
                    borderRadius: '6px', cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.name}</span>
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      <span className={`badge ${remaining === 0 ? 'badge-red' : remaining <= 3 ? 'badge-orange' : 'badge-green'}`}>
                        {remaining} left
                      </span>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.leadsReceived}/{p.monthlyQuota}</span>
                    </div>
                  </div>
                  <div className="quota-bar">
                    <div className={`quota-fill${pct > 80 ? ' danger' : pct > 50 ? ' warn' : ''}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Lead details */}
        <div className="card">
          <div className="card-header">
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              {selectedProvider ? `${selectedProvider.name} — Assigned Leads` : 'Select a Provider'}
            </span>
            {selectedProvider && (
              <span className="badge badge-blue">{selectedProvider.leadAssignments.length} leads</span>
            )}
          </div>
          {!selectedProvider ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              ← Click a provider to view their assigned leads
            </div>
          ) : selectedProvider.leadAssignments.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              No leads assigned yet
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Customer</th>
                    <th>Service</th>
                    <th>City</th>
                    <th>Assigned</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProvider.leadAssignments.map(a => (
                    <tr key={a.id} className={newLeadIds.has(a.lead.id) ? 'new-row' : ''}>
                      <td className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>#{a.lead.id}</td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.lead.name}</div>
                        <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{a.lead.phone}</div>
                      </td>
                      <td><span className="badge badge-yellow">{a.lead.service.name}</span></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{a.lead.city}</td>
                      <td className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {new Date(a.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
