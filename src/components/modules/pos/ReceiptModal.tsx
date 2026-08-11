import React from 'react'
import { Modal } from '../../ui/Modal'
import { Printer, Check } from 'lucide-react'
import type { Transaction } from '../../../db/database'

interface ReceiptModalProps {
  open: boolean
  onClose: () => void
  transaction: Transaction
}

export function ReceiptModal({ open, onClose, transaction: t }: ReceiptModalProps) {
  const handlePrint = () => window.print()
  const now = new Date(t.createdAt)

  return (
    <Modal open={open} onClose={onClose} title="Receipt" subtitle={t.receiptNumber} width={420}>
      <div
        className="receipt-printable"
        style={{ fontFamily: 'monospace', fontSize: 12, lineHeight: 1.6 }}
      >
        {/* Store Header */}
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: '0.05em', fontFamily: 'var(--font)' }}>
            8STAR CELLULAR
          </div>
          <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>Houston, TX 77002</div>
          <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>(713) 555-8STAR</div>
          <div
            style={{
              borderTop: '1px dashed var(--c-border)',
              borderBottom: '1px dashed var(--c-border)',
              margin: '10px 0',
              padding: '6px 0',
              fontSize: 11,
              color: 'var(--c-text-secondary)',
            }}
          >
            {now.toLocaleDateString()} {now.toLocaleTimeString()} · {t.receiptNumber}
          </div>
        </div>

        {/* Items */}
        <div style={{ marginBottom: 12 }}>
          {t.items.map((item, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
              <span style={{ flex: 1, fontSize: 11 }}>
                {item.qty > 1 && <span style={{ color: 'var(--c-text-secondary)' }}>{item.qty}× </span>}
                {item.name}
              </span>
              <span style={{ flexShrink: 0, fontWeight: 600 }}>${item.subtotal.toFixed(2)}</span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div
          style={{
            borderTop: '1px dashed var(--c-border)',
            paddingTop: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {[
            { label: 'Subtotal', val: `$${t.subtotal.toFixed(2)}` },
            ...(t.discount > 0 ? [{ label: 'Discount', val: `-$${t.discount.toFixed(2)}` }] : []),
            { label: 'Tax (8.25%)', val: `$${t.tax.toFixed(2)}` },
          ].map(({ label, val }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--c-text-secondary)' }}>
              <span>{label}</span><span>{val}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, borderTop: '1px solid var(--c-border)', paddingTop: 6, marginTop: 2, fontFamily: 'var(--font)' }}>
            <span>TOTAL</span><span>${t.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment */}
        <div style={{ marginTop: 10, padding: '8px', background: 'var(--c-surface)', borderRadius: 6, fontSize: 11 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--c-text-secondary)' }}>Payment</span>
            <span style={{ fontWeight: 600 }}>{t.paymentMethod}</span>
          </div>
          {t.cashTendered != null && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--c-text-secondary)' }}>Cash</span>
              <span>${t.cashTendered.toFixed(2)}</span>
            </div>
          )}
          {t.cardAmount != null && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--c-text-secondary)' }}>Card</span>
              <span>${t.cardAmount.toFixed(2)}</span>
            </div>
          )}
          {t.change != null && t.change > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--c-success)' }}>
              <span>Change</span>
              <span>${t.change.toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 11, color: 'var(--c-text-secondary)' }}>
          <div style={{ fontSize: 20, marginBottom: 4 }}>✓</div>
          <div>Thank you for your business!</div>
          <div>Returns within 30 days with receipt.</div>
          <div style={{ marginTop: 6, fontWeight: 600, color: 'var(--c-text)' }}>www.8starcellular.com</div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--c-border)' }}>
        <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
          <Check size={14} /> Done
        </button>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={handlePrint}>
          <Printer size={14} /> Print Receipt
        </button>
      </div>
    </Modal>
  )
}
