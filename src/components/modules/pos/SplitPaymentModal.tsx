import React, { useState } from 'react'
import { Modal } from '../../ui/Modal'
import { DollarSign, CreditCard, Layers } from 'lucide-react'
import { db } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { ReceiptModal } from './ReceiptModal'
import type { Transaction } from '../../../db/database'

interface SplitPaymentModalProps {
  open: boolean
  onClose: () => void
  total: number
  subtotal: number
  discount: number
  tax: number
  onSaleComplete: () => void
}

type PayMethod = 'Cash' | 'Card' | 'Split'

export function SplitPaymentModal({ open, onClose, total, subtotal, discount, tax, onSaleComplete }: SplitPaymentModalProps) {
  const { cart, clearCart, addToast, triggerInventoryRefresh, addActivity } = useStore()
  const [method, setMethod] = useState<PayMethod>('Card')
  const [cashTendered, setCashTendered] = useState('')
  const [cardAmt, setCardAmt] = useState('')
  const [processing, setProcessing] = useState(false)
  const [receipt, setReceipt] = useState<Transaction | null>(null)

  const cash = parseFloat(cashTendered) || 0
  const card = method === 'Split' ? parseFloat(cardAmt) || 0 : 0
  const change = method === 'Cash' ? Math.max(0, cash - total) : method === 'Split' ? Math.max(0, cash + card - total) : 0

  const canCharge = () => {
    if (cart.length === 0) return false
    if (method === 'Cash') return cash >= total
    if (method === 'Card') return true
    if (method === 'Split') return cash + card >= total
    return false
  }

  const handleCharge = async () => {
    if (!canCharge() || processing) return
    setProcessing(true)

    // Identify any repair charge line items
    const repairItem = cart.find(c => c.isRepairCharge)
    const linkedTicketId = repairItem ? repairItem.inventoryId.replace('repair-', '') : undefined

    try {
      // Decrement inventory — skip repair-charge items (they have no inventory entry)
      for (const item of cart) {
        if (item.isRepairCharge || (item.inventoryId && item.inventoryId.startsWith('repair-'))) continue
        const inv = await db.inventory.get(item.inventoryId)
        if (inv) {
          await db.inventory.update(item.inventoryId, { qty: Math.max(0, inv.qty - item.qty) })
        }
      }

      const receiptNumber = `RCP-${Date.now().toString().slice(-5)}`
      const txn: Omit<Transaction, 'id'> = {
        receiptNumber,
        items: cart.map((c) => ({
          inventoryId: c.inventoryId,
          name: c.name,
          qty: c.qty,
          unitPrice: c.unitPrice,
          subtotal: c.unitPrice * c.qty,
        })),
        subtotal,
        discount,
        tax,
        total,
        paymentMethod: method,
        cashTendered: method !== 'Card' ? cash : undefined,
        cardAmount: method !== 'Cash' ? (method === 'Card' ? total : card) : undefined,
        change: change > 0 ? change : undefined,
        linkedTicketId,
        linkedTicketNumber: repairItem ? repairItem.name.match(/TKT-\w+/)?.[0] : undefined,
        createdAt: new Date(),
      }

      const id = await db.transactions.add(txn)
      const saved = await db.transactions.get(id)
      setReceipt(saved!)
      triggerInventoryRefresh()

      // Auto-complete linked ticket
      if (linkedTicketId) {
        await db.tickets.update(linkedTicketId, { status: 'Completed', updatedAt: new Date() })
        addActivity(`Repair ticket completed via POS — $${total.toFixed(2)}`, 'ticket')
      }

      clearCart()
      addToast(`${receiptNumber} — Sale completed! $${total.toFixed(2)}`, 'success')
      addActivity(`Sale ${receiptNumber}: $${total.toFixed(2)} via ${method}`, 'sale')
      onSaleComplete()
    } catch (err) {
      addToast('Failed to process payment. Please try again.', 'error')
    } finally {
      setProcessing(false)
    }
  }

  const methods: { id: PayMethod; label: string; icon: React.ReactNode }[] = [
    { id: 'Cash', label: 'Cash', icon: <DollarSign size={15} /> },
    { id: 'Card', label: 'Card', icon: <CreditCard size={15} /> },
    { id: 'Split', label: 'Split', icon: <Layers size={15} /> },
  ]

  return (
    <>
      <Modal open={open} onClose={onClose} title="Payment" subtitle={`Total due: $${total.toFixed(2)}`} width={400}>
        {/* Payment Method Selector */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {methods.map((m) => (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              style={{
                flex: 1,
                padding: '10px 0',
                borderRadius: 8,
                border: '1.5px solid',
                borderColor: method === m.id ? 'var(--c-text)' : 'var(--c-border)',
                background: method === m.id ? 'var(--c-text)' : '#fff',
                color: method === m.id ? '#fff' : 'var(--c-text)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5,
                fontFamily: 'var(--font)',
                fontSize: 12,
                fontWeight: 600,
                transition: 'all 0.12s',
              }}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>

        {/* Cash Input */}
        {(method === 'Cash' || method === 'Split') && (
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 5, color: 'var(--c-text-secondary)' }}>
              Cash Tendered
            </label>
            <input
              type="number"
              className="input"
              placeholder="0.00"
              value={cashTendered}
              onChange={(e) => setCashTendered(e.target.value)}
              min={0}
            />
          </div>
        )}

        {/* Card Input (Split only) */}
        {method === 'Split' && (
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 5, color: 'var(--c-text-secondary)' }}>
              Card Amount
            </label>
            <input
              type="number"
              className="input"
              placeholder="0.00"
              value={cardAmt}
              onChange={(e) => setCardAmt(e.target.value)}
              min={0}
            />
          </div>
        )}

        {/* Summary */}
        <div style={{ background: 'var(--c-surface)', borderRadius: 8, padding: '12px 14px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 5 }}>
          {[
            { label: 'Subtotal', val: `$${subtotal.toFixed(2)}` },
            { label: 'Discount', val: `-$${discount.toFixed(2)}`, color: 'var(--c-success)' },
            { label: 'Tax (8.25%)', val: `$${tax.toFixed(2)}` },
            { label: 'Total', val: `$${total.toFixed(2)}`, bold: true },
            ...(change > 0 ? [{ label: 'Change Due', val: `$${change.toFixed(2)}`, color: 'var(--c-blue)', bold: true }] : []),
          ].map(({ label, val, color, bold }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 14 : 12, fontWeight: bold ? 700 : 400, color: color || 'var(--c-text)' }}>
              <span style={{ color: bold ? undefined : 'var(--c-text-secondary)' }}>{label}</span>
              <span>{val}</span>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 2 }}
            onClick={handleCharge}
            disabled={!canCharge() || processing}
          >
            {processing ? 'Processing…' : `Charge $${total.toFixed(2)}`}
          </button>
        </div>
      </Modal>

      {receipt && (
        <ReceiptModal
          open={!!receipt}
          onClose={() => setReceipt(null)}
          transaction={receipt}
        />
      )}
    </>
  )
}
