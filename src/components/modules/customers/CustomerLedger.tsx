import React, { useState, useEffect } from 'react'
import { db, type RepairTicket, type Transaction } from '../../../db/database'
import { Search, User, Phone, ShoppingBag, Wrench, ChevronRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { StickyNote } from '../../ui/StickyNote'

export function CustomerLedger() {
  const [loading, setLoading] = useState(true)
  const [customers, setCustomers] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function load() {
      const tickets = await db.tickets.toArray()
      
      const customerMap = new Map<string, any>()
      
      for (const t of tickets) {
        if (!t.customerName) continue
        const key = t.customerName.toLowerCase()
        if (!customerMap.has(key)) {
          customerMap.set(key, { name: t.customerName, phone: t.customerPhone, tickets: [], txns: [], totalSpend: 0, lastVisit: t.createdAt })
        }
        const c = customerMap.get(key)
        c.tickets.push(t)
        if (new Date(t.createdAt) > new Date(c.lastVisit)) c.lastVisit = t.createdAt
        if (t.estimatedCost) c.totalSpend += t.estimatedCost
      }

      setCustomers(Array.from(customerMap.values()).sort((a,b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime()))
      setLoading(false)
    }
    load()
  }, [])

  const filtered = customers.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || (c.phone && c.phone.includes(search)))

  return (
    <div style={{ padding: 24, height: '100%', overflowY: 'auto', display: 'flex', gap: 24 }}>
      <div style={{ flex: 1, maxWidth: selectedCustomer ? '60%' : 1100, transition: 'max-width 0.3s' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em', marginBottom: 24 }}>Customer Ledger</h1>
        
        <div style={{ marginBottom: 16, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--c-text-tertiary)' }} />
          <input
            type="text"
            placeholder="Search customers by name or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-surface)', fontSize: 13 }}
          />
        </div>

        {loading ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--c-text-secondary)' }}>Loading...</div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--c-surface)', borderBottom: '1px solid var(--c-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--c-text-secondary)' }}>Name</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--c-text-secondary)' }}>Phone</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--c-text-secondary)' }}>Last Visit</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--c-text-secondary)', textAlign: 'right' }}>Lifetime Value (Est)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr 
                    key={i} 
                    onClick={() => setSelectedCustomer(c)}
                    style={{ borderBottom: '1px solid var(--c-border)', cursor: 'pointer', background: selectedCustomer?.name === c.name ? 'var(--c-surface)' : '#fff' }}
                  >
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{c.name}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--c-text-secondary)' }}>{c.phone}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--c-text-secondary)' }}>{new Date(c.lastVisit).toLocaleDateString()}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, textAlign: 'right' }}>${c.totalSpend.toFixed(2)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--c-text-tertiary)' }}>No customers found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedCustomer && (
          <motion.div
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
            style={{ width: 360, flexShrink: 0 }}
          >
            <div className="card" style={{ padding: 20, position: 'sticky', top: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800 }}>{selectedCustomer.name}</h2>
                  <div style={{ fontSize: 13, color: 'var(--c-text-secondary)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Phone size={12} /> {selectedCustomer.phone}
                  </div>
                </div>
                <button onClick={() => setSelectedCustomer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-tertiary)' }}>✕</button>
              </div>

              <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
                <button 
                  onClick={() => router.push('/app/tickets')}
                  style={{ flex: 1, padding: 8, background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  New Ticket
                </button>
              </div>

              <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--c-text-secondary)', textTransform: 'uppercase', marginBottom: 12, letterSpacing: '0.04em' }}>Repair History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selectedCustomer.tickets.length === 0 && <div style={{ fontSize: 12, color: 'var(--c-text-tertiary)' }}>No tickets</div>}
                {selectedCustomer.tickets.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((t: any) => (
                  <div key={t.id} style={{ padding: 12, background: 'var(--c-surface)', borderRadius: 8, border: '1px solid var(--c-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{t.deviceBrand} {t.deviceModel}</span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: t.status === 'Completed' ? '#10B981' : '#F59E0B' }}>{t.status}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--c-text-secondary)' }}>
                      <span>{t.ticketNumber} · {new Date(t.createdAt).toLocaleDateString()}</span>
                      {t.estimatedCost && <span style={{ fontWeight: 600, color: 'var(--c-text)' }}>${t.estimatedCost}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <StickyNote title="Customer Ledger" color="#BFDBFE">
        <div><strong>1. No Backend Needed:</strong> Customer data is extracted in real-time from past tickets and sales.</div>
        <div><strong>2. Lifetime Value:</strong> Total spend is automatically estimated from previous repairs.</div>
      </StickyNote>
    </div>
  )
}

