import { useState, useEffect, useCallback } from 'react'
import { ShoppingCart, Filter } from 'lucide-react'
import { db, type InventoryItem, type ItemCategory } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { motion } from 'framer-motion'
import { useUrlParam } from '../../../hooks/useUrlParam'
import { Cart } from './Cart'
import { StickyNote } from '../../ui/StickyNote'

const TAX_RATE = 0.0825

const CATEGORY_FILTERS: { label: string; value: ItemCategory | 'All' }[] = [
  { label: 'All', value: 'All' },
  { label: 'Devices', value: 'Device' },
  { label: 'Parts', value: 'Part' },
  { label: 'Accessories', value: 'Accessory' },
  { label: 'Refurb', value: 'Refurb' },
]

export { TAX_RATE }

export function POSRegister() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [filter, setFilter] = useUrlParam<ItemCategory | 'All'>('tab', 'All')
  const [search, setSearch] = useState('')
  const { addToCart, inventoryRefreshKey, cart } = useStore()

  const loadItems = useCallback(async () => {
    const all = await db.inventory.where('qty').above(0).toArray()
    setItems(all)
  }, [])

  useEffect(() => { loadItems() }, [loadItems, inventoryRefreshKey])

  const filtered = items.filter((i) => {
    const matchCat = filter === 'All' || i.category === filter
    const matchSearch = search === '' || i.name.toLowerCase().includes(search.toLowerCase()) || i.brand.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Left: Item Grid */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 20 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em' }}>POS Register</h1>
            <p style={{ fontSize: 12, color: 'var(--c-text-secondary)', marginTop: 2 }}>
              {filtered.length} items available
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter size={14} color="var(--c-text-secondary)" />
            <input
              className="input"
              style={{ width: 200 }}
              placeholder="Search items…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              style={{
                padding: '5px 14px',
                borderRadius: 6,
                border: '1px solid',
                borderColor: filter === f.value ? 'var(--c-text)' : 'var(--c-border)',
                background: filter === f.value ? 'var(--c-text)' : '#fff',
                color: filter === f.value ? '#fff' : 'var(--c-text-secondary)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'var(--font)',
                transition: 'all 0.12s',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Item Grid */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
            gap: 10,
            alignContent: 'start',
          }}
        >
          {filtered.map((item, i) => (
            <ItemCard key={item.id} item={item} index={i} onAdd={() => {
              addToCart({
                inventoryId: item.id!,
                name: item.name,
                unitPrice: item.sellPrice,
                qty: 1,
                maxQty: item.qty,
              })
            }} />
          ))}
          {filtered.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px 0', color: 'var(--c-text-secondary)' }}>
              <ShoppingCart size={32} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
              <p style={{ fontSize: 14, fontWeight: 500 }}>No items found</p>
              <p style={{ fontSize: 12, marginTop: 4 }}>Try a different filter or search term</p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Cart */}
      <Cart onSaleComplete={loadItems} />
      
      <StickyNote title="POS Register Flow" color="#FEF08A" offsetRight={cart.length > 0 ? 352 : 32}>
        <div><strong>1. Add Items:</strong> Search or click items to add them to the cart.</div>
        <div><strong>2. Adjustments:</strong> Modify quantities or apply discounts to the cart.</div>
        <div><strong>3. Checkout:</strong> Complete the transaction by selecting Cash or Card. Inventory is updated automatically.</div>
      </StickyNote>
    </div>
  )
}

function ItemCard({ item, index, onAdd }: { item: InventoryItem; index: number; onAdd: () => void }) {
  const categoryColors: Record<string, string> = {
    Device: '#111827',
    Part: '#3B82F6',
    Accessory: '#8B5CF6',
    Refurb: '#059669',
  }

  return (
    <motion.button
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.02, duration: 0.2 }}
      onClick={onAdd}
      style={{
        background: '#fff',
        border: '1px solid var(--c-border)',
        borderRadius: 10,
        padding: 14,
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'box-shadow 0.15s, transform 0.15s',
        fontFamily: 'var(--font)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
      whileHover={{ y: -2, boxShadow: '0 6px 20px rgba(0,0,0,0.1)' }}
      whileTap={{ scale: 0.97 }}
    >
      {/* Category dot + stock badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: categoryColors[item.category] || '#6B7280',
            background: `${categoryColors[item.category]}15`,
            padding: '2px 7px',
            borderRadius: 4,
          }}
        >
          {item.category}
        </span>
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: item.qty <= item.lowStockThreshold ? 'var(--c-danger)' : 'var(--c-text-secondary)',
          }}
        >
          {item.qty} left
        </span>
      </div>

      {/* Name */}
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--c-text)',
          lineHeight: 1.35,
          flex: 1,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {item.name}
      </div>

      {/* Brand */}
      <div style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>{item.brand}</div>

      {/* Price */}
      <div
        style={{
          fontSize: 16,
          fontWeight: 700,
          color: 'var(--c-text)',
          letterSpacing: '-0.02em',
        }}
      >
        ${item.sellPrice.toFixed(2)}
      </div>
    </motion.button>
  )
}
