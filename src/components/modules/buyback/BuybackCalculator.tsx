import { useState } from 'react'
import { ArrowLeftRight, Calculator, TrendingDown, CheckCircle } from 'lucide-react'
import { db } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { motion, AnimatePresence } from 'framer-motion'
import { StickyNote } from '../../ui/StickyNote'
type Cosmetic = 'Mint' | 'Good' | 'Fair' | 'Poor'
type Functional = 'Full' | 'Partial' | 'BSOD'

const BASE_VALUES: Record<string, number> = {
  'iPhone 15 Pro Max': 780,
  'iPhone 15 Pro': 680,
  'iPhone 15': 560,
  'iPhone 14 Pro Max': 580,
  'iPhone 14 Pro': 500,
  'iPhone 14': 400,
  'iPhone 13 Pro': 380,
  'iPhone 13': 280,
  'iPhone 12': 200,
  'iPhone SE': 120,
  'Galaxy S24 Ultra': 750,
  'Galaxy S24+': 600,
  'Galaxy S24': 500,
  'Galaxy S23 Ultra': 550,
  'Galaxy A55': 200,
  'Pixel 8 Pro': 480,
  'Pixel 8': 380,
  'OnePlus 12': 380,
  'Other': 100,
}

const COSMETIC_MULT: Record<Cosmetic, number> = {
  Mint: 1.0,
  Good: 0.82,
  Fair: 0.62,
  Poor: 0.38,
}

const FUNCTIONAL_MULT: Record<Functional, number> = {
  Full: 1.0,
  Partial: 0.65,
  BSOD: 0.3,
}

const BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus', 'Other']
const DEVICES: Record<string, string[]> = {
  Apple: ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 12', 'iPhone SE'],
  Samsung: ['Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy A55'],
  Google: ['Pixel 8 Pro', 'Pixel 8'],
  OnePlus: ['OnePlus 12'],
  Other: ['Other'],
}

export function BuybackCalculator() {
  const { addToast, triggerInventoryRefresh, addActivity } = useStore()
  const [brand, setBrand] = useState('Apple')
  const [model, setModel] = useState('')
  const [cosmetic, setCosmetic] = useState<Cosmetic>('Good')
  const [functional, setFunctional] = useState<Functional>('Full')
  const [offer, setOffer] = useState<number | null>(null)
  const [pushed, setPushed] = useState(false)
  const [pushing, setPushing] = useState(false)

  const calculate = () => {
    if (!model) { addToast('Please select a device model.', 'error'); return }
    const base = BASE_VALUES[model] || 100
    const result = Math.round(base * COSMETIC_MULT[cosmetic] * FUNCTIONAL_MULT[functional])
    setOffer(result)
    setPushed(false)
  }

  const pushToInventory = async () => {
    if (offer === null || !model) return
    setPushing(true)
    try {
      const imei = Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join('')
      await db.inventory.add({
        sku: `REF-${Date.now().toString().slice(-6)}`,
        imei,
        name: `${brand} ${model} (${cosmetic} / ${functional} — Buyback)`,
        brand,
        model,
        category: 'Refurb',
        grade: cosmetic === 'Mint' ? 'A' : cosmetic === 'Good' ? 'B' : 'C',
        qty: 1,
        lowStockThreshold: 1,
        costPrice: offer,
        sellPrice: Math.round(offer * 1.35),
        createdAt: new Date(),
      })
      await db.buybackRecords.add({
        deviceModel: model,
        brand,
        cosmeticCondition: cosmetic,
        functionalGrade: functional,
        offerPrice: offer,
        pushedToInventory: true,
        createdAt: new Date(),
      })
      triggerInventoryRefresh()
      setPushed(true)
      addToast(`${brand} ${model} added to inventory as Refurb`, 'success')
      addActivity(`Buyback: ${brand} ${model} — offered $${offer}`, 'buyback')
    } catch {
      addToast('Failed to push to inventory.', 'error')
    } finally {
      setPushing(false)
    }
  }

  const cosmeticOpts: { label: string; value: Cosmetic; desc: string }[] = [
    { value: 'Mint', label: 'Mint', desc: 'Like new, no marks' },
    { value: 'Good', label: 'Good', desc: 'Light scratches' },
    { value: 'Fair', label: 'Fair', desc: 'Visible wear' },
    { value: 'Poor', label: 'Poor', desc: 'Heavy damage' },
  ]

  const functionalOpts: { label: string; value: Functional; desc: string }[] = [
    { value: 'Full', label: 'Fully Functional', desc: 'All features work' },
    { value: 'Partial', label: 'Partial', desc: 'Some issues' },
    { value: 'BSOD', label: 'Not Working', desc: 'Dead / bootloop' },
  ]

  const base = BASE_VALUES[model] || 0
  const max = Math.round(base * COSMETIC_MULT['Mint'] * FUNCTIONAL_MULT['Full'])
  const pct = max > 0 && offer !== null ? Math.round((offer / max) * 100) : 0

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 24 }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em', display: 'flex', alignItems: 'center', gap: 10 }}>
            <ArrowLeftRight size={20} /> Device Buyback
          </h1>
          <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 4 }}>
            Calculate trade-in value based on device condition and functionality
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Left: Inputs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Brand */}
            <div className="card" style={{ padding: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--c-text-secondary)', display: 'block', marginBottom: 10 }}>
                1. Device
              </label>
              <select
                className="input"
                value={brand}
                onChange={(e) => { setBrand(e.target.value); setModel(''); setOffer(null) }}
                style={{ marginBottom: 8, cursor: 'pointer' }}
              >
                {BRANDS.map((b) => <option key={b}>{b}</option>)}
              </select>
              <select
                className="input"
                value={model}
                onChange={(e) => { setModel(e.target.value); setOffer(null) }}
                style={{ cursor: 'pointer' }}
              >
                <option value="">Select model…</option>
                {(DEVICES[brand] || []).map((m) => <option key={m}>{m}</option>)}
              </select>
              {model && (
                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--c-text-secondary)' }}>
                  Base value: <strong>${BASE_VALUES[model] || '—'}</strong>
                </div>
              )}
            </div>

            {/* Cosmetic */}
            <div className="card" style={{ padding: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--c-text-secondary)', display: 'block', marginBottom: 10 }}>
                2. Cosmetic Condition
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {cosmeticOpts.map((o) => (
                  <button
                    key={o.value}
                    onClick={() => { setCosmetic(o.value); setOffer(null) }}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 7,
                      border: '1.5px solid',
                      borderColor: cosmetic === o.value ? 'var(--c-text)' : 'var(--c-border)',
                      background: cosmetic === o.value ? 'var(--c-text)' : '#fff',
                      color: cosmetic === o.value ? '#fff' : 'var(--c-text)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      fontFamily: 'var(--font)',
                      transition: 'all 0.1s',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{o.label}</span>
                    <span style={{ fontSize: 11, opacity: 0.7 }}>
                      {o.desc} · {Math.round(COSMETIC_MULT[o.value] * 100)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Functional */}
            <div className="card" style={{ padding: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--c-text-secondary)', display: 'block', marginBottom: 10 }}>
                3. Functional Grade
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {functionalOpts.map((o) => (
                  <button
                    key={o.value}
                    onClick={() => { setFunctional(o.value); setOffer(null) }}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 7,
                      border: '1.5px solid',
                      borderColor: functional === o.value ? 'var(--c-text)' : 'var(--c-border)',
                      background: functional === o.value ? 'var(--c-text)' : '#fff',
                      color: functional === o.value ? '#fff' : 'var(--c-text)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      fontFamily: 'var(--font)',
                      transition: 'all 0.1s',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{o.label}</span>
                    <span style={{ fontSize: 11, opacity: 0.7 }}>
                      {o.desc} · {Math.round(FUNCTIONAL_MULT[o.value] * 100)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button className="btn btn-primary" style={{ padding: 13, fontSize: 14 }} onClick={calculate}>
              <Calculator size={15} /> Calculate Offer
            </button>
          </div>

          {/* Right: Result */}
          <div>
            <AnimatePresence>
              {offer !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  {/* Offer Card */}
                  <div
                    className="card"
                    style={{
                      padding: 24,
                      textAlign: 'center',
                      background: pushed ? '#F0FDF4' : '#fff',
                      borderColor: pushed ? '#86EFAC' : 'var(--c-border)',
                    }}
                  >
                    {pushed ? (
                      <CheckCircle size={36} color="var(--c-success)" style={{ margin: '0 auto 12px' }} />
                    ) : (
                      <TrendingDown size={36} color="var(--c-text-secondary)" style={{ margin: '0 auto 12px' }} />
                    )}
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--c-text-secondary)', marginBottom: 8 }}>
                      Recommended Buyback Offer
                    </div>
                    <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: '-0.04em', color: pushed ? 'var(--c-success)' : 'var(--c-text)' }}>
                      ${offer}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--c-text-secondary)', marginTop: 4 }}>
                      {brand} {model} · {pct}% of mint value
                    </div>
                  </div>

                  {/* Breakdown */}
                  <div className="card" style={{ padding: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--c-text-secondary)', marginBottom: 10 }}>
                      Calculation
                    </div>
                    {[
                      { label: 'Base Value', val: `$${BASE_VALUES[model] || 0}` },
                      { label: `Cosmetic (${cosmetic})`, val: `× ${COSMETIC_MULT[cosmetic]}` },
                      { label: `Functional (${functional})`, val: `× ${FUNCTIONAL_MULT[functional]}` },
                      { label: 'Final Offer', val: `$${offer}`, bold: true },
                      { label: 'Est. Resell Price', val: `$${Math.round(offer * 1.35)}`, color: 'var(--c-success)' },
                      { label: 'Est. Margin', val: `$${Math.round(offer * 0.35)}`, color: 'var(--c-success)' },
                    ].map(({ label, val, bold, color }) => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 14 : 12, fontWeight: bold ? 700 : 400, marginBottom: 6, color: color || (bold ? 'var(--c-text)' : 'var(--c-text-secondary)') }}>
                        <span style={{ color: bold ? 'var(--c-text)' : undefined }}>{label}</span>
                        <span>{val}</span>
                      </div>
                    ))}
                  </div>

                  {!pushed ? (
                    <button className="btn btn-success" style={{ padding: 12, fontSize: 13 }} onClick={pushToInventory} disabled={pushing}>
                      {pushing ? 'Adding to Inventory…' : '+ Push to Inventory as Refurb'}
                    </button>
                  ) : (
                    <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--c-success)', fontWeight: 600, padding: 10 }}>
                      ✓ Added to Inventory
                    </div>
                  )}

                  <button
                    className="btn btn-secondary"
                    onClick={() => { setOffer(null); setPushed(false); setModel('') }}
                  >
                    Start New Evaluation
                  </button>
                </motion.div>
              )}

              {offer === null && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    border: '1.5px dashed var(--c-border)',
                    borderRadius: 14,
                    padding: 40,
                    textAlign: 'center',
                    color: 'var(--c-text-tertiary)',
                  }}
                >
                  <Calculator size={36} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                  <p style={{ fontSize: 14, fontWeight: 500 }}>Complete the form and click Calculate</p>
                  <p style={{ fontSize: 12, marginTop: 6 }}>Buyback offer will appear here</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <StickyNote title="Buyback Process" color="#FFD6A5">
        <div><strong>1. Assessment:</strong> Select the device's brand, model, and physical/functional condition.</div>
        <div><strong>2. Offer:</strong> The system calculates a fair market offer price based on the inputs.</div>
        <div><strong>3. Acquisition:</strong> If accepted, click "Push to Inventory" to instantly add the device as Refurbished stock.</div>
      </StickyNote>
    </div>
  )
}
