import React, { useState, useEffect, useCallback } from 'react'
import { BarChart3, TrendingUp, DollarSign, Wrench, Package, ShoppingCart, Receipt, FileText } from 'lucide-react'
import { db, type Transaction, type InventoryItem } from '../../../db/database'
import { motion } from 'framer-motion'
import { StickyNote } from '../../ui/StickyNote'
import { TransactionHistory } from './TransactionHistory'
import { DayReport } from './DayReport'

interface DailyStat { date: string; revenue: number }

type AnalyticsTab = 'overview' | 'transactions'

export function Analytics() {
  const [tab, setTab] = useState<AnalyticsTab>('overview')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [openTickets, setOpenTickets] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reportOpen, setReportOpen] = useState(false)

  const load = useCallback(async () => {
    const [txns, inv, tickets] = await Promise.all([
      db.transactions.orderBy('createdAt').reverse().toArray(),
      db.inventory.toArray(),
      db.tickets.where('status').anyOf(['Intake', 'In Repair', 'Ready']).count(),
    ])
    setTransactions(txns)
    setInventory(inv)
    setOpenTickets(tickets)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // KPI Calculations — only non-voided transactions count
  const activeTxns = transactions.filter(t => !t.voided)
  const todayStr = new Date().toISOString().split('T')[0]
  const todayTxns = activeTxns.filter((t) => {
    const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
    return d.toISOString().split('T')[0] === todayStr
  })
  const todayRevenue = todayTxns.reduce((s, t) => s + t.total, 0)
  const totalRevenue = activeTxns.reduce((s, t) => s + t.total, 0)
  const avgTicket = activeTxns.length > 0 ? totalRevenue / activeTxns.length : 0
  const inventoryValue = inventory.reduce((s, i) => s + i.costPrice * i.qty, 0)
  const inventoryRetail = inventory.reduce((s, i) => s + i.sellPrice * i.qty, 0)
  const lowStockItems = inventory.filter((i) => i.qty <= i.lowStockThreshold).length

  // Daily revenue for last 7 days
  const last7: DailyStat[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const dateStr = d.toISOString().split('T')[0]
    const rev = activeTxns
      .filter((t) => {
        const td = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
        return td.toISOString().split('T')[0] === dateStr
      })
      .reduce((s, t) => s + t.total, 0)
    return { date: d.toLocaleDateString('en-US', { weekday: 'short' }), revenue: rev }
  })

  const maxRev = Math.max(...last7.map((d) => d.revenue), 1)

  // Top selling items
  const itemSales: Record<string, { name: string; qty: number; revenue: number }> = {}
  activeTxns.forEach((t) => {
    t.items.forEach((item) => {
      if (!itemSales[item.name]) itemSales[item.name] = { name: item.name, qty: 0, revenue: 0 }
      itemSales[item.name].qty += item.qty
      itemSales[item.name].revenue += item.subtotal
    })
  })
  const topItems = Object.values(itemSales).sort((a, b) => b.revenue - a.revenue).slice(0, 5)

  // Payment method breakdown
  const payBreakdown = { Cash: 0, Card: 0, Split: 0 }
  activeTxns.forEach((t) => { payBreakdown[t.paymentMethod] = (payBreakdown[t.paymentMethod] || 0) + t.total })
  const payTotal = Object.values(payBreakdown).reduce((a, b) => a + b, 0)

  const kpis = [
    { label: "Today's Revenue", value: `$${todayRevenue.toFixed(2)}`, icon: <TrendingUp size={20} />, color: '#10B981', sub: `${todayTxns.length} transactions` },
    { label: 'Total Revenue', value: `$${totalRevenue.toFixed(2)}`, icon: <DollarSign size={20} />, color: '#3B82F6', sub: `${activeTxns.length} all-time` },
    { label: 'Open Tickets', value: openTickets.toString(), icon: <Wrench size={20} />, color: '#F59E0B', sub: 'Active repairs' },
    { label: 'Avg Sale Value', value: `$${avgTicket.toFixed(2)}`, icon: <ShoppingCart size={20} />, color: '#8B5CF6', sub: 'Per transaction' },
    { label: 'Inventory Value', value: `$${inventoryValue.toFixed(0)}`, icon: <Package size={20} />, color: '#111827', sub: `Retail: $${inventoryRetail.toFixed(0)}` },
    { label: 'Low Stock Items', value: lowStockItems.toString(), icon: <Package size={20} />, color: lowStockItems > 0 ? '#EF4444' : '#10B981', sub: 'Need reorder' },
  ]

  if (loading) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--c-text-secondary)' }}>
          <div className="animate-spin" style={{ width: 24, height: 24, border: '2px solid var(--c-border)', borderTopColor: 'var(--c-text)', borderRadius: '50%', margin: '0 auto 12px' }} />
          <p style={{ fontSize: 13 }}>Loading analytics…</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 24 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: 20, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em', display: 'flex', alignItems: 'center', gap: 10 }}>
              <BarChart3 size={20} /> Analytics
            </h1>
            <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 4 }}>
              Business overview — {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <button
            onClick={() => setReportOpen(true)}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <FileText size={13} /> End-of-Day Report
          </button>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--c-border)', paddingBottom: 0 }}>
          {([
            { id: 'overview', label: 'Overview', icon: <BarChart3 size={13} /> },
            { id: 'transactions', label: 'Transactions', icon: <Receipt size={13} /> },
          ] as { id: AnalyticsTab; label: string; icon: React.ReactNode }[]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderBottom: tab === t.id ? '2px solid #111827' : '2px solid transparent',
                background: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--font)',
                fontSize: 13,
                fontWeight: tab === t.id ? 700 : 500,
                color: tab === t.id ? 'var(--c-text)' : 'var(--c-text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.12s',
                marginBottom: -1,
              }}
            >
              {t.icon} {t.label}
              {t.id === 'transactions' && transactions.length > 0 && (
                <span style={{ fontSize: 10, fontWeight: 700, background: '#E5E7EB', color: '#6B7280', borderRadius: 99, padding: '1px 6px' }}>
                  {transactions.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === 'overview' && (
          <>
            {/* KPI Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
              {kpis.map((k, i) => (
                <motion.div
                  key={k.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="stat-card"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', marginBottom: 6 }}>
                        {k.label}
                      </div>
                      <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.04em', color: k.color, lineHeight: 1 }}>
                        {k.value}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--c-text-tertiary)', marginTop: 6 }}>{k.sub}</div>
                    </div>
                    <div style={{ color: k.color, opacity: 0.7 }}>{k.icon}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
              {/* Revenue Sparkline */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <div>
                    <h2 style={{ fontSize: 14, fontWeight: 700 }}>Revenue — Last 7 Days</h2>
                    <p style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginTop: 2 }}>
                      Total: ${last7.reduce((s, d) => s + d.revenue, 0).toFixed(2)}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120 }}>
                  {last7.map((d, i) => {
                    const h = maxRev > 0 ? Math.max(4, (d.revenue / maxRev) * 100) : 4
                    return (
                      <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                        <div style={{ fontSize: 9, color: 'var(--c-text-tertiary)', fontWeight: 600 }}>
                          {d.revenue > 0 ? `$${Math.round(d.revenue)}` : ''}
                        </div>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          transition={{ delay: i * 0.06, type: 'spring', stiffness: 200 }}
                          style={{
                            width: '100%',
                            background: d.date === new Date().toLocaleDateString('en-US', { weekday: 'short' })
                              ? '#111827'
                              : '#E5E7EB',
                            borderRadius: '4px 4px 0 0',
                            cursor: 'pointer',
                            transition: 'background 0.15s',
                          }}
                          title={`${d.date}: $${d.revenue.toFixed(2)}`}
                        />
                        <div style={{ fontSize: 10, color: 'var(--c-text-secondary)', fontWeight: 600 }}>{d.date}</div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="card" style={{ padding: 20 }}>
                <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Payment Methods</h2>
                {Object.entries(payBreakdown).map(([method, amount]) => {
                  const pct = payTotal > 0 ? (amount / payTotal) * 100 : 0
                  const colors: Record<string, string> = { Cash: '#10B981', Card: '#3B82F6', Split: '#8B5CF6' }
                  return (
                    <div key={method} style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                        <span style={{ fontWeight: 600 }}>{method}</span>
                        <span style={{ color: 'var(--c-text-secondary)' }}>
                          ${amount.toFixed(2)} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div style={{ height: 6, background: 'var(--c-border)', borderRadius: 99, overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.3, type: 'spring', stiffness: 120 }}
                          style={{ height: '100%', background: colors[method], borderRadius: 99 }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {/* Top Selling Items */}
              <div className="card" style={{ padding: 20 }}>
                <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Top Selling Items</h2>
                {topItems.length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--c-text-tertiary)' }}>No sales data yet</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {topItems.map((item, i) => (
                      <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 24, height: 24, borderRadius: 6,
                          background: i === 0 ? '#111827' : 'var(--c-surface-2)',
                          color: i === 0 ? '#fff' : 'var(--c-text-secondary)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 11, fontWeight: 800, flexShrink: 0,
                        }}>
                          {i + 1}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>
                            {item.qty} sold
                          </div>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                          ${item.revenue.toFixed(0)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Transactions */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h2 style={{ fontSize: 14, fontWeight: 700 }}>Recent Transactions</h2>
                  <button
                    onClick={() => setTab('transactions')}
                    style={{ fontSize: 11, color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font)', fontWeight: 600 }}
                  >
                    View all →
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activeTxns.slice(0, 6).map((t, i) => {
                    const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
                    const methodColors: Record<string, string> = { Cash: '#10B981', Card: '#3B82F6', Split: '#8B5CF6' }
                    return (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '8px 10px',
                          background: 'var(--c-surface)',
                          borderRadius: 7,
                        }}
                      >
                        <div style={{
                          width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                          background: methodColors[t.paymentMethod] || '#6B7280',
                        }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 600 }}>{t.receiptNumber}</div>
                          <div style={{ fontSize: 10, color: 'var(--c-text-secondary)' }}>
                            {d.toLocaleDateString()} · {t.paymentMethod}
                          </div>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                          ${t.total.toFixed(2)}
                        </div>
                      </motion.div>
                    )
                  })}
                  {activeTxns.length === 0 && (
                    <p style={{ fontSize: 12, color: 'var(--c-text-tertiary)' }}>No transactions yet</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'transactions' && <TransactionHistory />}
      </div>

      <StickyNote title="Analytics Overview" color="#E9D5FF">
        <div><strong>1. Live Metrics:</strong> View real-time revenue, ticket counts, and average order values.</div>
        <div><strong>2. Transactions:</strong> Switch to the Transactions tab to browse receipts, view details, or void a sale.</div>
        <div><strong>3. Data-Driven:</strong> All insights are generated locally from your Dexie.js database.</div>
      </StickyNote>

      {reportOpen && <DayReport onClose={() => setReportOpen(false)} />}
    </div>
  )
}
