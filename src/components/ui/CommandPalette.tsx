import React, { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, Package, Wrench, Users, ArrowRight, Command } from 'lucide-react'
import { db } from '../../db/database'
import { useRouter } from 'next/navigation'
import { useStore } from '../../store/useStore'

interface SearchResult {
  id: string
  type: 'inventory' | 'ticket' | 'customer'
  title: string
  subtitle: string
  action: () => void
}

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useStore()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Ctrl+K global shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [setCommandPaletteOpen])

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('')
      setSelectedIdx(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [commandPaletteOpen])

  const search = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); return }
    setLoading(true)
    const lower = q.toLowerCase()

    const [inventory, tickets] = await Promise.all([
      db.inventory.toArray(),
      db.tickets.toArray(),
    ])

    const invResults: SearchResult[] = inventory
      .filter((i) =>
        i.name.toLowerCase().includes(lower) ||
        i.brand.toLowerCase().includes(lower) ||
        i.sku.toLowerCase().includes(lower) ||
        (i.imei || '').includes(lower)
      )
      .slice(0, 4)
      .map((i) => ({
        id: `inv-${i.id}`,
        type: 'inventory' as const,
        title: i.name,
        subtitle: `${i.sku} · ${i.brand} · Qty: ${i.qty}`,
        action: () => { router.push('/app/inventory'); setCommandPaletteOpen(false) },
      }))

    const ticketResults: SearchResult[] = tickets
      .filter((t) =>
        t.ticketNumber.toLowerCase().includes(lower) ||
        t.customerName.toLowerCase().includes(lower) ||
        t.customerPhone.includes(lower) ||
        t.deviceModel.toLowerCase().includes(lower)
      )
      .slice(0, 4)
      .map((t) => ({
        id: `tkt-${t.id}`,
        type: 'ticket' as const,
        title: `${t.ticketNumber} — ${t.customerName}`,
        subtitle: `${t.deviceModel} · ${t.status} · ${t.issue.join(', ')}`,
        action: () => { router.push('/app/tickets'); setCommandPaletteOpen(false) },
      }))

    setResults([...invResults, ...ticketResults])
    setSelectedIdx(0)
    setLoading(false)
  }, [router, setCommandPaletteOpen])

  useEffect(() => {
    const debounce = setTimeout(() => search(query), 150)
    return () => clearTimeout(debounce)
  }, [query, search])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx((i) => Math.min(i + 1, results.length - 1)) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setSelectedIdx((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && results[selectedIdx]) results[selectedIdx].action()
    if (e.key === 'Escape') setCommandPaletteOpen(false)
  }

  const typeIcon = (type: SearchResult['type']) => {
    if (type === 'inventory') return <Package size={14} color="var(--c-text-secondary)" />
    if (type === 'ticket')    return <Wrench size={14} color="var(--c-text-secondary)" />
    return <Users size={14} color="var(--c-text-secondary)" />
  }

  const typeLabel = (type: SearchResult['type']) => {
    if (type === 'inventory') return 'Inventory'
    if (type === 'ticket')    return 'Ticket'
    return 'Customer'
  }

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={(e) => e.target === e.currentTarget && setCommandPaletteOpen(false)}
          style={{ alignItems: 'flex-start', paddingTop: '12vh' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            style={{
              background: '#fff',
              borderRadius: 14,
              boxShadow: '0 25px 60px rgba(0,0,0,0.2)',
              width: '100%',
              maxWidth: 560,
              overflow: 'hidden',
            }}
          >
            {/* Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '14px 16px',
                borderBottom: '1px solid var(--c-border)',
              }}
            >
              <Search size={16} color="var(--c-text-secondary)" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search tickets, inventory, customers…"
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: 15,
                  color: 'var(--c-text)',
                  background: 'transparent',
                  fontFamily: 'var(--font)',
                }}
              />
              {loading && (
                <div
                  style={{
                    width: 14, height: 14,
                    border: '2px solid var(--c-border)',
                    borderTopColor: 'var(--c-text)',
                    borderRadius: '50%',
                  }}
                  className="animate-spin"
                />
              )}
              <div
                style={{
                  padding: '2px 6px',
                  background: 'var(--c-surface)',
                  border: '1px solid var(--c-border)',
                  borderRadius: 5,
                  fontSize: 11,
                  color: 'var(--c-text-secondary)',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  cursor: 'pointer',
                }}
                onClick={() => setCommandPaletteOpen(false)}
              >
                Esc
              </div>
            </div>

            {/* Results */}
            <div style={{ maxHeight: 380, overflowY: 'auto' }}>
              {query && results.length === 0 && !loading && (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--c-text-secondary)', fontSize: 13 }}>
                  No results for "<strong>{query}</strong>"
                </div>
              )}

              {!query && (
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <p style={{ fontSize: 11, color: 'var(--c-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Quick Actions</p>
                  {[
                    { label: 'Go to POS Register', icon: <Command size={14} />, action: () => { router.push('/app/pos'); setCommandPaletteOpen(false) } },
                    { label: 'Go to Repair Tickets', icon: <Wrench size={14} />, action: () => { router.push('/app/tickets'); setCommandPaletteOpen(false) } },
                    { label: 'Go to Inventory', icon: <Package size={14} />, action: () => { router.push('/app/inventory'); setCommandPaletteOpen(false) } },
                  ].map((a, i) => (
                    <button
                      key={i}
                      onClick={a.action}
                      className="cmd-result"
                      style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font)' }}
                    >
                      <span style={{ color: 'var(--c-text-secondary)' }}>{a.icon}</span>
                      <span style={{ fontSize: 13, color: 'var(--c-text)' }}>{a.label}</span>
                      <ArrowRight size={13} style={{ marginLeft: 'auto', color: 'var(--c-text-tertiary)' }} />
                    </button>
                  ))}
                </div>
              )}

              {results.length > 0 && (
                <div style={{ padding: 8 }}>
                  {results.map((r, i) => (
                    <button
                      key={r.id}
                      onClick={r.action}
                      className={`cmd-result ${i === selectedIdx ? 'selected' : ''}`}
                      style={{ border: 'none', background: i === selectedIdx ? 'var(--c-surface-2)' : 'none', width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font)' }}
                      onMouseEnter={() => setSelectedIdx(i)}
                    >
                      {typeIcon(r.type)}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--c-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.title}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--c-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.subtitle}
                        </div>
                      </div>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: 'var(--c-text-tertiary)',
                        background: 'var(--c-surface)',
                        border: '1px solid var(--c-border)',
                        borderRadius: 4,
                        padding: '1px 6px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        flexShrink: 0,
                      }}>
                        {typeLabel(r.type)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer hint */}
            <div
              style={{
                padding: '8px 16px',
                borderTop: '1px solid var(--c-border)',
                display: 'flex',
                gap: 16,
                fontSize: 11,
                color: 'var(--c-text-tertiary)',
              }}
            >
              <span>↑↓ Navigate</span>
              <span>↵ Select</span>
              <span>Esc Close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

