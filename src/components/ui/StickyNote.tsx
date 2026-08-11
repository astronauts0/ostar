import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HelpCircle, X, Info } from 'lucide-react'

interface StickyNoteProps {
  title: string
  color: string
  children: React.ReactNode
  offsetRight?: number
}

export function StickyNote({ title, color, children, offsetRight = 32 }: StickyNoteProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <motion.div 
      initial={false}
      animate={{ right: offsetRight }}
      transition={{ type: 'spring', damping: 22, stiffness: 250 }}
      style={{ position: 'fixed', bottom: 32, zIndex: 999 }}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20, rotate: -2 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20, rotate: 2 }}
            transition={{ type: 'spring', damping: 22, stiffness: 250 }}
            style={{
              position: 'absolute',
              bottom: 64,
              right: 0,
              width: 320,
              background: color,
              padding: '24px',
              borderRadius: '2px 16px 16px 16px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              color: '#111827',
              transformOrigin: 'bottom right',
            }}
          >
            {/* Folded corner effect */}
            <div style={{
              position: 'absolute',
              top: 0, left: 0,
              width: 0, height: 0,
              borderBottom: '20px solid rgba(0,0,0,0.15)',
              borderLeft: '20px solid transparent',
            }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8, letterSpacing: '-0.02em' }}>
                <Info size={18} /> {title}
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'rgba(0,0,0,0.6)', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.6, color: 'rgba(0,0,0,0.85)', fontWeight: 500, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: color,
          border: 'none',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: '#111827',
          position: 'absolute',
          bottom: 0,
          right: 0
        }}
        title="Page Instructions"
      >
        {isOpen ? <X size={26} /> : <HelpCircle size={26} />}
      </motion.button>
    </motion.div>
  )
}
