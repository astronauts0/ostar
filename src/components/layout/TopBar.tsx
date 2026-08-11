import React from 'react'
import { Search, Command, Bell } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { ActivityPanel } from '../ui/ActivityPanel'

export function TopBar() {
  const { latency, setCommandPaletteOpen, unreadActivityCount, activityPanelOpen, setActivityPanelOpen } = useStore()

  const handleSearchClick = () => setCommandPaletteOpen(true)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') setCommandPaletteOpen(true)
  }

  return (
    <>
      <header
        style={{
          height: 'var(--topbar-h)',
          borderBottom: '1px solid var(--c-border)',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          padding: '0 20px',
          gap: 16,
          flexShrink: 0,
          zIndex: 10,
        }}
      >
        {/* Latency Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: 99,
            flexShrink: 0,
          }}
        >
          <span className="latency-dot pulse-dot" />
          <span style={{ fontSize: 11, fontWeight: 500, color: '#15803D', whiteSpace: 'nowrap' }}>
            Local-First IndexedDB · {latency > 0 ? `${latency}ms` : '—'} Latency
          </span>
        </div>

        {/* Search Bar */}
        <div style={{ flex: 1, maxWidth: 480 }}>
          <button
            onClick={handleSearchClick}
            onKeyDown={handleKeyDown}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 12px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 8,
              cursor: 'text',
              color: 'var(--c-text-tertiary)',
              fontSize: 13,
              transition: 'border-color 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--c-border-strong)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--c-border)')}
          >
            <Search size={14} />
            <span style={{ flex: 1, textAlign: 'left' }}>Search tickets, inventory, customers…</span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                padding: '2px 6px',
                background: '#fff',
                border: '1px solid var(--c-border)',
                borderRadius: 5,
                fontSize: 11,
                color: 'var(--c-text-secondary)',
                fontWeight: 500,
              }}
            >
              <Command size={10} />
              <span>K</span>
            </div>
          </button>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto' }}>
          {/* Activity Bell */}
          <button
            id="activity-bell-btn"
            onClick={() => setActivityPanelOpen(!activityPanelOpen)}
            title="Activity feed"
            style={{
              position: 'relative',
              width: 32, height: 32,
              borderRadius: 8,
              border: '1px solid var(--c-border)',
              background: activityPanelOpen ? 'var(--c-surface)' : '#fff',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--c-text-secondary)',
              transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--c-surface)')}
            onMouseLeave={(e) => !activityPanelOpen && (e.currentTarget.style.background = '#fff')}
          >
            <Bell size={15} />
            {unreadActivityCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: '#EF4444', color: '#fff',
                fontSize: 9, fontWeight: 800,
                borderRadius: 99, minWidth: 16, height: 16,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 3px',
                border: '2px solid #fff',
                lineHeight: 1,
              }}>
                {unreadActivityCount > 9 ? '9+' : unreadActivityCount}
              </span>
            )}
          </button>

          {/* User Avatar */}
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: '#111827',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
              cursor: 'pointer',
            }}
            title="Store Manager"
          >
            SM
          </div>
        </div>
      </header>

      {/* Activity Slide-in Panel */}
      <ActivityPanel />
    </>
  )
}
