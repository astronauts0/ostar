import React, { useState, useEffect } from 'react'
import { db, type CashSession, type Transaction, type RepairTicket } from '../../../db/database'
import { Printer, DollarSign, Wallet, FileText, CheckCircle2 } from 'lucide-react'
import { StickyNote } from '../../ui/StickyNote'

export function ShiftSummary() {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<CashSession | null>(null)
  const [txns, setTxns] = useState<Transaction[]>([])
  const [tickets, setTickets] = useState<RepairTicket[]>([])
  
  const [actualCash, setActualCash] = useState<string>('')
  const [closingMsg, setClosingMsg] = useState('')

  useEffect(() => {
    async function load() {
      const todayStr = new Date().toISOString().split('T')[0]
      const currentSession = await db.cashSessions.where('date').equals(todayStr).first()
      
      const allTxns = await db.transactions.toArray()
      const allTickets = await db.tickets.toArray()
      
      const activeTxns = allTxns.filter(t => !t.voided && new Date(t.createdAt).toISOString().split('T')[0] === todayStr)
      const sessionTickets = allTickets.filter(t => t.status === 'Completed' && new Date(t.updatedAt).toISOString().split('T')[0] === todayStr)
      
      setSession(currentSession || null)
      setTxns(activeTxns)
      setTickets(sessionTickets)
      
      if (currentSession?.closingCash != null) {
        setActualCash(currentSession.closingCash.toString())
      }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div style={{ padding: 24 }}>Loading...</div>

  const todayStr = new Date().toISOString().split('T')[0]
  
  // Math
  const openingCash = session?.openingCash || 0
  const cashSales = txns.filter(t => t.paymentMethod === 'Cash' || t.paymentMethod === 'Split').reduce((s, t) => s + (t.cashTendered || 0) - (t.change || 0), 0)
  const cardSales = txns.filter(t => t.paymentMethod === 'Card' || t.paymentMethod === 'Split').reduce((s, t) => s + (t.cardAmount || (t.paymentMethod === 'Card' ? t.total : 0)), 0)
  
  const expectedCash = openingCash + cashSales
  const diff = actualCash ? parseFloat(actualCash) - expectedCash : 0

  const handleCloseShift = async () => {
    if (!session?.id || !actualCash) return
    await db.cashSessions.update(session.id, {
      closingCash: parseFloat(actualCash),
      notes: `Closed with diff: $${diff.toFixed(2)}`
    })
    setClosingMsg('Shift closed successfully.')
    setTimeout(() => setClosingMsg(''), 3000)
  }

  return (
    <div style={{ padding: 24, height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em' }}>End-of-Shift Summary</h1>
            <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 4 }}>Date: {new Date().toLocaleDateString()}</p>
          </div>
          <button 
            onClick={() => window.print()}
            style={{ padding: '8px 16px', borderRadius: 8, background: 'var(--c-surface)', border: '1px solid var(--c-border)', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, cursor: 'pointer' }}
          >
            <Printer size={16} /> Print Report
          </button>
        </div>

        <div className="card" style={{ padding: 30, marginBottom: 24 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 20, color: 'var(--c-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Wallet size={14} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} />
            Cash Reconciliation
          </h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--c-border)' }}>
                <span style={{ fontSize: 13, color: 'var(--c-text-secondary)' }}>Opening Cash</span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>${openingCash.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--c-border)' }}>
                <span style={{ fontSize: 13, color: 'var(--c-text-secondary)' }}>Cash Sales</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#10B981' }}>+ ${cashSales.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', background: 'var(--c-surface)', marginTop: 12, borderRadius: 8, paddingInline: 12 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>Expected Drawer</span>
                <span style={{ fontSize: 14, fontWeight: 800 }}>${expectedCash.toFixed(2)}</span>
              </div>
            </div>

            <div style={{ background: '#F9FAFB', padding: 20, borderRadius: 8, border: '1px solid var(--c-border)' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--c-text-secondary)', marginBottom: 8 }}>Actual Cash Count</label>
              <div style={{ position: 'relative', marginBottom: 12 }}>
                <DollarSign size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--c-text-tertiary)' }} />
                <input 
                  type="number" 
                  step="0.01"
                  value={actualCash}
                  onChange={e => setActualCash(e.target.value)}
                  placeholder="0.00"
                  style={{ width: '100%', padding: '10px 12px 10px 32px', borderRadius: 6, border: '1px solid var(--c-border)', fontSize: 16, fontWeight: 700 }}
                  disabled={!!session?.closingCash}
                />
              </div>
              
              {actualCash && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 600, color: diff === 0 ? '#10B981' : diff > 0 ? '#3B82F6' : '#EF4444' }}>
                  <span>Discrepancy</span>
                  <span>{diff > 0 ? '+' : ''}${diff.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
          
          {!session?.closingCash && (
            <button 
              onClick={handleCloseShift}
              disabled={!actualCash}
              className="btn btn-primary"
              style={{ width: '100%', padding: 14, fontSize: 14 }}
            >
              Close Shift & Save Drawer Count
            </button>
          )}
          {closingMsg && <div style={{ marginTop: 12, fontSize: 13, color: '#10B981', display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={16} /> {closingMsg}</div>}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><FileText size={16} /> Sales Summary</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--c-border)' }}>
              <span style={{ fontSize: 13 }}>Gross Sales</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>${(cashSales + cardSales).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed var(--c-border)' }}>
              <span style={{ fontSize: 13, color: 'var(--c-text-secondary)' }}>Cash</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>${cashSales.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span style={{ fontSize: 13, color: 'var(--c-text-secondary)' }}>Card</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>${cardSales.toFixed(2)}</span>
            </div>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} /> Operations Summary</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--c-border)' }}>
              <span style={{ fontSize: 13 }}>Transactions</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{txns.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span style={{ fontSize: 13 }}>Repairs Completed</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{tickets.length}</span>
            </div>
          </div>
        </div>
      </div>
      <StickyNote title="Shift Summary" color="#FDE68A">
        <div><strong>1. Reconciliation:</strong> Compares expected drawer balance vs actual count.</div>
        <div><strong>2. Reporting:</strong> Print directly from the browser for physical end-of-day records.</div>
      </StickyNote>
    </div>
  )
}
