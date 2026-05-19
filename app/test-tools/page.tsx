'use client'
import { useState } from 'react'

type LogEntry = { time: string; msg: string; type: 'success' | 'error' | 'info' | 'warning' }

export default function TestToolsPage() {
  const [log, setLog] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState<string | null>(null)

  function addLog(msg: string, type: LogEntry['type'] = 'info') {
    const time = new Date().toLocaleTimeString()
    setLog(prev => [{ time, msg, type }, ...prev].slice(0, 50))
  }

  async function resetQuota() {
    setLoading('reset')
    const key = `quota-reset-${new Date().toISOString().slice(0, 10)}`
    try {
      const res = await fetch('/api/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idempotencyKey: key, action: 'reset_quota' }),
      })
      const data = await res.json()
      addLog(`Quota reset: ${data.message} (idempotent=${data.idempotent})`, data.success ? 'success' : 'error')
    } catch {
      addLog('Network error on quota reset', 'error')
    } finally {
      setLoading(null)
    }
  }

  async function callWebhookMultiple() {
    setLoading('multi')
    // Use the SAME idempotency key to test idempotency
    const key = `idempotency-test-${Date.now()}`
    addLog(`Calling webhook 5 times with key: ${key.slice(0, 30)}...`, 'info')
    const results = await Promise.all(
      Array.from({ length: 5 }).map(() =>
        fetch('/api/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idempotencyKey: key, action: 'reset_quota' }),
        }).then(r => r.json())
      )
    )
    const processed = results.filter(r => !r.idempotent).length
    const idempotent = results.filter(r => r.idempotent).length
    addLog(`Results: ${processed} processed, ${idempotent} idempotent (no-ops)`, processed <= 1 ? 'success' : 'error')
    setLoading(null)
  }

  async function generate10Leads() {
    setLoading('leads')
    addLog('Generating 10 leads concurrently...', 'info')
    const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack']
    const results = await Promise.allSettled(
      names.map((name, i) =>
        fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone: `980000000${i}`,
            city: 'TestCity',
            serviceId: (i % 3) + 1,
            description: `Concurrent test lead #${i + 1}`,
          }),
        }).then(r => r.json())
      )
    )
    let success = 0, errors = 0
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.success) success++
      else errors++
    }
    addLog(`Generated: ${success} success, ${errors} errors/duplicates`, success > 0 ? 'success' : 'error')
    setLoading(null)
  }

  async function generateDuplicateLead() {
    setLoading('dup')
    const phone = '9111111111'
    addLog(`Submitting lead for ${phone} + Service 1...`, 'info')
    const r1 = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test User', phone, city: 'Delhi', serviceId: 1, description: 'First lead' }) }).then(r => r.json())
    addLog(`First submit: ${r1.success ? '✓ Created' : '✗ ' + r1.error}`, r1.success ? 'success' : 'error')

    const r2 = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test User', phone, city: 'Delhi', serviceId: 1, description: 'Duplicate attempt' }) }).then(r => r.json())
    addLog(`Duplicate attempt: ${r2.error ? '✓ Blocked — ' + r2.error : '✗ Should have been blocked!'}`, r2.error ? 'success' : 'error')
    setLoading(null)
  }

  const tools = [
    {
      id: 'reset',
      title: 'Reset Provider Quota',
      desc: 'Simulates a successful subscription payment. Resets all providers to 10 leads/month via webhook.',
      action: resetQuota,
      btnClass: 'btn-success',
      label: loading === 'reset' ? 'Resetting...' : 'Trigger Quota Reset',
      badge: 'WEBHOOK',
      badgeClass: 'badge-green',
    },
    {
      id: 'multi',
      title: 'Test Webhook Idempotency',
      desc: 'Calls the webhook 5 times concurrently with the same idempotency key. Only 1 should take effect.',
      action: callWebhookMultiple,
      btnClass: 'btn-info',
      label: loading === 'multi' ? 'Testing...' : 'Fire 5x Concurrent Webhooks',
      badge: 'IDEMPOTENCY',
      badgeClass: 'badge-blue',
    },
    {
      id: 'leads',
      title: 'Generate 10 Concurrent Leads',
      desc: 'Creates 10 leads simultaneously to stress-test the round-robin allocation and concurrency handling.',
      action: generate10Leads,
      btnClass: 'btn-warning',
      label: loading === 'leads' ? 'Generating...' : 'Generate 10 Leads Now',
      badge: 'CONCURRENCY',
      badgeClass: 'badge-orange',
    },
    {
      id: 'dup',
      title: 'Test Duplicate Lead Block',
      desc: 'Submits the same phone + service combination twice. The second must be rejected at the DB level.',
      action: generateDuplicateLead,
      btnClass: 'btn-danger',
      label: loading === 'dup' ? 'Testing...' : 'Test Duplicate Rejection',
      badge: 'DEDUP',
      badgeClass: 'badge-red',
    },
  ]

  return (
    <div className="page">
      <p className="page-title">Test Tools</p>
      <p className="page-subtitle">Testing panel for webhook simulation, idempotency, concurrency, and duplicate detection.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '1.5rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {tools.map(t => (
            <div key={t.id} className="card fade-up">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{t.title}</span>
                <span className={`badge ${t.badgeClass}`}>{t.badge}</span>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>{t.desc}</p>
              <button className={`btn ${t.btnClass}`} onClick={t.action} disabled={loading !== null} style={{ width: '100%' }}>
                {loading === t.id ? <><div className="spinner" style={{ borderTopColor: 'currentColor', borderColor: 'rgba(255,255,255,0.2)' }} /> {t.label}</> : t.label}
              </button>
            </div>
          ))}
        </div>

        <div className="card" style={{ position: 'sticky', top: '76px' }}>
          <div className="card-header">
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Activity Log</span>
            <button className="btn btn-outline" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => setLog([])}>Clear</button>
          </div>
          <div style={{ maxHeight: '420px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {log.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                Run a test to see results here...
              </div>
            ) : (
              log.map((entry, i) => (
                <div key={i} className={`alert alert-${entry.type === 'success' ? 'success' : entry.type === 'error' ? 'error' : entry.type === 'warning' ? 'warning' : 'info'}`} style={{ fontSize: '0.8rem', padding: '0.5rem 0.75rem' }}>
                  <span className="mono" style={{ fontSize: '0.7rem', opacity: 0.6, minWidth: '64px' }}>{entry.time}</span>
                  <span>{entry.msg}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
