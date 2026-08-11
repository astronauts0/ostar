import React, { useState, useEffect } from 'react'
import { db, type StaffMember, type RepairTicket } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { UserCog, Wrench, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { StickyNote } from '../../ui/StickyNote'

export function StaffManagement() {
  const [loading, setLoading] = useState(true)
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [tickets, setTickets] = useState<RepairTicket[]>([])
  const { setTechnicians } = useStore()

  // Add Staff Modal State
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState<'Technician' | 'Manager' | 'Sales'>('Technician')
  const [newColor, setNewColor] = useState('#3B82F6')
  
  useEffect(() => {
    async function load() {
      const s = await db.staff.toArray()
      const t = await db.tickets.toArray()
      
      setStaff(s)
      setTickets(t)
      
      // Update global store for Kanban board
      setTechnicians(s.filter(st => st.active && st.role === 'Technician').map(st => st.name))
      
      setLoading(false)
    }
    load()
  }, [setTechnicians])

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    
    const newStaff = {
      name: newName.trim(),
      role: newRole,
      colorTag: newColor,
      active: true,
      joinedAt: new Date()
    }
    
    const id = await db.staff.add(newStaff)
    const updatedStaff = [...staff, { ...newStaff, id } as StaffMember]
    setStaff(updatedStaff)
    
    if (newRole === 'Technician') {
      setTechnicians(updatedStaff.filter(st => st.active && st.role === 'Technician').map(st => st.name))
    }
    
    setIsAddOpen(false)
    setNewName('')
    setNewRole('Technician')
    setNewColor('#3B82F6')
  }

  if (loading) return <div style={{ padding: 24 }}>Loading...</div>

  // Generate workload and metrics per technician
  const metrics = staff.map(st => {
    const techTickets = tickets.filter(t => t.technicianName === st.name)
    const openTickets = techTickets.filter(t => ['Intake', 'In Repair', 'Ready'].includes(t.status))
    const completedThisWeek = techTickets.filter(t => t.status === 'Completed' && (Date.now() - new Date(t.updatedAt).getTime()) < 7 * 24 * 60 * 60 * 1000)
    const totalRev = techTickets.filter(t => t.status === 'Completed').reduce((sum, t) => sum + (t.estimatedCost || 0), 0)
    
    let overdueCount = 0
    let resolutionTimes: number[] = []
    
    techTickets.forEach(t => {
      if (t.status === 'In Repair' && (Date.now() - new Date(t.updatedAt).getTime()) > 3 * 24 * 60 * 60 * 1000) {
        overdueCount++
      }
      if (t.status === 'Completed') {
        const delta = new Date(t.updatedAt).getTime() - new Date(t.createdAt).getTime()
        resolutionTimes.push(delta)
      }
    })
    
    const avgResMs = resolutionTimes.length > 0 ? resolutionTimes.reduce((a,b)=>a+b, 0) / resolutionTimes.length : 0
    const avgResHrs = avgResMs / (1000 * 60 * 60)

    return {
      ...st,
      openTickets: openTickets.length,
      completedThisWeek: completedThisWeek.length,
      totalRev,
      overdueCount,
      avgResHrs,
      tickets: openTickets
    }
  })

  return (
    <div style={{ padding: 24, height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.04em', display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserCog size={22} /> Staff & Team Management
            </h1>
            <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 4 }}>Workload, performance metrics, and roster</p>
          </div>
          <button className="btn btn-primary" onClick={() => setIsAddOpen(true)} style={{ fontSize: 13 }}>+ Add Staff Member</button>
        </div>

        {staff.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--c-surface)', borderRadius: 12, border: '1px dashed var(--c-border)' }}>
            <UserCog size={48} color="var(--c-text-tertiary)" style={{ marginBottom: 16 }} />
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Staff Members Found</h2>
            <p style={{ fontSize: 14, color: 'var(--c-text-secondary)', marginBottom: 20 }}>Your staff roster is currently empty. Add team members to track their workload and assign repairs.</p>
            <button className="btn btn-primary" onClick={() => setIsAddOpen(true)}>Add First Staff Member</button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {metrics.map(tech => (
            <div key={tech.id} className="card" style={{ padding: 20, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 4, background: tech.colorTag }} />
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800 }}>{tech.name}</h2>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--c-text-secondary)', background: 'var(--c-surface)', padding: '2px 8px', borderRadius: 99, marginTop: 4, display: 'inline-block' }}>{tech.role}</span>
                </div>
                {tech.overdueCount > 0 && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: '#DC2626', background: '#FEE2E2', padding: '4px 8px', borderRadius: 99 }}>
                    <AlertCircle size={14} /> {tech.overdueCount} Overdue
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div style={{ background: 'var(--c-surface)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginBottom: 4 }}>Open Tickets</div>
                  <div style={{ fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {tech.openTickets} <Wrench size={14} color="var(--c-text-tertiary)" />
                  </div>
                </div>
                <div style={{ background: 'var(--c-surface)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginBottom: 4 }}>Completed (7d)</div>
                  <div style={{ fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {tech.completedThisWeek} <CheckCircle2 size={14} color="#10B981" />
                  </div>
                </div>
                <div style={{ background: 'var(--c-surface)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginBottom: 4 }}>Avg Resolution</div>
                  <div style={{ fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {tech.avgResHrs > 0 ? `${tech.avgResHrs.toFixed(1)}h` : '-'} <Clock size={14} color="var(--c-text-tertiary)" />
                  </div>
                </div>
                <div style={{ background: 'var(--c-surface)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--c-text-secondary)', marginBottom: 4 }}>Revenue Authored</div>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>
                    ${tech.totalRev.toLocaleString()}
                  </div>
                </div>
              </div>

              {tech.openTickets > 0 && (
                <>
                  <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--c-text-secondary)', marginBottom: 8, borderTop: '1px solid var(--c-border)', paddingTop: 12 }}>Current Load</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {tech.tickets.slice(0, 3).map((t: any) => (
                      <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '6px 8px', background: 'var(--c-surface-2)', borderRadius: 6, border: '1px solid var(--c-border)' }}>
                        <span style={{ fontWeight: 600 }}>{t.ticketNumber}</span>
                        <span style={{ color: 'var(--c-text-secondary)' }}>{t.status}</span>
                      </div>
                    ))}
                    {tech.tickets.length > 3 && (
                      <div style={{ fontSize: 11, textAlign: 'center', color: 'var(--c-text-tertiary)', marginTop: 4 }}>+{tech.tickets.length - 3} more</div>
                    )}
                  </div>
                </>
              )}

            </div>
          ))}
        </div>
      </div>
      <StickyNote title="Staff & Workload" color="#E9D5FF">
        <div><strong>1. Real-time Boards:</strong> Staff performance metrics generated instantly from ticket history.</div>
        <div><strong>2. Smart Alerts:</strong> Highlights overdue repairs to help managers re-assign load.</div>
      </StickyNote>

      {isAddOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: 400, padding: 24, background: 'var(--c-bg)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>Add Staff Member</h2>
            <form onSubmit={handleAddStaff}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--c-text-secondary)' }}>Full Name</label>
                <input 
                  type="text" 
                  value={newName} 
                  onChange={e => setNewName(e.target.value)} 
                  autoFocus
                  placeholder="e.g. Alex Rivera"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-surface)', fontSize: 14 }}
                  required
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--c-text-secondary)' }}>Role</label>
                <select 
                  value={newRole} 
                  onChange={e => setNewRole(e.target.value as any)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--c-border)', background: 'var(--c-surface)', fontSize: 14 }}
                >
                  <option value="Technician">Technician</option>
                  <option value="Manager">Manager</option>
                  <option value="Sales">Sales Representative</option>
                </select>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--c-text-secondary)' }}>Profile Color</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  {['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#6366F1'].map(c => (
                    <div 
                      key={c}
                      onClick={() => setNewColor(c)}
                      style={{ width: 32, height: 32, borderRadius: '50%', background: c, cursor: 'pointer', border: newColor === c ? '2px solid var(--c-text)' : '2px solid transparent', padding: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: c }} />
                    </div>
                  ))}
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setIsAddOpen(false)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid var(--c-border)', background: 'transparent', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px' }}>Save Staff Member</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
