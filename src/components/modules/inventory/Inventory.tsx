import { useState, useEffect, useCallback } from 'react'
import { Plus, Package, Search, AlertTriangle, ChevronLeft, ChevronRight, Eye, Edit2, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { db, type InventoryItem, type Grade, type ItemCategory } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { motion, AnimatePresence } from 'framer-motion'
import { useUrlParam } from '../../../hooks/useUrlParam'
import { AddItemModal } from './AddItemModal'
import { StickyNote } from '../../ui/StickyNote'

const GRADES: (Grade | 'All')[] = ['All', 'A', 'B', 'C', 'Refurb']
const CATEGORIES: (ItemCategory | 'All')[] = ['All', 'Device', 'Part', 'Accessory', 'Refurb']

const GRADE_STYLES: Record<Grade, { bg: string; color: string; label: string }> = {
  A:     { bg: '#D1FAE5', color: '#065F46', label: 'Grade A' },
  B:     { bg: '#FEF3C7', color: '#92400E', label: 'Grade B' },
  C:     { bg: '#FFEDD5', color: '#9A3412', label: 'Grade C' },
  Refurb:{ bg: '#DBEAFE', color: '#1E40AF', label: 'Refurb' },
}

export function Inventory() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useUrlParam<Grade | 'All'>('grade', 'All')
  const [categoryFilter, setCategoryFilter] = useUrlParam<ItemCategory | 'All'>('category', 'All')
  
  const [addOpen, setAddOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [modalMode, setModalMode] = useState<'add' | 'edit' | 'view'>('add')
  const [alertExpanded, setAlertExpanded] = useState(true)
  const [restockValues, setRestockValues] = useState<Record<string, string>>({})
  
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const { inventoryRefreshKey, triggerInventoryRefresh, addToast, setLowStockCount, addActivity } = useStore()

  const loadItems = useCallback(async () => {
    const all = await db.inventory.toArray()
    all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    setItems(all)
  }, [])

  useEffect(() => { loadItems() }, [loadItems, inventoryRefreshKey])

  // Sync low stock count to global store for sidebar badge
  useEffect(() => {
    const count = items.filter(i => i.qty <= i.lowStockThreshold).length
    setLowStockCount(count)
  }, [items, setLowStockCount])

  const filtered = items.filter((i) => {
    const matchSearch = search === '' ||
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.brand.toLowerCase().includes(search.toLowerCase()) ||
      i.sku.toLowerCase().includes(search.toLowerCase()) ||
      (i.imei || '').includes(search)
    const matchGrade = gradeFilter === 'All' || i.grade === gradeFilter
    const matchCat = categoryFilter === 'All' || i.category === categoryFilter
    return matchSearch && matchGrade && matchCat
  })

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [search, gradeFilter, categoryFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage))
  const paginatedItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const lowStockItems = items.filter((i) => i.qty <= i.lowStockThreshold)
  const lowStockCount = lowStockItems.length

  const handleAdd = () => {
    setSelectedItem(null)
    setModalMode('add')
    setAddOpen(true)
  }

  const handleEdit = (item: InventoryItem) => {
    setSelectedItem(item)
    setModalMode('edit')
    setAddOpen(true)
  }

  const handleView = (item: InventoryItem) => {
    setSelectedItem(item)
    setModalMode('view')
    setAddOpen(true)
  }

  const handleDelete = async (id: string | undefined, name: string) => {
    if (!id) return
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      await db.inventory.delete(id)
      triggerInventoryRefresh()
      addToast(`${name} deleted`, 'info')
      addActivity(`Deleted inventory item: ${name}`, 'inventory')
    }
  }

  const handleQuickRestock = async (item: InventoryItem) => {
    const val = restockValues[item.id!]
    const newQty = parseInt(val)
    if (isNaN(newQty) || newQty < 0) { addToast('Enter a valid quantity', 'error'); return }
    await db.inventory.update(item.id!, { qty: newQty })
    triggerInventoryRefresh()
    addToast(`${item.name} restocked to ${newQty}`, 'success')
    addActivity(`Restocked: ${item.name} → qty ${newQty}`, 'inventory')
    setRestockValues(prev => { const n = { ...prev }; delete n[item.id!]; return n })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--c-border)',
          background: '#fff',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Package size={18} /> Inventory & IMEI
            </h1>
            <p style={{ fontSize: 12, color: 'var(--c-text-secondary)', marginTop: 2 }}>
              {items.length} SKUs
              {lowStockCount > 0 && (
                <span style={{ color: 'var(--c-warning)', marginLeft: 8, fontWeight: 600 }}>
                  <AlertTriangle size={11} style={{ display: 'inline', marginRight: 3 }} />
                  {lowStockCount} low stock
                </span>
              )}
            </p>
          </div>
          <button className="btn btn-primary" onClick={handleAdd}>
            <Plus size={14} /> Add Item
          </button>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '0 0 240px' }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--c-text-tertiary)' }} />
            <input
              className="input"
              style={{ paddingLeft: 28 }}
              placeholder="Search name, SKU, IMEI…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Grade filter */}
          <div style={{ display: 'flex', gap: 4 }}>
            {GRADES.map((g) => (
              <button
                key={g}
                onClick={() => setGradeFilter(g)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid',
                  borderColor: gradeFilter === g ? 'var(--c-text)' : 'var(--c-border)',
                  background: gradeFilter === g ? 'var(--c-text)' : '#fff',
                  color: gradeFilter === g ? '#fff' : 'var(--c-text-secondary)',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font)',
                  transition: 'all 0.1s',
                }}
              >
                {g === 'All' ? 'All Grades' : GRADE_STYLES[g as Grade]?.label || g}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategoryFilter(c)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid',
                  borderColor: categoryFilter === c ? '#3B82F6' : 'var(--c-border)',
                  background: categoryFilter === c ? '#3B82F6' : '#fff',
                  color: categoryFilter === c ? '#fff' : 'var(--c-text-secondary)',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font)',
                  transition: 'all 0.1s',
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Low Stock Alert Banner */}
      {lowStockCount > 0 && (
        <div style={{ padding: '12px 20px 0' }}>
          <div
            style={{
              background: '#FFF7ED',
              border: '1px solid #FED7AA',
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            <button
              onClick={() => setAlertExpanded(v => !v)}
              style={{
                width: '100%', background: 'none', border: 'none', cursor: 'pointer',
                padding: '10px 14px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                fontFamily: 'var(--font)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={14} color="#EA580C" />
                <span style={{ fontSize: 12, fontWeight: 700, color: '#EA580C' }}>
                  {lowStockCount} item{lowStockCount !== 1 ? 's' : ''} below low-stock threshold
                </span>
                <span style={{ fontSize: 11, color: '#9A3412' }}>— click a row to restock</span>
              </div>
              {alertExpanded ? <ChevronUp size={14} color="#EA580C" /> : <ChevronDown size={14} color="#EA580C" />}
            </button>
            <AnimatePresence initial={false}>
              {alertExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  style={{ overflow: 'hidden' }}
                >
                  <div style={{ borderTop: '1px solid #FED7AA', maxHeight: 180, overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <tbody>
                    {lowStockItems.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #FED7AA' }}>
                        <td style={{ padding: '7px 14px', fontWeight: 600 }}>{item.name}</td>
                        <td style={{ padding: '7px 8px', color: '#EA580C', fontWeight: 700 }}>{item.qty} left</td>
                        <td style={{ padding: '7px 8px', color: '#9A3412' }}>threshold: {item.lowStockThreshold}</td>
                        <td style={{ padding: '7px 14px 7px 8px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                            <input
                              type="number"
                              min={0}
                              placeholder="New qty"
                              value={restockValues[item.id!] ?? ''}
                              onClick={e => e.stopPropagation()}
                              onChange={e => setRestockValues(prev => ({ ...prev, [item.id!]: e.target.value }))}
                              style={{
                                width: 72, padding: '4px 8px', border: '1px solid #FED7AA',
                                borderRadius: 6, fontSize: 12, fontFamily: 'var(--font)',
                                background: '#fff', outline: 'none',
                              }}
                            />
                            <button
                              onClick={() => handleQuickRestock(item)}
                              style={{
                                padding: '4px 10px', borderRadius: 6, border: 'none',
                                background: '#EA580C', color: '#fff', fontSize: 11,
                                fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)',
                              }}
                            >
                              Restock
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Table */}
      <div style={{ padding: '0 20px 20px' }}>
        <div className="card" style={{ marginTop: 16, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU / IMEI</th>
                <th>Item</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Grade</th>
                <th>Cost</th>
                <th>Price</th>
                <th>Stock</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((item, i) => {
                const isLow = item.qty <= item.lowStockThreshold
                const gs = GRADE_STYLES[item.grade] || { bg: '#F3F4F6', color: '#374151', label: item.grade }
                return (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className={isLow ? 'low-stock' : ''}
                  >
                    <td>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-text-secondary)' }}>{item.sku}</div>
                      {item.imei && (
                        <div style={{ fontSize: 10, color: 'var(--c-text-tertiary)', marginTop: 1, fontFamily: 'monospace' }}>
                          {item.imei}
                        </div>
                      )}
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{item.name}</span>
                    </td>
                    <td style={{ fontSize: 12 }}>{item.brand}</td>
                    <td style={{ fontSize: 12 }}>{item.category}</td>
                    <td>
                      <span
                        className="badge"
                        style={{ background: gs.bg, color: gs.color, fontSize: 10 }}
                      >
                        {gs.label}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>${item.costPrice.toFixed(2)}</td>
                    <td style={{ fontSize: 13, fontWeight: 700 }}>${item.sellPrice.toFixed(2)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: isLow ? 'var(--c-danger)' : 'var(--c-text)',
                          }}
                        >
                          {item.qty}
                        </span>
                        {isLow && (
                          <div title="Low stock" style={{ display: 'flex' }}>
                            <AlertTriangle size={12} color="var(--c-warning)" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                        <button
                          onClick={() => handleView(item)}
                          style={{ background: 'none', border: 'none', padding: 6, cursor: 'pointer', color: 'var(--c-text-secondary)' }}
                          title="View"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => handleEdit(item)}
                          style={{ background: 'none', border: 'none', padding: 6, cursor: 'pointer', color: 'var(--c-text-secondary)' }}
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          style={{ background: 'none', border: 'none', padding: 6, cursor: 'pointer', color: 'var(--c-danger)' }}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--c-text-tertiary)' }}>
                    No items match your search/filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filtered.length > itemsPerPage && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
            <span style={{ fontSize: 13, color: 'var(--c-text-secondary)', fontWeight: 500 }}>
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} entries
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--c-border)',
                  background: currentPage === 1 ? '#f3f4f6' : '#fff',
                  color: currentPage === 1 ? 'var(--c-text-tertiary)' : 'var(--c-text)',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  fontWeight: 600,
                  transition: 'background 0.1s'
                }}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--c-border)',
                  background: currentPage === totalPages ? '#f3f4f6' : '#fff',
                  color: currentPage === totalPages ? 'var(--c-text-tertiary)' : 'var(--c-text)',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  fontWeight: 600,
                  transition: 'background 0.1s'
                }}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <AddItemModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={() => { triggerInventoryRefresh(); setAddOpen(false) }}
        item={selectedItem}
        mode={modalMode}
      />
      <StickyNote title="Inventory Flow" color="#BBF7D0">
        <div><strong>1. Tracking:</strong> Monitor your stock levels across all grades and categories.</div>
        <div><strong>2. Actions:</strong> Use the right-side icons to View, Edit, or Delete an item.</div>
        <div><strong>3. Alerts:</strong> Items falling below their low-stock threshold are highlighted automatically.</div>
      </StickyNote>
    </div>
  )
}
