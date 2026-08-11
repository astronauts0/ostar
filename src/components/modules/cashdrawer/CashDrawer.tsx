import { useState, useEffect, useCallback } from 'react'
import { DollarSign, TrendingUp, TrendingDown, AlertCircle, Plus, FileText } from 'lucide-react'
import { db, type CashSession } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { motion } from 'framer-motion'
import { StickyNote } from '../../ui/StickyNote'
import { DayReport } from '../analytics/DayReport'
export function CashDrawer() {
  const { addToast, addActivity } = useStore()
  const [sessions, setSessions] = useState<CashSession[]>([])
  const [todaySession, setTodaySession] = useState<CashSession | null>(null)
  const [cashTransactions, setCashTransactions] = useState(0)
  const [openingInput, setOpeningInput] = useState('')
  const [closingInput, setClosingInput] = useState('')
  const [sessionNotes, setSessionNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const today = new Date().toISOString().split('T')[0]

  const load = useCallback(async () => {
    const all = await db.cashSessions.orderBy('date').reverse().toArray()
    setSessions(all)
    const ts = all.find((s) => s.date === today) || null
    setTodaySession(ts)
    if (ts) {
      setOpeningInput(ts.openingCash.toString())
      setClosingInput(ts.closingCash?.toString() || '')
      setSessionNotes(ts.notes || '')
    }

    // Sum today's cash transactions
    const txns = await db.transactions
      .where('paymentMethod')
      .anyOf(['Cash', 'Split'])
      .toArray()
    const todayTxns = txns.filter((t) => {
      const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
      return d.toISOString().split('T')[0] === today
    })
    const cashIn = todayTxns.reduce((sum, t) => {
      if (t.paymentMethod === 'Cash') return sum + t.total
      if (t.paymentMethod === 'Split') return sum + (t.cashTendered || 0)
      return sum
    }, 0)
    setCashTransactions(cashIn)
  }, [today])

  useEffect(() => { load() }, [load])

  const openSession = async () => {
    if (!openingInput) { addToast('Please enter opening cash amount.', 'error'); return }
    setSaving(true)
    try {
      if (todaySession?.id) {
        await db.cashSessions.update(todaySession.id, {
          openingCash: parseFloat(openingInput),
          notes: sessionNotes,
        })
        addToast('Session opening cash updated', 'info')
        addActivity('Cash drawer session updated', 'cashdrawer')
      } else {
        await db.cashSessions.add({
          date: today,
          openingCash: parseFloat(openingInput),
          notes: sessionNotes,
          createdAt: new Date(),
        })
        addToast('Cash drawer session opened', 'success')
        addActivity(`Cash drawer opened — $${openingInput} opening`, 'cashdrawer')
      }
      load()
    } catch {
      addToast('Failed to save session.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const closeSession = async () => {
    if (!closingInput || !todaySession?.id) { addToast('Please enter closing cash amount.', 'error'); return }
    setSaving(true)
    try {
      await db.cashSessions.update(todaySession.id, {
        closingCash: parseFloat(closingInput),
        notes: sessionNotes,
      })
      addToast('Cash drawer closed for the day', 'success')
      addActivity(`Cash drawer closed — $${closingInput} counted`, 'cashdrawer')
      load()
    } catch {
      addToast('Failed to close session.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const opening = todaySession ? todaySession.openingCash : 0
  const expected = opening + cashTransactions
  const closing = parseFloat(closingInput) || 0
  const discrepancy = todaySession?.closingCash != null ? todaySession.closingCash - expected : closing > 0 ? closing - expected : null

  const discrepancyColor =
    discrepancy === null ? 'var(--c-text-secondary)'
    : Math.abs(discrepancy) < 0.5 ? 'var(--c-success)'
    : discrepancy > 0 ? 'var(--c-warning)'
    : 'var(--c-danger)'

  const discrepancyLabel =
    discrepancy === null ? '—'
    : Math.abs(discrepancy) < 0.5 ? 'Balanced ✓'
    : discrepancy > 0 ? `+$${discrepancy.toFixed(2)} Over`
    : `-$${Math.abs(discrepancy).toFixed(2)} Short`

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 24 }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em', display: 'flex', alignItems: 'center', gap: 10 }}>
            <DollarSign size={20} /> Cash Drawer
          </h1>
          <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 4 }}>
            Daily balance management — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <button
            onClick={() => setReportOpen(true)}
            className="btn btn-secondary"
            style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
          >
            <FileText size={13} /> End-of-Day Report
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          {/* Stat Cards */}
          {[
            { label: 'Opening Cash', value: `$${opening.toFixed(2)}`, icon: <DollarSign size={18} />, color: '#3B82F6' },
            { label: 'Cash Sales Today', value: `$${cashTransactions.toFixed(2)}`, icon: <TrendingUp size={18} />, color: '#10B981' },
            { label: 'Expected in Drawer', value: `$${expected.toFixed(2)}`, icon: <DollarSign size={18} />, color: '#8B5CF6' },
            {
              label: 'Discrepancy',
              value: discrepancyLabel,
              icon: discrepancy !== null && Math.abs(discrepancy) > 0.5 ? <AlertCircle size={18} /> : <TrendingDown size={18} />,
              color: discrepancyColor,
            },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="stat-card"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {s.label}
                </span>
                <span style={{ color: s.color }}>{s.icon}</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.04em', color: s.color }}>
                {s.value}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Today's Session Management */}
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>
            {todaySession ? 'Update Today\'s Session' : 'Open Cash Drawer'}
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-secondary)', display: 'block', marginBottom: 5 }}>
                Opening Cash ($)
              </label>
              <input
                className="input"
                type="number"
                min={0}
                step="0.01"
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                placeholder="500.00"
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-secondary)', display: 'block', marginBottom: 5 }}>
                Closing Cash ($) <span style={{ fontWeight: 400 }}>(end of day)</span>
              </label>
              <input
                className="input"
                type="number"
                min={0}
                step="0.01"
                value={closingInput}
                onChange={(e) => setClosingInput(e.target.value)}
                placeholder="—"
                disabled={!todaySession}
              />
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-secondary)', display: 'block', marginBottom: 5 }}>
              Notes
            </label>
            <textarea
              className="input"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Any notes about the session…"
              rows={2}
              style={{ resize: 'none', fontFamily: 'var(--font)' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={openSession} disabled={saving}>
              <Plus size={14} />
              {todaySession ? 'Update Opening' : 'Open Session'}
            </button>
            {todaySession && (
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={closeSession}
                disabled={saving || !closingInput}
              >
                <DollarSign size={14} />
                Close Drawer
              </button>
            )}
          </div>
        </div>

        {/* Session History */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--c-border)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700 }}>Session History</h2>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Opening</th>
                <th>Cash Sales</th>
                <th>Expected</th>
                <th>Actual Close</th>
                <th>Discrepancy</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(0, 10).map((s) => {
                const disc = s.closingCash != null ? s.closingCash - (s.openingCash + cashTransactions) : null
                const discColor =
                  disc === null ? 'var(--c-text-tertiary)'
                  : Math.abs(disc) < 0.5 ? 'var(--c-success)'
                  : disc > 0 ? 'var(--c-warning)'
                  : 'var(--c-danger)'
                return (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>
                      {s.date === today ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--c-success)', display: 'inline-block' }} />
                          Today
                        </span>
                      ) : new Date(s.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </td>
                    <td>${s.openingCash.toFixed(2)}</td>
                    <td style={{ color: 'var(--c-success)', fontWeight: 600 }}>
                      {s.date === today ? `$${cashTransactions.toFixed(2)}` : '—'}
                    </td>
                    <td>
                      {s.date === today ? `$${expected.toFixed(2)}` : '—'}
                    </td>
                    <td>
                      {s.closingCash != null ? `$${s.closingCash.toFixed(2)}` : (
                        <span style={{ color: 'var(--c-text-tertiary)', fontStyle: 'italic' }}>Open</span>
                      )}
                    </td>
                    <td>
                      {disc !== null ? (
                        <span style={{ fontWeight: 700, color: discColor }}>
                          {Math.abs(disc) < 0.5 ? '✓ Balanced' : disc > 0 ? `+$${disc.toFixed(2)}` : `-$${Math.abs(disc).toFixed(2)}`}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--c-text-secondary)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.notes || '—'}
                    </td>
                  </tr>
                )
              })}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--c-text-tertiary)' }}>
                    No sessions recorded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <StickyNote title="Cash Drawer Logic" color="#FBCFE8">
        <div><strong>1. Open Shift:</strong> Start the day by entering your opening cash balance.</div>
        <div><strong>2. Tracking:</strong> All cash POS transactions automatically sum up here.</div>
        <div><strong>3. Close Shift:</strong> End the day by entering the physical cash counted to track any discrepancies.</div>
      </StickyNote>
      {reportOpen && <DayReport onClose={() => setReportOpen(false)} />}
    </div>
  )
}
