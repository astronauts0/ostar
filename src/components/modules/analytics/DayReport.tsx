import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { X, Printer, FileText } from 'lucide-react'
import { db } from '../../../db/database'

interface DayReportProps {
  onClose: () => void
}

export function DayReport({ onClose }: DayReportProps) {
  const [data, setData] = useState<{
    todayRevenue: number
    cashRevenue: number
    cardRevenue: number
    splitRevenue: number
    txnCount: number
    openingCash: number
    cashSalesTotal: number
    expectedInDrawer: number
    closingCash: number | null
    discrepancy: number | null
    newTickets: number
    completedTickets: number
    openTickets: number
    topItems: { name: string; qty: number; revenue: number }[]
  } | null>(null)
  const [loading, setLoading] = useState(true)

  const todayStr = new Date().toISOString().split('T')[0]

  const load = useCallback(async () => {
    const [allTxns, tickets, sessions] = await Promise.all([
      db.transactions.orderBy('createdAt').toArray(),
      db.tickets.toArray(),
      db.cashSessions.toArray(),
    ])

    const todayTxns = allTxns.filter((t) => {
      const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
      return d.toISOString().split('T')[0] === todayStr && !t.voided
    })

    const todayRevenue = todayTxns.reduce((s, t) => s + t.total, 0)
    const cashRevenue = todayTxns.filter(t => t.paymentMethod === 'Cash').reduce((s, t) => s + t.total, 0)
    const cardRevenue = todayTxns.filter(t => t.paymentMethod === 'Card').reduce((s, t) => s + t.total, 0)
    const splitRevenue = todayTxns.filter(t => t.paymentMethod === 'Split').reduce((s, t) => s + t.total, 0)

    // Cash drawer
    const todaySession = sessions.find(s => s.date === todayStr)
    const openingCash = todaySession?.openingCash || 0
    const cashTxnTotal = todayTxns
      .filter(t => t.paymentMethod === 'Cash' || t.paymentMethod === 'Split')
      .reduce((s, t) => t.paymentMethod === 'Cash' ? s + t.total : s + (t.cashTendered || 0), 0)
    const expectedInDrawer = openingCash + cashTxnTotal
    const closingCash = todaySession?.closingCash ?? null
    const discrepancy = closingCash !== null ? closingCash - expectedInDrawer : null

    // Tickets
    const newTickets = tickets.filter(t => {
      const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
      return d.toISOString().split('T')[0] === todayStr
    }).length
    const completedTickets = tickets.filter(t => {
      if (t.status !== 'Completed') return false
      const d = typeof t.updatedAt === 'string' ? new Date(t.updatedAt) : t.updatedAt
      return d.toISOString().split('T')[0] === todayStr
    }).length
    const openTickets = tickets.filter(t => t.status !== 'Completed').length

    // Top items
    const itemSales: Record<string, { name: string; qty: number; revenue: number }> = {}
    todayTxns.forEach(t => {
      t.items.forEach(item => {
        if (!itemSales[item.name]) itemSales[item.name] = { name: item.name, qty: 0, revenue: 0 }
        itemSales[item.name].qty += item.qty
        itemSales[item.name].revenue += item.subtotal
      })
    })
    const topItems = Object.values(itemSales).sort((a, b) => b.revenue - a.revenue).slice(0, 3)

    setData({
      todayRevenue, cashRevenue, cardRevenue, splitRevenue,
      txnCount: todayTxns.length,
      openingCash, cashSalesTotal: cashTxnTotal,
      expectedInDrawer, closingCash, discrepancy,
      newTickets, completedTickets, openTickets,
      topItems,
    })
    setLoading(false)
  }, [todayStr])

  useEffect(() => { load() }, [load])

  const discColor = (d: number | null) =>
    d === null ? '#6B7280'
    : Math.abs(d) < 0.5 ? '#10B981'
    : d > 0 ? '#F59E0B'
    : '#EF4444'

  const discLabel = (d: number | null) =>
    d === null ? 'Not Closed'
    : Math.abs(d) < 0.5 ? '✓ Balanced'
    : d > 0 ? `+$${d.toFixed(2)} Over`
    : `-$${Math.abs(d).toFixed(2)} Short`

  const handlePrint = () => window.print()

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="print-report"
        style={{
          background: '#fff',
          borderRadius: 16,
          width: 520,
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 32px 80px rgba(0,0,0,0.25)',
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--c-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={16} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>End-of-Day Report</div>
              <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handlePrint}
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 }}
            >
              <Printer size={12} /> Print / PDF
            </button>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-secondary)' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--c-text-secondary)' }}>
              <div style={{ width: 20, height: 20, border: '2px solid var(--c-border)', borderTopColor: 'var(--c-text)', borderRadius: '50%', margin: '0 auto 10px', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ fontSize: 13 }}>Generating report…</p>
            </div>
          ) : data ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Store Info */}
              <div style={{ textAlign: 'center', paddingBottom: 16, borderBottom: '1px solid var(--c-border)' }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>8Star Cellular</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>Houston, TX 77002</div>
              </div>

              {/* Revenue Section */}
              <section>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', marginBottom: 10 }}>Sales Summary</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[
                    { label: "Today's Revenue", value: `$${data.todayRevenue.toFixed(2)}`, bold: true, color: '#10B981' },
                    { label: 'Transactions', value: `${data.txnCount}`, bold: false },
                    { label: 'Cash Sales', value: `$${data.cashRevenue.toFixed(2)}` },
                    { label: 'Card Sales', value: `$${data.cardRevenue.toFixed(2)}` },
                    { label: 'Split Sales', value: `$${data.splitRevenue.toFixed(2)}` },
                  ].map(({ label, value, bold, color }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 14 : 12, padding: '6px 10px', background: 'var(--c-surface)', borderRadius: 7 }}>
                      <span style={{ color: 'var(--c-text-secondary)', fontWeight: bold ? 700 : 400 }}>{label}</span>
                      <span style={{ fontWeight: 700, color: color || 'var(--c-text)' }}>{value}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Cash Drawer Section */}
              <section>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', marginBottom: 10 }}>Cash Drawer</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { label: 'Opening Cash', value: `$${data.openingCash.toFixed(2)}` },
                    { label: 'Cash Received', value: `$${data.cashSalesTotal.toFixed(2)}` },
                    { label: 'Expected in Drawer', value: `$${data.expectedInDrawer.toFixed(2)}` },
                    { label: 'Actual Closing Cash', value: data.closingCash !== null ? `$${data.closingCash.toFixed(2)}` : '—' },
                    { label: 'Discrepancy', value: discLabel(data.discrepancy), valueColor: discColor(data.discrepancy) },
                  ].map(({ label, value, valueColor }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '5px 0', borderBottom: '1px solid var(--c-border)' }}>
                      <span style={{ color: 'var(--c-text-secondary)' }}>{label}</span>
                      <span style={{ fontWeight: 700, color: valueColor || 'var(--c-text)' }}>{value}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Tickets Section */}
              <section>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', marginBottom: 10 }}>Repair Tickets</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  {[
                    { label: 'Created Today', value: data.newTickets, color: '#3B82F6' },
                    { label: 'Completed Today', value: data.completedTickets, color: '#10B981' },
                    { label: 'Still Open', value: data.openTickets, color: '#F59E0B' },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ textAlign: 'center', padding: '12px 8px', background: `${color}10`, borderRadius: 8, border: `1px solid ${color}30` }}>
                      <div style={{ fontSize: 24, fontWeight: 900, color }}>{value}</div>
                      <div style={{ fontSize: 10, color: 'var(--c-text-secondary)', marginTop: 3, fontWeight: 600 }}>{label}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Top Items Section */}
              {data.topItems.length > 0 && (
                <section>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', marginBottom: 10 }}>Top Items Today</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {data.topItems.map((item, i) => (
                      <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 10px', background: 'var(--c-surface)', borderRadius: 7 }}>
                        <div style={{
                          width: 20, height: 20, borderRadius: 5,
                          background: i === 0 ? '#111827' : 'var(--c-border)',
                          color: i === 0 ? '#fff' : 'var(--c-text-secondary)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, fontWeight: 800,
                        }}>{i + 1}</div>
                        <div style={{ flex: 1, fontSize: 12, fontWeight: 600 }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>{item.qty} sold</div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>${item.revenue.toFixed(0)}</div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--c-text-tertiary)', paddingTop: 8, borderTop: '1px solid var(--c-border)' }}>
                Generated {new Date().toLocaleTimeString()} · 8Star-Lite v1.0 · Local-First
              </div>
            </div>
          ) : null}
        </div>
      </motion.div>
    </motion.div>
  )
}
