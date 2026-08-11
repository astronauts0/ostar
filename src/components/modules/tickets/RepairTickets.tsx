import React, { useState, useEffect, useCallback } from 'react'
import { Plus, Wrench } from 'lucide-react'
import { db, type RepairTicket, type TicketStatus } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { KanbanBoard } from './KanbanBoard'
import { TicketForm } from './TicketForm'
import { StickyNote } from '../../ui/StickyNote'

const STATUSES: TicketStatus[] = ['Intake', 'In Repair', 'Ready', 'Completed']

export function RepairTickets() {
  const [tickets, setTickets] = useState<RepairTicket[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingTicket, setEditingTicket] = useState<RepairTicket | null>(null)
  const { addToast, ticketRefreshKey, triggerTicketRefresh } = useStore()

  const loadTickets = useCallback(async () => {
    const all = await db.tickets.toArray()
    all.sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined) return a.order - b.order
      if (a.order !== undefined) return -1
      if (b.order !== undefined) return 1
      return b.createdAt.getTime() - a.createdAt.getTime()
    })
    setTickets(all)
  }, [])

  useEffect(() => { loadTickets() }, [loadTickets, ticketRefreshKey])

  // Listen for quick-assign events from KanbanBoard
  useEffect(() => {
    const handler = () => triggerTicketRefresh()
    window.addEventListener('ticket-assigned', handler)
    return () => window.removeEventListener('ticket-assigned', handler)
  }, [triggerTicketRefresh])

  const handleStatusChange = async (ticket: RepairTicket, newStatus: TicketStatus) => {
    await db.tickets.update(ticket.id!, { status: newStatus, updatedAt: new Date() })
    triggerTicketRefresh()
    addToast(`${ticket.ticketNumber} moved to ${newStatus}`, 'info')
  }

  const handleReorder = async (reorderedTickets: RepairTicket[]) => {
    const updates = []
    for (let index = 0; index < reorderedTickets.length; index++) {
      const t = reorderedTickets[index]
      const original = tickets.find(ot => ot.id === t.id)
      if (original && original.order !== index) {
        updates.push({ id: t.id, order: index })
      }
    }
    if (updates.length > 0) {
      await db.tickets.bulkPut(updates)
      triggerTicketRefresh()
    }
  }

  const handleFormClose = () => {
    setFormOpen(false)
    setEditingTicket(null)
  }

  const openEdit = (ticket: RepairTicket) => {
    setEditingTicket(ticket)
    setFormOpen(true)
  }

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = tickets.filter((t) => t.status === s).length
    return acc
  }, {} as Record<TicketStatus, number>)

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--c-border)',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wrench size={18} /> Repair Tickets
          </h1>
          <p style={{ fontSize: 12, color: 'var(--c-text-secondary)', marginTop: 2, display: 'flex', alignItems: 'center' }}>
            <span>{tickets.length} total · {counts['Intake']} intake · {counts['In Repair']} in repair · {counts['Ready']} ready</span>
            <span style={{ margin: '0 8px', color: 'var(--c-border)' }}>|</span>
            <span style={{ fontWeight: 600, color: '#3B82F6', display: 'flex', alignItems: 'center', gap: 4 }}>
              💡 Drag and drop tickets to update status
            </span>
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setFormOpen(true)}
        >
          <Plus size={14} /> New Ticket
        </button>
      </div>

      {/* Kanban Board */}
      <div style={{ flex: 1, overflow: 'auto', padding: '16px 20px' }}>
        <KanbanBoard
          tickets={tickets}
          onStatusChange={handleStatusChange}
          onReorder={handleReorder}
          onTicketClick={openEdit}
        />
      </div>

      {/* Ticket Form Modal */}
      <TicketForm
        open={formOpen}
        onClose={handleFormClose}
        editingTicket={editingTicket}
        onSaved={() => { triggerTicketRefresh(); handleFormClose() }}
      />
      <StickyNote title="Repair Workflow" color="#BAE6FD">
        <div><strong>1. Drag & Drop:</strong> You can smoothly drag any ticket and drop it into another column to instantly update its status.</div>
        <div><strong>2. Intake:</strong> Log new repair jobs with customer & device details.</div>
        <div><strong>3. In Repair:</strong> Move tickets here when a technician begins work.</div>
        <div><strong>4. Ready & Complete:</strong> Mark as 'Ready' for pickup, and 'Completed' once paid.</div>
      </StickyNote>
    </div>
  )
}
