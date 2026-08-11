import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { useStore } from '../../store/useStore'

const icons = {
  success: <CheckCircle2 size={15} color="#10B981" />,
  error:   <AlertCircle size={15} color="#EF4444" />,
  info:    <Info size={15} color="#3B82F6" />,
}

const borderColors = {
  success: '#10B981',
  error: '#EF4444',
  info: '#3B82F6',
}

export function ToastProvider() {
  const { toasts, removeToast } = useStore()

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        maxWidth: 360,
        width: '100%',
        pointerEvents: 'none',
      }}
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            style={{
              background: '#fff',
              border: '1px solid var(--c-border)',
              borderLeft: `3px solid ${borderColors[toast.type]}`,
              borderRadius: 10,
              padding: '11px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 8px 24px rgba(0,0,0,0.10)',
              pointerEvents: 'auto',
              cursor: 'default',
            }}
          >
            {icons[toast.type]}
            <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: 'var(--c-text)' }}>
              {toast.message}
            </span>
            <button
              onClick={() => removeToast(toast.id)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 2,
                color: 'var(--c-text-tertiary)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <X size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
