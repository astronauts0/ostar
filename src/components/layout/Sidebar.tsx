import React from 'react'
import {
  ShoppingCart,
  Wrench,
  Package,
  ArrowLeftRight,
  DollarSign,
  BarChart3,
  Star,
  LayoutDashboard,
  Users,
  ClipboardCheck,
  UserCog,
} from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useStore } from '../../store/useStore'

interface NavItem {
  id: string
  label: string
  icon: React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard',  label: 'Dashboard',           icon: <LayoutDashboard size={16} /> },
  { id: 'pos',        label: 'POS Register',        icon: <ShoppingCart size={16} /> },
  { id: 'tickets',    label: 'Repair Tickets',      icon: <Wrench size={16} /> },
  { id: 'inventory',  label: 'Inventory & IMEI',    icon: <Package size={16} /> },
  { id: 'buyback',    label: 'Device Buyback',      icon: <ArrowLeftRight size={16} /> },
  { id: 'customers',  label: 'Customer Ledger',     icon: <Users size={16} /> },
  { id: 'cashdrawer', label: 'Cash Drawer',         icon: <DollarSign size={16} /> },
  { id: 'shift',      label: 'Shift Summary',       icon: <ClipboardCheck size={16} /> },
  { id: 'staff',      label: 'Staff & Team',        icon: <UserCog size={16} /> },
  { id: 'analytics',  label: 'Analytics',           icon: <BarChart3 size={16} /> },
]

export function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { lowStockCount } = useStore()
  
  // Extract module name from pathname e.g. /app/pos -> pos
  const activeModule = pathname.split('/').pop()

  return (
    <aside
      style={{
        width: 'var(--sidebar-w)',
        minWidth: 'var(--sidebar-w)',
        borderRight: '1px solid var(--c-border)',
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
        padding: '12px 10px',
        gap: 2,
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 10px 16px',
          borderBottom: '1px solid var(--c-border)',
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            background: '#111827',
            borderRadius: 7,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Star size={14} color="#fff" fill="#fff" />
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            8Star-Lite
          </div>
          <div style={{ fontSize: 10, color: 'var(--c-text-secondary)', letterSpacing: '0.02em', fontWeight: 500 }}>
            STORE & REPAIR OS
          </div>
        </div>
      </div>

      {/* Nav Items */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map((item) => (
          <motion.button
            key={item.id}
            onClick={() => router.push(`/app/${item.id}`)}
            className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
            whileTap={{ scale: 0.97 }}
            style={{ border: 'none', background: undefined, width: '100%', textAlign: 'left', position: 'relative' }}
          >
            {item.icon}
            <span style={{ flex: 1 }}>{item.label}</span>
            {/* Low stock badge on Inventory */}
            {item.id === 'inventory' && lowStockCount > 0 && (
              <span style={{
                fontSize: 9, fontWeight: 800,
                background: '#EF4444', color: '#fff',
                borderRadius: 99, padding: '1px 5px',
                lineHeight: 1.4, flexShrink: 0,
              }}>
                {lowStockCount}
              </span>
            )}
          </motion.button>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ marginTop: 'auto', padding: '10px 10px 0', borderTop: '1px solid var(--c-border)' }}>
        <div style={{ fontSize: 11, color: 'var(--c-text-tertiary)', lineHeight: 1.5 }}>
          <div style={{ fontWeight: 600, color: 'var(--c-text-secondary)', marginBottom: 2 }}>8Star Cellular</div>
          <div>Houston, TX 77002</div>
          <div style={{ marginTop: 4 }}>v1.0.0 · Local-First</div>
        </div>
      </div>
    </aside>
  )
}

