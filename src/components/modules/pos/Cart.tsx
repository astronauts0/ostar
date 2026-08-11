import React, { useState, useEffect } from 'react'
import { Minus, Plus, Trash2, CreditCard, ShoppingBag, Wrench } from 'lucide-react'
import { useStore } from '../../../store/useStore'
import { SplitPaymentModal } from './SplitPaymentModal'
import { TAX_RATE } from './POSRegister'
import { db } from '../../../db/database'

interface CartProps {
  onSaleComplete: () => void
}

export function Cart({ onSaleComplete }: CartProps) {
  const { cart, updateCartQty, removeFromCart, cartDiscount, setCartDiscount, addToCart, pendingRepairCharge, setPendingRepairCharge, addActivity, addToast } = useStore()
  const [paymentOpen, setPaymentOpen] = useState(false)

  // Consume pending repair charge injected from TicketForm
  useEffect(() => {
    if (pendingRepairCharge) {
      addToCart({
        inventoryId: `repair-${pendingRepairCharge.ticketId}`, // prefix for repair charge IDs
        name: `🔧 Repair: ${pendingRepairCharge.ticketNumber} (${pendingRepairCharge.customerName})`,
        unitPrice: pendingRepairCharge.amount,
        qty: 1,
        maxQty: 1,
        isRepairCharge: true,
      })
      addToast(`Repair charge loaded: ${pendingRepairCharge.ticketNumber} — $${pendingRepairCharge.amount}`, 'info')
      setPendingRepairCharge(null)
    }
  }, [pendingRepairCharge]) // eslint-disable-line react-hooks/exhaustive-deps

  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0)
  const discountAmt = Math.min(cartDiscount, subtotal)
  const taxable = subtotal - discountAmt
  const tax = taxable * TAX_RATE
  const total = taxable + tax

  const isEmpty = cart.length === 0

  return (
    <>
      <div
        style={{
          width: 320,
          minWidth: 320,
          borderLeft: '1px solid var(--c-border)',
          background: '#fff',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 18px',
            borderBottom: '1px solid var(--c-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={16} />
            <span style={{ fontSize: 14, fontWeight: 700 }}>Cart</span>
          </div>
          {!isEmpty && (
            <span style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>
              {cart.length} item{cart.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
          {isEmpty ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--c-text-tertiary)' }}>
              <ShoppingBag size={28} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
              <p style={{ fontSize: 13 }}>Cart is empty</p>
              <p style={{ fontSize: 11, marginTop: 4 }}>Click an item to add it</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.inventoryId}
                style={{
                  padding: '10px 18px',
                  borderBottom: '1px solid var(--c-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--c-text)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--c-text-secondary)', marginTop: 1 }}>
                    ${item.unitPrice.toFixed(2)} ea
                  </div>
                </div>

                {/* Qty Stepper */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    onClick={() => updateCartQty(item.inventoryId, item.qty - 1)}
                    style={{
                      width: 24, height: 24,
                      border: '1px solid var(--c-border)',
                      borderRadius: 5,
                      background: '#fff',
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <Minus size={10} />
                  </button>
                  <span style={{ fontSize: 13, fontWeight: 600, minWidth: 20, textAlign: 'center' }}>
                    {item.qty}
                  </span>
                  <button
                    onClick={() => updateCartQty(item.inventoryId, Math.min(item.qty + 1, item.maxQty))}
                    disabled={item.qty >= item.maxQty}
                    style={{
                      width: 24, height: 24,
                      border: '1px solid var(--c-border)',
                      borderRadius: 5,
                      background: '#fff',
                      cursor: item.qty >= item.maxQty ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      opacity: item.qty >= item.maxQty ? 0.4 : 1,
                    }}
                  >
                    <Plus size={10} />
                  </button>
                </div>

                {/* Subtotal + Remove */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    ${(item.unitPrice * item.qty).toFixed(2)}
                  </div>
                  <button
                    onClick={() => removeFromCart(item.inventoryId)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'var(--c-danger)', padding: 0, marginTop: 2,
                      display: 'flex', alignItems: 'center',
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals */}
        {!isEmpty && (
          <div style={{ borderTop: '1px solid var(--c-border)', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Discount */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>Discount ($)</span>
              <input
                type="number"
                min={0}
                max={subtotal}
                value={cartDiscount || ''}
                onChange={(e) => setCartDiscount(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="input"
                style={{ width: 80, textAlign: 'right', fontSize: 12 }}
              />
            </div>

            {/* Line items */}
            {[
              { label: 'Subtotal', value: subtotal },
              { label: `Discount`, value: -discountAmt, color: 'var(--c-success)' },
              { label: `Tax (8.25%)`, value: tax },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--c-text-secondary)' }}>
                <span>{label}</span>
                <span style={{ color: color || undefined }}>
                  {value < 0 ? '-' : ''}${Math.abs(value).toFixed(2)}
                </span>
              </div>
            ))}

            {/* Total */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 16,
                fontWeight: 700,
                borderTop: '1px solid var(--c-border)',
                paddingTop: 8,
                letterSpacing: '-0.02em',
              }}
            >
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>

            {/* Charge Button */}
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px', fontSize: 14, marginTop: 4 }}
              onClick={() => setPaymentOpen(true)}
            >
              <CreditCard size={15} />
              Charge ${total.toFixed(2)}
            </button>
          </div>
        )}
      </div>

      <SplitPaymentModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        total={total}
        subtotal={subtotal}
        discount={discountAmt}
        tax={tax}
        onSaleComplete={() => { setPaymentOpen(false); onSaleComplete() }}
      />
    </>
  )
}
