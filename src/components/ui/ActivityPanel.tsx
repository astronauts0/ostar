import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Bell, ShoppingCart, Wrench, Package, ArrowLeftRight, DollarSign, XCircle, Trash2 } from 'lucide-react'
import { useStore, type Activity, type ActivityType } from '../../store/useStore'

const ACTIVITY_ICONS: Record<ActivityType, React.ReactNode> = {
  sale:        <ShoppingCart size={13} />,
  ticket:      <Wrench size={13} />,
  inventory:   <Package size={13} />,
  buyback:     <ArrowLeftRight size={13} />,
  cashdrawer:  <DollarSign size={13} />,
  void:        <XCircle size={13} />,
}

const ACTIVITY_COLORS: Record<ActivityType, string> = {
  sale:        '#10B981',
  ticket:      '#F59E0B',
  inventory:   '#3B82F6',
  buyback:     '#8B5CF6',
  cashdrawer:  '#6B7280',
  void:        '#EF4444',
}

function timeAgo(date: Date): string {
  const d = date instanceof Date ? date : new Date(date)
  const diffMs = Date.now() - d.getTime()
  const diffS = Math.floor(diffMs / 1000)
  if (diffS < 60) return 'just now'
  const diffM = Math.floor(diffS / 60)
  if (diffM < 60) return `${diffM}m ago`
  const diffH = Math.floor(diffM / 60)
  if (diffH < 24) return `${diffH}h ago`
  return `${Math.floor(diffH / 24)}d ago`
}

export function ActivityPanel() {
  const { activityPanelOpen, setActivityPanelOpen, activities, clearActivities } = useStore()

  return (
    <AnimatePresence>
      {activityPanelOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActivityPanelOpen(false)}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.2)',
              zIndex: 150,
            }}
          />

          {/* Panel */}
          <motion.div
            key="panel"
            initial={{ opacity: 0, x: 340 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 340 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: 340,
              background: '#fff',
              borderLeft: '1px solid var(--c-border)',
              zIndex: 151,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-8px 0 32px rgba(0,0,0,0.08)',
            }}
          >
            {/* Header */}
            <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--c-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={15} />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Activity Feed</span>
                {activities.length > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--c-text-secondary)', fontWeight: 500 }}>({activities.length})</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {activities.length > 0 && (
                  <button
                    onClick={clearActivities}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-tertiary)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontFamily: 'var(--font)' }}
                    title="Clear all"
                  >
                    <Trash2 size={12} /> Clear
                  </button>
                )}
                <button
                  onClick={() => setActivityPanelOpen(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-secondary)' }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Feed */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
              {activities.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--c-text-tertiary)' }}>
                  <Bell size={28} style={{ margin: '0 auto 10px', opacity: 0.25 }} />
                  <p style={{ fontSize: 13, fontWeight: 500 }}>No activity yet</p>
                  <p style={{ fontSize: 11, marginTop: 4 }}>Events will appear here as you work</p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {activities.map((activity: Activity, i: number) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: i * 0.02, duration: 0.18 }}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '10px 18px',
                        borderBottom: '1px solid var(--c-border)',
                      }}
                    >
                      {/* Icon */}
                      <div style={{
                        width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                        background: `${ACTIVITY_COLORS[activity.type]}15`,
                        color: ACTIVITY_COLORS[activity.type],
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginTop: 1,
                      }}>
                        {ACTIVITY_ICONS[activity.type]}
                      </div>

                      {/* Text */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--c-text)', lineHeight: 1.4 }}>
                          {activity.message}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--c-text-tertiary)', marginTop: 3 }}>
                          {timeAgo(activity.timestamp)}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '10px 18px', borderTop: '1px solid var(--c-border)', flexShrink: 0 }}>
              <p style={{ fontSize: 10, color: 'var(--c-text-tertiary)', textAlign: 'center' }}>
                Session activity only — not persisted across page reloads
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
