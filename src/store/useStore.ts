import { create } from 'zustand'

export type Module = 'pos' | 'tickets' | 'inventory' | 'buyback' | 'cashdrawer' | 'analytics' | 'dashboard' | 'customers' | 'shift' | 'staff'

export interface CartItem {
  inventoryId: string
  name: string
  unitPrice: number
  qty: number
  maxQty: number
  /** Marks this as a repair-charge line item (not from inventory) */
  isRepairCharge?: boolean
}

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
  exiting?: boolean
}

export type ActivityType = 'sale' | 'ticket' | 'inventory' | 'buyback' | 'cashdrawer' | 'void'

export interface Activity {
  id: string
  message: string
  type: ActivityType
  timestamp: Date
}

export interface PendingRepairCharge {
  ticketId: string
  ticketNumber: string
  customerName: string
  amount: number
}

interface AppState {
  // Cart
  cart: CartItem[]
  addToCart: (item: CartItem) => void
  updateCartQty: (inventoryId: string, qty: number) => void
  removeFromCart: (inventoryId: string) => void
  clearCart: () => void
  cartDiscount: number
  setCartDiscount: (d: number) => void

  // Repair → POS bridge
  pendingRepairCharge: PendingRepairCharge | null
  setPendingRepairCharge: (charge: PendingRepairCharge | null) => void

  // Toasts
  toasts: Toast[]
  addToast: (message: string, type?: Toast['type']) => void
  removeToast: (id: string) => void

  // Latency
  latency: number
  setLatency: (ms: number) => void

  // Search / Command Palette
  searchQuery: string
  setSearchQuery: (q: string) => void
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void

  // Ticket refresh trigger
  ticketRefreshKey: number
  triggerTicketRefresh: () => void

  // Inventory refresh trigger
  inventoryRefreshKey: number
  triggerInventoryRefresh: () => void

  // Low stock count (for sidebar badge)
  lowStockCount: number
  setLowStockCount: (n: number) => void

  // Activity feed (in-memory, session-only)
  activities: Activity[]
  addActivity: (message: string, type: ActivityType) => void
  clearActivities: () => void
  activityPanelOpen: boolean
  setActivityPanelOpen: (open: boolean) => void
  unreadActivityCount: number
  markActivitiesRead: () => void

  // Staff (Technicians)
  technicians: string[]
  setTechnicians: (names: string[]) => void
}

export const useStore = create<AppState>((set, get) => ({
  // Cart
  cart: [],
  addToCart: (item) => {
    const { cart } = get()
    // Repair charges are unique by name — don't merge
    if (item.isRepairCharge) {
      set({ cart: [...cart, item] })
      return
    }
    const existing = cart.find((c) => c.inventoryId === item.inventoryId)
    if (existing) {
      set({
        cart: cart.map((c) =>
          c.inventoryId === item.inventoryId
            ? { ...c, qty: Math.min(c.qty + 1, c.maxQty) }
            : c
        ),
      })
    } else {
      set({ cart: [...cart, { ...item, qty: 1 }] })
    }
  },
  updateCartQty: (inventoryId, qty) =>
    set((s) => ({
      cart: qty <= 0
        ? s.cart.filter((c) => c.inventoryId !== inventoryId)
        : s.cart.map((c) => c.inventoryId === inventoryId ? { ...c, qty } : c),
    })),
  removeFromCart: (inventoryId) =>
    set((s) => ({ cart: s.cart.filter((c) => c.inventoryId !== inventoryId) })),
  clearCart: () => set({ cart: [], cartDiscount: 0 }),
  cartDiscount: 0,
  setCartDiscount: (d) => set({ cartDiscount: d }),

  // Repair → POS bridge
  pendingRepairCharge: null,
  setPendingRepairCharge: (charge) => set({ pendingRepairCharge: charge }),

  // Toasts
  toasts: [],
  addToast: (message, type = 'success') => {
    const id = Math.random().toString(36).slice(2)
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }))
    setTimeout(() => {
      set((s) => ({
        toasts: s.toasts.map((t) => t.id === id ? { ...t, exiting: true } : t),
      }))
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
      }, 300)
    }, 3200)
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  // Latency
  latency: 0,
  setLatency: (ms) => set({ latency: ms }),

  // Search
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  // Refresh triggers
  ticketRefreshKey: 0,
  triggerTicketRefresh: () => set((s) => ({ ticketRefreshKey: s.ticketRefreshKey + 1 })),
  inventoryRefreshKey: 0,
  triggerInventoryRefresh: () => set((s) => ({ inventoryRefreshKey: s.inventoryRefreshKey + 1 })),

  // Low stock count
  lowStockCount: 0,
  setLowStockCount: (n) => set({ lowStockCount: n }),

  // Activity feed
  activities: [],
  addActivity: (message, type) => {
    const id = Math.random().toString(36).slice(2)
    const activity: Activity = { id, message, type, timestamp: new Date() }
    set((s) => ({
      activities: [activity, ...s.activities].slice(0, 50), // keep latest 50
      unreadActivityCount: s.activityPanelOpen ? 0 : s.unreadActivityCount + 1,
    }))
  },
  clearActivities: () => set({ activities: [], unreadActivityCount: 0 }),
  activityPanelOpen: false,
  setActivityPanelOpen: (open) =>
    set({ activityPanelOpen: open, unreadActivityCount: open ? 0 : get().unreadActivityCount }),
  unreadActivityCount: 0,
  markActivitiesRead: () => set({ unreadActivityCount: 0 }),

  // Staff (Technicians)
  technicians: [],
  setTechnicians: (names) => set({ technicians: names }),
}))
