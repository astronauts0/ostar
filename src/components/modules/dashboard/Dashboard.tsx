import React, { useState, useEffect } from 'react'
import { db, type Transaction, type RepairTicket } from '../../../db/database'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { StickyNote } from '../../ui/StickyNote'
import { DollarSign, Wrench, Package, ShoppingCart } from 'lucide-react'

export function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ todayRev: 0, openTickets: 0, lowStock: 0, cashInDrawer: 0 })
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([])
  const [recentTickets, setRecentTickets] = useState<RepairTicket[]>([])
  const router = useRouter()

  useEffect(() => {
    async function load() {
      const todayStr = new Date().toISOString().split('T')[0]
      const txns = await db.transactions.toArray()
      const tickets = await db.tickets.toArray()
      const inventory = await db.inventory.toArray()
      const cashSessions = await db.cashSessions.toArray()
      
      const activeTxns = txns.filter(t => !t.voided)
      const todayTxns = activeTxns.filter(t => new Date(t.createdAt).toISOString().split('T')[0] === todayStr)
      const todayRev = todayTxns.reduce((s, t) => s + t.total, 0)
      
      const openT = tickets.filter(t => ['Intake', 'In Repair', 'Ready'].includes(t.status))
      const lowS = inventory.filter(i => i.qty <= i.lowStockThreshold)
      
      const currentSession = cashSessions.find(s => s.date === todayStr)
      let cashInDrawer = 0
      if (currentSession) {
        const cashSales = todayTxns.filter(t => t.paymentMethod === 'Cash' || t.paymentMethod === 'Split')
          .reduce((s, t) => s + (t.cashTendered || 0) - (t.change || 0), 0)
        cashInDrawer = currentSession.openingCash + cashSales
      }
      
      setStats({ todayRev, openTickets: openT.length, lowStock: lowS.length, cashInDrawer })
      setRecentTxns(activeTxns.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5))
      setRecentTickets(tickets.sort((a,b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="animate-spin" style={{ width: 24, height: 24, border: '2px solid var(--c-border)', borderTopColor: 'var(--c-text)', borderRadius: '50%' }} />
    </div>
  )

  return (
    <div style={{ padding: 24, height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em', marginBottom: 24 }}>Dashboard</h1>
        
        {/* KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          <KPICard title="Today's Revenue" value={`$${stats.todayRev.toFixed(2)}`} icon={<DollarSign size={20} />} color="#10B981" />
          <KPICard title="Open Tickets" value={stats.openTickets} icon={<Wrench size={20} />} color="#F59E0B" />
          <KPICard title="Cash in Drawer" value={`$${stats.cashInDrawer.toFixed(2)}`} icon={<DollarSign size={20} />} color="#3B82F6" />
          <KPICard title="Low Stock Items" value={stats.lowStock} icon={<Package size={20} />} color={stats.lowStock > 0 ? "#EF4444" : "#10B981"} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24 }}>
          {/* Quick Actions */}
          <div className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Quick Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button 
                onClick={() => router.push('/app/pos')}
                style={{ padding: 12, borderRadius: 8, background: '#111827', color: '#fff', border: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <ShoppingCart size={16} /> New Sale
              </button>
              <button 
                onClick={() => router.push('/app/tickets')}
                style={{ padding: 12, borderRadius: 8, background: 'var(--c-surface-2)', border: '1px solid var(--c-border)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <Wrench size={16} /> New Repair Ticket
              </button>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 14, fontWeight: 700 }}>Recent Activity</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentTxns.map((t, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  key={`txn-${t.id}`} 
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--c-surface)', borderRadius: 8, border: '1px solid var(--c-border)' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>Sale {t.receiptNumber}</div>
                    <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>{new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#10B981' }}>+${t.total.toFixed(2)}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <StickyNote title="Command Center" color="#BBF7D0">
        <div><strong>1. Live Sync:</strong> Data is synchronized directly from your local IndexedDB.</div>
        <div><strong>2. Quick Actions:</strong> Instantly launch into a sale or new ticket.</div>
      </StickyNote>
    </div>
  )
}

function KPICard({ title, value, icon, color }: any) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', marginBottom: 8 }}>{title}</div>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.04em', color }}>{value}</div>
        </div>
        <div style={{ color, opacity: 0.8 }}>{icon}</div>
      </div>
    </div>
  )
}

