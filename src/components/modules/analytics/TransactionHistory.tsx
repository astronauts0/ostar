import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Receipt, Search, XCircle, Eye, RotateCcw, X, ChevronDown } from 'lucide-react'
import { db, type Transaction } from '../../../db/database'
import { useStore } from '../../../store/useStore'

const METHOD_COLORS: Record<string, string> = {
  Cash: '#10B981',
  Card: '#3B82F6',
  Split: '#8B5CF6',
}

interface ReceiptDrawerProps {
  transaction: Transaction
  onClose: () => void
  onVoid: (t: Transaction) => void
  voiding: boolean
}

function ReceiptDrawer({ transaction: t, onClose, onVoid, voiding }: ReceiptDrawerProps) {
  const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 8 }}
          transition={{ type: 'spring', stiffness: 340, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#fff',
            borderRadius: 14,
            width: 380,
            maxHeight: '85vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 24px 60px rgba(0,0,0,0.2)',
          }}
        >
          {/* Header */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--c-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{t.receiptNumber}</div>
              <div style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginTop: 2 }}>
                {d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} · {d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-secondary)' }}>
              <X size={16} />
            </button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
            {t.voided && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <XCircle size={14} color="var(--c-danger)" />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-danger)' }}>
                  VOIDED {t.voidedAt ? `· ${new Date(t.voidedAt).toLocaleDateString()}` : ''}
                </span>
              </div>
            )}

            {t.linkedTicketNumber && (
              <div style={{ background: '#EDE9FE', border: '1px solid #C4B5FD', borderRadius: 8, padding: '8px 14px', marginBottom: 14 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#7C3AED' }}>🔧 Repair Charge: {t.linkedTicketNumber}</span>
              </div>
            )}

            {/* Items */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--c-text-secondary)', marginBottom: 8 }}>Items</div>
              {t.items.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '5px 0', borderBottom: '1px solid var(--c-border)' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.name}</div>
                    <div style={{ color: 'var(--c-text-secondary)' }}>{item.qty} × ${item.unitPrice.toFixed(2)}</div>
                  </div>
                  <div style={{ fontWeight: 600 }}>${item.subtotal.toFixed(2)}</div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {[
                { label: 'Subtotal', value: `$${t.subtotal.toFixed(2)}` },
                { label: 'Discount', value: t.discount > 0 ? `-$${t.discount.toFixed(2)}` : '—', color: t.discount > 0 ? 'var(--c-success)' : undefined },
                { label: 'Tax (8.25%)', value: `$${t.tax.toFixed(2)}` },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: color || 'var(--c-text-secondary)' }}>
                  <span>{label}</span><span>{value}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, borderTop: '1px solid var(--c-border)', paddingTop: 8, marginTop: 4 }}>
                <span>Total</span><span>${t.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment */}
            <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--c-surface)', borderRadius: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--c-text-secondary)', marginBottom: 6 }}>Payment</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ fontWeight: 600, color: METHOD_COLORS[t.paymentMethod] || '#6B7280' }}>{t.paymentMethod}</span>
                {t.cashTendered && <span style={{ color: 'var(--c-text-secondary)' }}>Tendered: ${t.cashTendered.toFixed(2)} · Change: ${(t.change || 0).toFixed(2)}</span>}
              </div>
            </div>
          </div>

          {/* Footer */}
          {!t.voided && (
            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--c-border)' }}>
              <button
                className="btn btn-secondary"
                style={{ width: '100%', color: 'var(--c-danger)', borderColor: 'var(--c-danger)' }}
                onClick={() => onVoid(t)}
                disabled={voiding}
              >
                <XCircle size={13} />
                {voiding ? 'Voiding…' : 'Void Transaction & Restore Inventory'}
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export function TransactionHistory() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Transaction | null>(null)
  const [voiding, setVoiding] = useState(false)
  const [showVoided, setShowVoided] = useState(false)
  const { addToast, addActivity, triggerInventoryRefresh } = useStore()

  const load = useCallback(async () => {
    const all = await db.transactions.orderBy('createdAt').reverse().toArray()
    setTransactions(all)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = transactions.filter((t) => {
    const matchSearch = search === ''
      || t.receiptNumber.toLowerCase().includes(search.toLowerCase())
      || t.items.some((i) => i.name.toLowerCase().includes(search.toLowerCase()))
      || (t.linkedTicketNumber || '').toLowerCase().includes(search.toLowerCase())
    const matchVoided = showVoided ? true : !t.voided
    return matchSearch && matchVoided
  })

  const handleVoid = async (t: Transaction) => {
    if (!t.id) return
    if (!confirm(`Void ${t.receiptNumber}? This will restore inventory quantities.`)) return
    setVoiding(true)
    try {
      // Restore inventory quantities for non-repair-charge items
      for (const item of t.items) {
        if (item.inventoryId && !item.inventoryId.startsWith('repair-')) {
          const inv = await db.inventory.get(item.inventoryId)
          if (inv) {
            await db.inventory.update(item.inventoryId, { qty: inv.qty + item.qty })
          }
        }
      }
      await db.transactions.update(t.id, { voided: true, voidedAt: new Date() })

      // If this was a repair charge, revert ticket to Ready
      if (t.linkedTicketId) {
        await db.tickets.update(t.linkedTicketId, { status: 'Ready', updatedAt: new Date() })
      }

      addToast(`${t.receiptNumber} voided — inventory restored`, 'info')
      addActivity(`Voided ${t.receiptNumber} ($${t.total.toFixed(2)})`, 'void')
      setSelected(null)
      triggerInventoryRefresh()
      load()
    } catch {
      addToast('Failed to void transaction.', 'error')
    } finally {
      setVoiding(false)
    }
  }

  const totalRevenue = filtered.filter(t => !t.voided).reduce((s, t) => s + t.total, 0)
  const voidedCount = transactions.filter(t => t.voided).length

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0' }}>
        <div style={{ textAlign: 'center', color: 'var(--c-text-secondary)' }}>
          <div style={{ width: 22, height: 22, border: '2px solid var(--c-border)', borderTopColor: 'var(--c-text)', borderRadius: '50%', margin: '0 auto 10px', animation: 'spin 0.8s linear infinite' }} />
          <p style={{ fontSize: 13 }}>Loading transactions…</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
          <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--c-text-tertiary)' }} />
          <input
            className="input"
            style={{ paddingLeft: 28 }}
            placeholder="Search receipt #, item name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => setShowVoided(v => !v)}
          style={{
            padding: '6px 12px', borderRadius: 7, border: '1px solid',
            borderColor: showVoided ? 'var(--c-danger)' : 'var(--c-border)',
            background: showVoided ? '#FEF2F2' : '#fff',
            color: showVoided ? 'var(--c-danger)' : 'var(--c-text-secondary)',
            fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)',
            display: 'flex', alignItems: 'center', gap: 5,
          }}
        >
          <RotateCcw size={11} />
          Show Voided {voidedCount > 0 ? `(${voidedCount})` : ''}
        </button>
        <div style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 700, color: 'var(--c-text-secondary)' }}>
          {filtered.filter(t => !t.voided).length} transactions · <span style={{ color: '#10B981' }}>${totalRevenue.toFixed(2)}</span>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Receipt #</th>
              <th>Date & Time</th>
              <th>Items</th>
              <th>Payment</th>
              <th>Total</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t, i) => {
              const d = typeof t.createdAt === 'string' ? new Date(t.createdAt) : t.createdAt
              return (
                <motion.tr
                  key={t.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.015 }}
                  style={{ opacity: t.voided ? 0.55 : 1 }}
                >
                  <td>
                    <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace' }}>{t.receiptNumber}</div>
                    {t.linkedTicketNumber && (
                      <div style={{ fontSize: 10, color: '#7C3AED', fontWeight: 600, marginTop: 1 }}>🔧 {t.linkedTicketNumber}</div>
                    )}
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>
                    <div>{d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                    <div>{d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>
                    {t.items.length === 1
                      ? t.items[0].name
                      : `${t.items[0].name} +${t.items.length - 1} more`
                    }
                  </td>
                  <td>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
                      background: `${METHOD_COLORS[t.paymentMethod]}18`,
                      color: METHOD_COLORS[t.paymentMethod] || '#6B7280',
                    }}>
                      {t.paymentMethod}
                    </span>
                  </td>
                  <td style={{ fontSize: 13, fontWeight: 700 }}>${t.total.toFixed(2)}</td>
                  <td>
                    {t.voided
                      ? <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--c-danger)', background: '#FEF2F2', padding: '2px 7px', borderRadius: 4 }}>VOIDED</span>
                      : <span style={{ fontSize: 10, fontWeight: 700, color: '#10B981', background: '#F0FDF4', padding: '2px 7px', borderRadius: 4 }}>POSTED</span>
                    }
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => setSelected(t)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-secondary)', padding: 6 }}
                      title="View receipt"
                    >
                      <Eye size={14} />
                    </button>
                  </td>
                </motion.tr>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--c-text-tertiary)' }}>
                  <Receipt size={28} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
                  <p style={{ fontSize: 13, fontWeight: 500 }}>No transactions found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Receipt Detail Drawer */}
      {selected && (
        <ReceiptDrawer
          transaction={selected}
          onClose={() => setSelected(null)}
          onVoid={handleVoid}
          voiding={voiding}
        />
      )}
    </div>
  )
}
