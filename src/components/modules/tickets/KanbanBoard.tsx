import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Clock, User, Smartphone, GripVertical, MoreVertical } from 'lucide-react'
import { 
  DndContext, 
  useDroppable, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  defaultDropAnimationSideEffects
} from '@dnd-kit/core'
import type { DragStartEvent, DragEndEvent, DragOverEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { RepairTicket, TicketStatus } from '../../../db/database'
import { useStore } from '../../../store/useStore'

const LANES: { status: TicketStatus; color: string; bg: string; dotColor: string }[] = [
  { status: 'Intake',    color: '#6B7280', bg: '#F9FAFB', dotColor: '#9CA3AF' },
  { status: 'In Repair', color: '#D97706', bg: '#FFFBEB', dotColor: '#F59E0B' },
  { status: 'Ready',     color: '#059669', bg: '#F0FDF4', dotColor: '#10B981' },
  { status: 'Completed', color: '#374151', bg: '#F3F4F6', dotColor: '#6B7280' },
]

const ALL_STATUSES = LANES.map(l => l.status)

interface KanbanBoardProps {
  tickets: RepairTicket[]
  onStatusChange: (ticket: RepairTicket, newStatus: TicketStatus) => void
  onTicketClick: (ticket: RepairTicket) => void
  onReorder?: (tickets: RepairTicket[]) => void
}

export function KanbanBoard({ tickets, onStatusChange, onTicketClick, onReorder }: KanbanBoardProps) {
  const [localTickets, setLocalTickets] = useState<RepairTicket[]>([])
  const [activeTicket, setActiveTicket] = useState<RepairTicket | null>(null)

  // Use a ref to guarantee the latest state in DND event callbacks
  const localTicketsRef = useRef(localTickets)
  localTicketsRef.current = localTickets

  useEffect(() => {
    setLocalTickets(prev => {
      const prevOrder = prev.map(t => t.id)
      const newTickets = [...tickets]
      return newTickets.sort((a, b) => {
        const aIdx = prevOrder.indexOf(a.id)
        const bIdx = prevOrder.indexOf(b.id)
        if (aIdx === -1 && bIdx === -1) return 0
        if (aIdx === -1) return 1
        if (bIdx === -1) return -1
        return aIdx - bIdx
      })
    })
  }, [tickets])

  const sensors = useSensors(
    useSensor(PointerSensor, { 
      activationConstraint: { distance: 5 }
    }),
    useSensor(KeyboardSensor)
  )

  const handleDragStart = (e: DragStartEvent) => {
    const ticket = localTicketsRef.current.find((t) => t.id === e.active.id)
    if (ticket) setActiveTicket(ticket)
  }

  const handleDragOver = (e: DragOverEvent) => {
    const { active, over } = e
    if (!over) return

    const activeId = active.id
    const overId = over.id
    if (activeId === overId) return

    const isActiveTicket = active.data.current?.type === 'Ticket'
    const isOverTicket = over.data.current?.type === 'Ticket'
    const isOverLane = over.data.current?.type === 'Lane'

    if (!isActiveTicket) return

    if (isActiveTicket && isOverTicket) {
      setLocalTickets((prev) => {
        const activeIndex = prev.findIndex((t) => t.id === activeId)
        const overIndex = prev.findIndex((t) => t.id === overId)
        
        if (prev[activeIndex].status !== prev[overIndex].status) {
          const newTickets = [...prev]
          newTickets[activeIndex] = { ...newTickets[activeIndex], status: prev[overIndex].status }
          return arrayMove(newTickets, activeIndex, overIndex)
        }
        
        return arrayMove(prev, activeIndex, overIndex)
      })
    }
    
    if (isActiveTicket && isOverLane) {
      setLocalTickets((prev) => {
        const activeIndex = prev.findIndex((t) => t.id === activeId)
        const overStatus = overId as TicketStatus
        
        if (prev[activeIndex].status !== overStatus) {
          const newTickets = [...prev]
          newTickets[activeIndex] = { ...newTickets[activeIndex], status: overStatus }
          return arrayMove(newTickets, activeIndex, newTickets.length - 1)
        }
        return prev
      })
    }
  }

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveTicket(null)
    const { active } = e

    const ticket = localTicketsRef.current.find(t => t.id === active.id)
    const originalTicket = tickets.find(t => t.id === active.id)

    if (ticket && originalTicket && ticket.status !== originalTicket.status) {
      onStatusChange(originalTicket, ticket.status)
    }

    if (onReorder) {
      onReorder(localTicketsRef.current)
    }
  }

  const dropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }),
  }

  return (
    <DndContext 
      sensors={sensors} 
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div style={{ display: 'flex', gap: 12, height: '100%', minWidth: 'max-content' }}>
        {LANES.map((lane) => {
          const laneTickets = localTickets.filter((t) => t.status === lane.status)
          return (
            <KanbanLane 
              key={lane.status} 
              lane={lane} 
              tickets={laneTickets} 
              allStatuses={ALL_STATUSES}
              onStatusChange={onStatusChange}
              onTicketClick={onTicketClick}
            />
          )
        })}
      </div>

      <DragOverlay dropAnimation={dropAnimation}>
        {activeTicket ? (
          <TicketCard
            ticket={activeTicket}
            index={0}
            lane={LANES.find(l => l.status === activeTicket.status)!}
            allStatuses={LANES.map(l => l.status)}
            onStatusChange={onStatusChange}
            onTicketClick={onTicketClick}
            isOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

interface KanbanLaneProps {
  lane: typeof LANES[0]
  tickets: RepairTicket[]
  allStatuses: TicketStatus[]
  onStatusChange: (ticket: RepairTicket, newStatus: TicketStatus) => void
  onTicketClick: (ticket: RepairTicket) => void
}

const KanbanLane = React.memo(function KanbanLane({ lane, tickets, allStatuses, onStatusChange, onTicketClick }: KanbanLaneProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: lane.status,
    data: { type: 'Lane', lane }
  })

  return (
    <div
      ref={setNodeRef}
      className="kanban-lane"
      style={{ 
        minWidth: 250, 
        maxWidth: 280,
        backgroundColor: isOver ? `${lane.bg}dd` : undefined,
        transition: 'background-color 0.2s ease',
        boxShadow: isOver ? `0 0 0 2px ${lane.dotColor}80` : undefined,
      }}
    >
      {/* Lane Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          background: lane.bg,
          border: `1px solid ${lane.dotColor}30`,
          borderRadius: 8,
          marginBottom: 4,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: lane.dotColor,
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: 12, fontWeight: 700, color: lane.color }}>
            {lane.status}
          </span>
        </div>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: lane.color,
            background: '#fff',
            width: 20,
            height: 20,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {tickets.length}
        </span>
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 150 }}>
        <SortableContext items={tickets.map(t => t.id!)} strategy={verticalListSortingStrategy}>
          {tickets.map((ticket, i) => (
            <SortableTicketCard
              key={ticket.id}
              ticket={ticket}
              index={i}
              lane={lane}
              allStatuses={allStatuses}
              onStatusChange={onStatusChange}
              onTicketClick={onTicketClick}
            />
          ))}
        </SortableContext>
        {tickets.length === 0 && (
          <div
            style={{
              border: '1.5px dashed var(--c-border)',
              borderRadius: 9,
              padding: '24px 12px',
              textAlign: 'center',
              color: 'var(--c-text-tertiary)',
              fontSize: 12,
            }}
          >
            Drop tickets here
          </div>
        )}
      </div>
    </div>
  )
})

interface TicketCardProps {
  ticket: RepairTicket
  index: number
  lane: typeof LANES[0]
  allStatuses: TicketStatus[]
  onStatusChange: (ticket: RepairTicket, newStatus: TicketStatus) => void
  onTicketClick: (ticket: RepairTicket) => void
  isOverlay?: boolean
  isDragging?: boolean
}

const SortableTicketCard = React.memo(function SortableTicketCard(props: TicketCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.ticket.id!,
    data: { type: 'Ticket', ticket: props.ticket }
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  if (isDragging) {
    return (
      <div ref={setNodeRef} style={{ ...style, opacity: 0.3 }}>
        <TicketCard {...props} isDragging />
      </div>
    )
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TicketCard {...props} />
    </div>
  )
})



function getAgeInfo(updatedAt: Date, status: string): { label: string; color: string; dotColor: string } {
  const d = typeof updatedAt === 'string' ? new Date(updatedAt) : updatedAt
  const hoursInStatus = (Date.now() - d.getTime()) / 3600000
  if (status === 'Completed') return { label: '', color: 'var(--c-text-tertiary)', dotColor: '#9CA3AF' }
  if (hoursInStatus < 24) return { label: 'Today', color: '#10B981', dotColor: '#10B981' }
  if (hoursInStatus < 72) return { label: `${Math.floor(hoursInStatus / 24)}d`, color: '#F59E0B', dotColor: '#F59E0B' }
  return { label: `${Math.floor(hoursInStatus / 24)}d`, color: '#EF4444', dotColor: '#EF4444' }
}

const TicketCard = React.memo(function TicketCard({ ticket, index, lane, allStatuses, onStatusChange, onTicketClick, isOverlay, isDragging }: TicketCardProps) {
  const currentIdx = allStatuses.indexOf(ticket.status)
  const nextStatus = currentIdx < allStatuses.length - 1 ? allStatuses[currentIdx + 1] : null
  const [assignOpen, setAssignOpen] = useState(false)
  const assignRef = useRef<HTMLDivElement>(null)
  const addActivity = useStore(state => state.addActivity)
  const technicians = useStore(state => state.technicians)

  useEffect(() => {
    if (!assignOpen) return
    const handler = (e: MouseEvent) => {
      if (assignRef.current && !assignRef.current.contains(e.target as Node)) setAssignOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [assignOpen])

  const timeAgo = (date: Date) => {
    const d = typeof date === 'string' ? new Date(date) : date
    const diffMs = Date.now() - d.getTime()
    const diffH = Math.floor(diffMs / 3600000)
    if (diffH < 1) return 'Just now'
    if (diffH < 24) return `${diffH}h ago`
    return `${Math.floor(diffH / 24)}d ago`
  }

  const ageInfo = getAgeInfo(ticket.updatedAt, ticket.status)
  const techInitials = ticket.technicianName
    ? ticket.technicianName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : null

  return (
    <motion.div
      initial={isOverlay ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: isOverlay ? 0 : index * 0.04, duration: 0.2 }}
      className="kanban-card"
      onClick={() => onTicketClick(ticket)}
      style={{
        cursor: isDragging ? 'grabbing' : 'grab',
        boxShadow: isOverlay ? '0 12px 24px rgba(0,0,0,0.15)' : undefined,
        transform: isOverlay ? 'rotate(-2deg)' : undefined,
      }}
    >
      {/* Top row: ticket # + age indicator + actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--c-text-secondary)', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: 4 }}>
          <GripVertical size={12} color="var(--c-text-tertiary)" />
          {ticket.ticketNumber}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {/* Aging dot */}
          {ticket.status !== 'Completed' && (
            <span
              title={`In ${ticket.status} for ${ageInfo.label}`}
              style={{
                fontSize: 9, fontWeight: 700,
                color: ageInfo.color,
                background: `${ageInfo.color}18`,
                padding: '1px 5px',
                borderRadius: 4,
                display: 'flex', alignItems: 'center', gap: 3,
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: ageInfo.dotColor, display: 'inline-block' }} />
              {ageInfo.label}
            </span>
          )}
          {ticket.voiceNoteBlob && (
            <span style={{ fontSize: 9, background: '#EDE9FE', color: '#7C3AED', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>🎙</span>
          )}
          {/* Quick-assign menu */}
          <div ref={assignRef} style={{ position: 'relative' }}>
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setAssignOpen(v => !v) }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-tertiary)', padding: '0 2px', display: 'flex', alignItems: 'center' }}
              title="Quick assign"
            >
              <MoreVertical size={12} />
            </button>
            <AnimatePresence>
              {assignOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -4 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: 'absolute', top: '100%', right: 0, zIndex: 100,
                    background: '#fff', border: '1px solid var(--c-border)',
                    borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                    minWidth: 160, overflow: 'hidden', marginTop: 4,
                  }}
                >
                  <div style={{ padding: '8px 10px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--c-text-secondary)', borderBottom: '1px solid var(--c-border)' }}>
                    Assign Technician
                  </div>
                  {['Unassigned', ...technicians].map(tech => (
                    <button
                      key={tech}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={async (e) => {
                        e.stopPropagation()
                        const { db } = await import('../../../db/database')
                        await db.tickets.update(ticket.id!, {
                          technicianName: tech === 'Unassigned' ? undefined : tech,
                          updatedAt: new Date(),
                        })
                        addActivity(`${ticket.ticketNumber} assigned to ${tech}`, 'ticket')
                        setAssignOpen(false)
                        // Force a re-render via a small hack: emit custom event
                        window.dispatchEvent(new Event('ticket-assigned'))
                      }}
                      style={{
                        width: '100%', padding: '8px 12px', textAlign: 'left',
                        background: ticket.technicianName === tech || (tech === 'Unassigned' && !ticket.technicianName) ? 'var(--c-surface)' : 'none',
                        border: 'none', cursor: 'pointer', fontSize: 12,
                        fontFamily: 'var(--font)', fontWeight: ticket.technicianName === tech ? 700 : 400,
                        color: 'var(--c-text)',
                        borderBottom: '1px solid var(--c-border)',
                      }}
                    >
                      {tech}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Customer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
        <User size={11} color="var(--c-text-secondary)" />
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text)', flex: 1 }}>{ticket.customerName}</span>
        {/* Technician avatar */}
        {techInitials && (
          <span
            title={ticket.technicianName}
            style={{
              fontSize: 9, fontWeight: 800,
              background: '#111827', color: '#fff',
              borderRadius: '50%', width: 18, height: 18,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {techInitials}
          </span>
        )}
      </div>

      {/* Device */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8 }}>
        <Smartphone size={11} color="var(--c-text-secondary)" />
        <span style={{ fontSize: 11, color: 'var(--c-text-secondary)' }}>{ticket.deviceBrand} {ticket.deviceModel}</span>
      </div>

      {/* Issues */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
        {ticket.issue.slice(0, 2).map((iss) => (
          <span
            key={iss}
            style={{
              fontSize: 10, fontWeight: 600,
              background: `${lane.dotColor}18`,
              color: lane.color,
              padding: '2px 7px', borderRadius: 4,
            }}
          >
            {iss}
          </span>
        ))}
        {ticket.issue.length > 2 && (
          <span style={{ fontSize: 10, color: 'var(--c-text-tertiary)' }}>+{ticket.issue.length - 2}</span>
        )}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Clock size={10} color={ageInfo.color} />
          <span style={{ fontSize: 10, color: ageInfo.color, fontWeight: ticket.status !== 'Completed' ? 600 : 400 }}>
            {timeAgo(ticket.createdAt)}
          </span>
        </div>

        {nextStatus && (
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onStatusChange(ticket, nextStatus) }}
            style={{
              display: 'flex', alignItems: 'center', gap: 3,
              fontSize: 10, fontWeight: 600,
              color: lane.color,
              background: `${lane.dotColor}18`,
              border: 'none', borderRadius: 4,
              padding: '3px 7px', cursor: 'pointer',
              fontFamily: 'var(--font)', transition: 'opacity 0.1s',
            }}
          >
            Move <ChevronRight size={10} />
          </button>
        )}
      </div>

      {ticket.estimatedCost != null && (
        <div style={{ marginTop: 8, fontSize: 11, color: 'var(--c-text-secondary)', borderTop: '1px solid var(--c-border)', paddingTop: 6, display: 'flex', justifyContent: 'space-between' }}>
          <span>Estimate</span>
          <span style={{ fontWeight: 700, color: 'var(--c-text)' }}>${ticket.estimatedCost}</span>
        </div>
      )}
    </motion.div>
  )
})
