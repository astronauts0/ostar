import React, { useState, useEffect } from 'react'
import { Modal } from '../../ui/Modal'
import { db, type Grade, type ItemCategory, type InventoryItem } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { RefreshCw } from 'lucide-react'

interface AddItemModalProps {
  open: boolean
  onClose: () => void
  onSaved: () => void
  item?: InventoryItem | null
  mode?: 'add' | 'edit' | 'view'
}

const GRADES: Grade[] = ['A', 'B', 'C', 'Refurb']
const CATEGORIES: ItemCategory[] = ['Device', 'Part', 'Accessory', 'Refurb']

function genImei(): string {
  return Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join('')
}

function genSku(category: ItemCategory): string {
  const prefixes: Record<ItemCategory, string> = { Device: 'DEV', Part: 'PRT', Accessory: 'ACC', Refurb: 'REF' }
  return `${prefixes[category]}-${Date.now().toString().slice(-6)}`
}

export function AddItemModal({ open, onClose, onSaved, item, mode = 'add' }: AddItemModalProps) {
  const { addToast } = useStore()

  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [category, setCategory] = useState<ItemCategory>('Device')
  const [grade, setGrade] = useState<Grade>('A')
  const [qty, setQty] = useState('1')
  const [lowStock, setLowStock] = useState('2')
  const [costPrice, setCostPrice] = useState('')
  const [sellPrice, setSellPrice] = useState('')
  const [imei, setImei] = useState('')
  const [sku, setSku] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      if (item && mode !== 'add') {
        setName(item.name)
        setBrand(item.brand)
        setModel(item.model)
        setCategory(item.category)
        setGrade(item.grade)
        setQty(item.qty.toString())
        setLowStock(item.lowStockThreshold.toString())
        setCostPrice(item.costPrice.toString())
        setSellPrice(item.sellPrice.toString())
        setImei(item.imei || '')
        setSku(item.sku)
      } else {
        setName('')
        setBrand('')
        setModel('')
        setCategory('Device')
        setGrade('A')
        setQty('1')
        setLowStock('2')
        setCostPrice('')
        setSellPrice('')
        setImei('')
        setSku(genSku('Device'))
      }
    }
  }, [open, item, mode])

  const handleCategoryChange = (c: ItemCategory) => {
    if (mode === 'view') return
    setCategory(c)
    if (mode === 'add') setSku(genSku(c))
  }

  const handleSave = async () => {
    if (!name || !brand || !costPrice || !sellPrice) {
      addToast('Please fill in name, brand, cost price, and sell price.', 'error')
      return
    }
    setSaving(true)
    try {
      const data = {
        sku,
        imei: imei || undefined,
        name,
        brand,
        model: model || brand,
        category,
        grade,
        qty: parseInt(qty) || 0,
        lowStockThreshold: parseInt(lowStock) || 2,
        costPrice: parseFloat(costPrice),
        sellPrice: parseFloat(sellPrice),
      }

      if (mode === 'edit' && item?.id) {
        await db.inventory.update(item.id, data)
        addToast(`${name} updated successfully`, 'success')
      } else {
        await db.inventory.add({ ...data, createdAt: new Date() })
        addToast(`${name} added to inventory`, 'success')
      }
      onSaved()
    } catch {
      addToast(`Failed to ${mode} item. Please try again.`, 'error')
    } finally {
      setSaving(false)
    }
  }

  const labelStyle: React.CSSProperties = {
    fontSize: 12, fontWeight: 600,
    color: 'var(--c-text-secondary)',
    display: 'block', marginBottom: 5,
  }
  const fieldStyle: React.CSSProperties = { marginBottom: 14 }
  const isView = mode === 'view'

  const title = mode === 'add' ? 'Add Inventory Item' : mode === 'edit' ? 'Edit Item' : 'View Item'
  const subtitle = mode === 'add' ? 'Add a new device, part, or accessory' : 'Inventory details'

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} width={560}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        {/* Name */}
        <div style={{ ...fieldStyle, gridColumn: '1 / -1' }}>
          <label style={labelStyle}>Item Name *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={isView} placeholder="e.g. iPhone 15 Pro Max 256GB Space Black" />
        </div>

        {/* Brand */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Brand *</label>
          <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} disabled={isView} placeholder="Apple, Samsung…" />
        </div>

        {/* Model */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Model</label>
          <input className="input" value={model} onChange={(e) => setModel(e.target.value)} disabled={isView} placeholder="iPhone 15 Pro Max" />
        </div>

        {/* Category */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Category</label>
          <select className="input" value={category} onChange={(e) => handleCategoryChange(e.target.value as ItemCategory)} disabled={isView} style={{ cursor: isView ? 'default' : 'pointer' }}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>

        {/* Grade */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Grade</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {GRADES.map((g) => (
              <button
                key={g}
                onClick={() => !isView && setGrade(g)}
                disabled={isView}
                style={{
                  flex: 1,
                  padding: '7px 0',
                  borderRadius: 6,
                  border: '1.5px solid',
                  borderColor: grade === g ? 'var(--c-text)' : 'var(--c-border)',
                  background: grade === g ? 'var(--c-text)' : (isView ? '#f9fafb' : '#fff'),
                  color: grade === g ? '#fff' : 'var(--c-text)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: isView ? 'default' : 'pointer',
                  fontFamily: 'var(--font)',
                  transition: 'all 0.1s',
                  opacity: isView && grade !== g ? 0.5 : 1
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Cost */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Cost Price * ($)</label>
          <input className="input" type="number" min={0} step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} disabled={isView} placeholder="0.00" />
        </div>

        {/* Sell */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Sell Price * ($)</label>
          <input className="input" type="number" min={0} step="0.01" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} disabled={isView} placeholder="0.00" />
        </div>

        {/* Qty */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Quantity</label>
          <input className="input" type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} disabled={isView} />
        </div>

        {/* Low Stock Threshold */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Low Stock Alert At</label>
          <input className="input" type="number" min={0} value={lowStock} onChange={(e) => setLowStock(e.target.value)} disabled={isView} />
        </div>

        {/* SKU */}
        <div style={fieldStyle}>
          <label style={labelStyle}>SKU</label>
          <input className="input" value={sku} onChange={(e) => setSku(e.target.value)} disabled={isView} style={{ fontFamily: 'monospace', fontSize: 12 }} />
        </div>

        {/* IMEI */}
        <div style={fieldStyle}>
          <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>IMEI (optional)</span>
            {!isView && (
              <button
                onClick={() => setImei(genImei())}
                style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: 'var(--c-text-secondary)', fontFamily: 'var(--font)' }}
              >
                <RefreshCw size={10} /> Auto-generate
              </button>
            )}
          </label>
          <input className="input" value={imei} onChange={(e) => setImei(e.target.value)} disabled={isView} placeholder="15-digit IMEI" style={{ fontFamily: 'monospace', fontSize: 12 }} maxLength={15} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, paddingTop: 16, borderTop: '1px solid var(--c-border)' }}>
        <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>{isView ? 'Close' : 'Cancel'}</button>
        {!isView && (
          <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : (mode === 'add' ? 'Add to Inventory' : 'Save Changes')}
          </button>
        )}
      </div>
    </Modal>
  )
}
