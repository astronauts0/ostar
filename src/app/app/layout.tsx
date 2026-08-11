"use client";

import React, { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

// removed seed import
import { useLatency } from '../../hooks/useLatency';

import { Sidebar } from '../../components/layout/Sidebar';
import { TopBar } from '../../components/layout/TopBar';
import { ToastProvider } from '../../components/layout/ToastProvider';
import { CommandPalette } from '../../components/ui/CommandPalette';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Boot: then measure latency
  useEffect(() => {
    // seedDatabase().catch(console.error);
  }, []);

  useLatency();

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <TopBar />

      {/* Body */}
      <div className="app-body">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Module Area */}
        <main className="main-content">
          <AnimatePresence mode="wait">
            <div key={pathname} style={{ height: '100%' }}>
              {children}
            </div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      <ToastProvider />
    </div>
  );
}
