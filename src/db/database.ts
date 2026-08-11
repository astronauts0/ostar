// ─── Types ─────────────────────────────────────────────────────────────────

export type ItemCategory = 'Device' | 'Part' | 'Accessory' | 'Refurb'
export type Grade = 'A' | 'B' | 'C' | 'Refurb'
export type TicketStatus = 'Intake' | 'In Repair' | 'Ready' | 'Completed'
export type PaymentMethod = 'Cash' | 'Card' | 'Split'
export type CosmeticCondition = 'Mint' | 'Good' | 'Fair' | 'Poor'
export type FunctionalGrade = 'Full' | 'Partial' | 'BSOD'

export interface InventoryItem {
  id?: string
  sku: string
  imei?: string
  name: string
  brand: string
  model: string
  category: ItemCategory
  grade: Grade
  qty: number
  lowStockThreshold: number
  costPrice: number
  sellPrice: number
  createdAt: Date
}

export interface RepairTicket {
  id?: string
  ticketNumber: string
  customerName: string
  customerPhone: string
  deviceModel: string
  deviceBrand: string
  issue: string[]
  notes?: string
  voiceNoteBlob?: ArrayBuffer
  voiceNoteMimeType?: string
  status: TicketStatus
  technicianName?: string
  estimatedCost?: number
  order?: number
  createdAt: Date
  updatedAt: Date
}

export interface Transaction {
  id?: string
  receiptNumber: string
  items: Array<{
    inventoryId: string
    name: string
    qty: number
    unitPrice: number
    subtotal: number
  }>
  subtotal: number
  discount: number
  tax: number
  total: number
  paymentMethod: PaymentMethod
  cashTendered?: number
  cardAmount?: number
  change?: number
  /** Repair ticket linkage — set when this sale originated from a ticket charge */
  linkedTicketId?: string
  linkedTicketNumber?: string
  voided?: boolean
  voidedAt?: Date
  createdAt: Date
}

export interface CashSession {
  id?: string
  date: string
  openingCash: number
  closingCash?: number
  notes?: string
  createdAt: Date
}

export interface BuybackRecord {
  id?: string
  deviceModel: string
  brand: string
  cosmeticCondition: CosmeticCondition
  functionalGrade: FunctionalGrade
  offerPrice: number
  pushedToInventory: boolean
  createdAt: Date
}

export interface StaffMember {
  id?: string
  name: string
  role: 'Technician' | 'Manager' | 'Sales'
  colorTag: string
  active: boolean
  joinedAt: Date
}

// ─── API Wrapper (Replacing Dexie) ───────────────────────────────────────────

class ApiTable<T> {
  private _limit?: number;
  private _orderBy?: keyof T;
  private _reverse?: boolean;
  private _where?: { field: keyof T, op: string, val: any };

  constructor(private endpoint: string) {}

  limit(count: number): this {
    this._limit = count;
    return this;
  }
  
  orderBy(field: keyof T): this {
    this._orderBy = field;
    return this;
  }
  
  reverse(): this {
    this._reverse = true;
    return this;
  }
  
  where(field: keyof T): { equals: (val: any) => ApiTable<T>; anyOf: (vals: any[]) => ApiTable<T>; above: (val: any) => ApiTable<T> } {
    return {
      equals: (val: any) => {
        this._where = { field, op: 'equals', val }
        return this;
      },
      anyOf: (vals: any[]) => {
        this._where = { field, op: 'anyOf', val: vals.join(',') }
        return this;
      },
      above: (val: any) => {
        this._where = { field, op: 'above', val }
        return this;
      }
    }
  }
  
  async first(): Promise<T | undefined> {
    this._limit = 1;
    const res = await this.toArray();
    return res[0];
  }

  async count(): Promise<number> {
    const data = await this.toArray();
    return data.length;
  }
  
  async clear(): Promise<void> {
    await fetch(this.endpoint, { method: 'DELETE' })
  }
  
  async bulkAdd(items: any[]): Promise<void> {
    await Promise.all(items.map(item => this.add(item)))
  }

  async bulkPut(items: any[]): Promise<void> {
    await fetch(this.endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items),
    })
  }

  async toArray(): Promise<T[]> {
    let url = this.endpoint
    let params = new URLSearchParams()
    if (this._limit) params.set('limit', this._limit.toString())
    if (this._orderBy) params.set('orderBy', String(this._orderBy))
    if (this._reverse) params.set('reverse', 'true')
    if (this._where) {
      params.set('whereField', String(this._where.field))
      params.set('whereOp', this._where.op)
      params.set('whereVal', this._where.val)
    }
    const q = params.toString()
    if (q) url += `?${q}`
    
    // reset
    this._limit = undefined;
    this._orderBy = undefined;
    this._reverse = undefined;
    this._where = undefined;

    const res = await fetch(url)
    if (!res.ok) return []
    const data = await res.json()
    // Convert string dates back to Date objects to maintain compatibility
    return data.map((item: any) => {
      const parsed = { ...item };
      if (parsed.createdAt) parsed.createdAt = new Date(parsed.createdAt);
      if (parsed.updatedAt) parsed.updatedAt = new Date(parsed.updatedAt);
      if (parsed.voidedAt) parsed.voidedAt = new Date(parsed.voidedAt);
      if (parsed.joinedAt) parsed.joinedAt = new Date(parsed.joinedAt);
      return parsed;
    }) as T[]
  }

  async add(item: Omit<T, 'id'>): Promise<string> {
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    })
    const data = await res.json()
    return data.id
  }

  async put(item: T): Promise<void> {
    const id = (item as any).id
    await fetch(`${this.endpoint}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    })
  }

  async update(id: string | number, changes: Partial<T>): Promise<void> {
    await fetch(`${this.endpoint}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    })
  }

  async delete(id: string | number): Promise<void> {
    await fetch(`${this.endpoint}/${id}`, {
      method: 'DELETE',
    })
  }

  async get(id: string | number): Promise<T | undefined> {
    const res = await fetch(`${this.endpoint}/${id}`)
    if (!res.ok) return undefined
    const item = await res.json()
    if (item.createdAt) item.createdAt = new Date(item.createdAt);
    if (item.updatedAt) item.updatedAt = new Date(item.updatedAt);
    if (item.voidedAt) item.voidedAt = new Date(item.voidedAt);
    if (item.joinedAt) item.joinedAt = new Date(item.joinedAt);
    return item as T
  }
}

export const db = {
  inventory: new ApiTable<InventoryItem>('/api/inventory'),
  tickets: new ApiTable<RepairTicket>('/api/tickets'),
  transactions: new ApiTable<Transaction>('/api/transactions'),
  cashSessions: new ApiTable<CashSession>('/api/cash-sessions'),
  buybackRecords: new ApiTable<BuybackRecord>('/api/buybacks'),
  staff: new ApiTable<StaffMember>('/api/staff'),
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export async function measureLatency(): Promise<number> {
  const start = performance.now()
  await db.inventory.limit(1).toArray()
  return parseFloat((performance.now() - start).toFixed(2))
}
