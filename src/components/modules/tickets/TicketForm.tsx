import React, { useState, useEffect } from 'react'
import { Modal } from '../../ui/Modal'
import { db, type RepairTicket } from '../../../db/database'
import { useStore } from '../../../store/useStore'
import { VoiceRecorder } from './VoiceRecorder'
import { Mic, CreditCard } from 'lucide-react'
import { useRouter } from 'next/navigation'

const ISSUE_OPTIONS = [
  'Cracked Screen', 'Touch Not Working', 'Battery Drain', 'Not Charging',
  'Liquid Damage Indicator', 'Camera Not Working', 'Microphone Issue',
  'Speaker Damage', 'Volume Buttons Not Working', 'Face ID / Biometrics Failing',
  'Back Glass Cracked', 'Overheating', 'App Crashes', 'Software Issue',
  'Water Damage', 'No Power', 'Headphone Jack Issue', 'SIM Card Issue',
]

const BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus', 'Motorola', 'Other']
const DEVICES: Record<string, string[]> = {
  Apple: ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 12', 'iPhone SE'],
  Samsung: ['Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy A55', 'Galaxy A35'],
  Google: ['Pixel 8 Pro', 'Pixel 8', 'Pixel 7 Pro', 'Pixel 7'],
  OnePlus: ['OnePlus 12', 'OnePlus 12R', 'OnePlus 11'],
  Motorola: ['Moto G Power', 'Moto Edge 40'],
  Other: ['Other'],
}

interface TicketFormProps {
  open: boolean
  onClose: () => void
  editingTicket?: RepairTicket | null
  onSaved: () => void
}

export function TicketForm({ open, onClose, editingTicket, onSaved }: TicketFormProps) {
  const { addToast, addActivity, setPendingRepairCharge } = useStore()
  const router = useRouter()
  const isEdit = !!editingTicket
  const canCharge = isEdit && editingTicket?.status === 'Ready' && !!editingTicket?.estimatedCost


  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [brand, setBrand] = useState('Apple')
  const [deviceModel, setDeviceModel] = useState('')
  const [selectedIssues, setSelectedIssues] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [technicianName, setTechnicianName] = useState('')
  const [estimatedCost, setEstimatedCost] = useState('')
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null)
  const [voiceMimeType, setVoiceMimeType] = useState('')
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [technicians, setTechnicians] = useState<string[]>([])

  useEffect(() => {
    db.staff.toArray().then(staff => {
      setTechnicians(staff.filter(s => s.active).map(s => s.name))
    }).catch(console.error)
  }, [])

  // Populate form when editing
  useEffect(() => {
    if (editingTicket) {
      setCustomerName(editingTicket.customerName)
      setCustomerPhone(editingTicket.customerPhone)
      setBrand(editingTicket.deviceBrand)
      setDeviceModel(editingTicket.deviceModel)
      setSelectedIssues(editingTicket.issue)
      setNotes(editingTicket.notes || '')
      setTechnicianName(editingTicket.technicianName || '')
      setEstimatedCost(editingTicket.estimatedCost?.toString() || '')

      // Existing voice note
      if (editingTicket.voiceNoteBlob && editingTicket.voiceNoteMimeType) {
        try {
          const byteCharacters = atob(editingTicket.voiceNoteBlob)
          const byteNumbers = new Array(byteCharacters.length)
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i)
          }
          const byteArray = new Uint8Array(byteNumbers)
          const blob = new Blob([byteArray], { type: editingTicket.voiceNoteMimeType })
          setVoiceUrl(URL.createObjectURL(blob))
          setVoiceBlob(blob)
          setVoiceMimeType(editingTicket.voiceNoteMimeType)
        } catch (err) {
          console.error("Failed to decode voice note", err)
        }
      }
    } else {
      resetForm()
    }
  }, [editingTicket, open])

  const resetForm = () => {
    setCustomerName(''); setCustomerPhone(''); setBrand('Apple'); setDeviceModel('')
    setSelectedIssues([]); setNotes(''); setTechnicianName(''); setEstimatedCost('')
    setVoiceBlob(null); setVoiceMimeType(''); setVoiceUrl(null)
  }

  const toggleIssue = (issue: string) => {
    setSelectedIssues((prev) =>
      prev.includes(issue) ? prev.filter((i) => i !== issue) : [...prev, issue]
    )
  }

  const handleSave = async () => {
    if (!customerName || !deviceModel || selectedIssues.length === 0) {
      addToast('Please fill in customer name, device model, and at least one issue.', 'error')
      return
    }
    setSaving(true)

    try {
      let voiceNoteBlob: string | undefined
      if (voiceBlob) {
        voiceNoteBlob = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onloadend = () => {
            const result = reader.result as string
            const base64String = result.includes(',') ? result.split(',')[1] : result
            resolve(base64String)
          }
          reader.onerror = reject
          reader.readAsDataURL(voiceBlob)
        })
      }

      if (isEdit && editingTicket?.id) {
        await db.tickets.update(editingTicket.id, {
          customerName, customerPhone,
          deviceBrand: brand, deviceModel,
          issue: selectedIssues, notes,
          technicianName: technicianName || undefined,
          estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
          voiceNoteBlob: voiceNoteBlob,
          voiceNoteMimeType: voiceMimeType || undefined,
          updatedAt: new Date(),
        })
        addToast(`${editingTicket.ticketNumber} updated`, 'success')
      } else {
        const ticketNumber = `TKT-${Date.now().toString().slice(-4).padStart(4, '0')}`
        await db.tickets.add({
          ticketNumber,
          customerName, customerPhone,
          deviceBrand: brand, deviceModel,
          issue: selectedIssues, notes,
          technicianName: technicianName || undefined,
          estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
          voiceNoteBlob,
          voiceNoteMimeType: voiceMimeType || undefined,
          status: 'Intake',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        addToast(`Ticket created — ${customerName}'s ${deviceModel}`, 'success')
        addActivity(`New ticket: ${customerName}'s ${deviceModel}`, 'ticket')
      }
      onSaved()
    } catch {
      addToast('Failed to save ticket. Please try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const labelStyle: React.CSSProperties = {
    fontSize: 12, fontWeight: 600,
    color: 'var(--c-text-secondary)',
    display: 'block',
    marginBottom: 5,
  }

  const fieldStyle: React.CSSProperties = { marginBottom: 14 }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${editingTicket?.ticketNumber}` : 'New Repair Ticket'}
      subtitle={isEdit ? `${editingTicket?.customerName} · ${editingTicket?.deviceModel}` : 'Create a new intake ticket'}
      width={620}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        {/* Customer Name */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Customer Name *</label>
          <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="First Last" />
        </div>

        {/* Customer Phone */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Phone Number</label>
          <input className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="(555) 000-0000" />
        </div>

        {/* Brand */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Brand *</label>
          <select
            className="input"
            value={brand}
            onChange={(e) => { setBrand(e.target.value); setDeviceModel('') }}
            style={{ cursor: 'pointer' }}
          >
            {BRANDS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </div>

        {/* Device Model */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Device Model *</label>
          <select
            className="input"
            value={deviceModel}
            onChange={(e) => setDeviceModel(e.target.value)}
            style={{ cursor: 'pointer' }}
          >
            <option value="">Select model…</option>
            {(DEVICES[brand] || []).map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>

        {/* Technician */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Assign Technician</label>
          <select className="input" value={technicianName} onChange={(e) => setTechnicianName(e.target.value)} style={{ cursor: 'pointer' }}>
            <option value="">Unassigned</option>
            {technicians.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>

        {/* Estimated Cost */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Estimated Cost ($)</label>
          <input className="input" type="number" min={0} value={estimatedCost} onChange={(e) => setEstimatedCost(e.target.value)} placeholder="0.00" />
        </div>
      </div>

      {/* Issues */}
      <div style={fieldStyle}>
        <label style={labelStyle}>Issues * (select all that apply)</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {ISSUE_OPTIONS.map((issue) => (
            <button
              key={issue}
              onClick={() => toggleIssue(issue)}
              style={{
                padding: '4px 11px',
                borderRadius: 6,
                border: '1.5px solid',
                borderColor: selectedIssues.includes(issue) ? 'var(--c-text)' : 'var(--c-border)',
                background: selectedIssues.includes(issue) ? 'var(--c-text)' : '#fff',
                color: selectedIssues.includes(issue) ? '#fff' : 'var(--c-text)',
                fontSize: 11,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'var(--font)',
                transition: 'all 0.1s',
              }}
            >
              {issue}
            </button>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div style={fieldStyle}>
        <label style={labelStyle}>Notes</label>
        <textarea
          className="input"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Additional details about the device condition or customer notes…"
          rows={3}
          style={{ resize: 'vertical', fontFamily: 'var(--font)' }}
        />
      </div>

      {/* Voice Recorder */}
      <div style={{ ...fieldStyle, marginBottom: 20 }}>
        <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Mic size={12} /> Voice Note (optional)
        </label>
        <VoiceRecorder
          existingUrl={voiceUrl}
          onRecorded={(blob, mimeType, url) => {
            setVoiceBlob(blob)
            setVoiceMimeType(mimeType)
            setVoiceUrl(url)
          }}
          onCleared={() => {
            setVoiceBlob(null)
            setVoiceMimeType('')
            setVoiceUrl(null)
          }}
        />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, paddingTop: 16, borderTop: '1px solid var(--c-border)' }}>
        <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
        {canCharge && (
          <button
            className="btn btn-success"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            onClick={async () => {
              // Save any pending changes first
              await handleSave()
              // Inject repair charge into POS cart
              setPendingRepairCharge({
                ticketId: editingTicket!.id!,
                ticketNumber: editingTicket!.ticketNumber,
                customerName: editingTicket!.customerName,
                amount: editingTicket!.estimatedCost!,
              })
              addActivity(`Charging ${editingTicket!.ticketNumber} — $${editingTicket!.estimatedCost}`, 'ticket')
              onClose()
              router.push('/app/pos')
            }}
            disabled={saving}
          >
            <CreditCard size={13} /> Charge ${editingTicket?.estimatedCost}
          </button>
        )}
        <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Ticket'}
        </button>
      </div>
    </Modal>
  )
}

