import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase, InventoryItem, RepairTicket, Transaction, CashSession, BuybackRecord, StaffMember } from '../../../lib/mongoose'

const allowedTables = ['inventory', 'tickets', 'transactions', 'cash-sessions', 'buybacks', 'staff'] as const

function getMongooseModel(table: string) {
  switch (table) {
    case 'inventory': return InventoryItem
    case 'tickets': return RepairTicket
    case 'transactions': return Transaction
    case 'cash-sessions': return CashSession
    case 'buybacks': return BuybackRecord
    case 'staff': return StaffMember
    default: return null
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ table: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  const searchParams = request.nextUrl.searchParams
  const limit = searchParams.get('limit')
  const orderByField = searchParams.get('orderBy')
  const reverse = searchParams.get('reverse') === 'true'
  const whereField = searchParams.get('whereField')
  const whereOp = searchParams.get('whereOp')
  const whereVal = searchParams.get('whereVal')

  let query: any = {}

  if (limit) query.limit = parseInt(limit, 10)
  if (orderByField) {
    query.sort = { [orderByField]: reverse ? -1 : 1 }
  }
  
  let filter: any = {}
  if (whereField && whereOp && whereVal) {
    if (whereOp === 'equals') {
      filter[whereField] = whereVal
    } else if (whereOp === 'anyOf') {
      filter[whereField] = { $in: whereVal.split(',') }
    } else if (whereOp === 'above') {
      filter[whereField] = { $gt: isNaN(Number(whereVal)) ? whereVal : Number(whereVal) }
    }
  }

  try {
    let mQuery = model.find(filter)
    if (query.sort) mQuery = mQuery.sort(query.sort)
    if (query.limit) mQuery = mQuery.limit(query.limit)
    
    const data = await mQuery.exec()
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ table: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  try {
    const body = await request.json()
    // Remove auto-generated id field if present
    if (body.id) delete body.id
    
    const created = await model.create(body)
    return NextResponse.json(created)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ table: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  try {
    await model.deleteMany({}) // Clear all
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ table: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  try {
    const items = await request.json()
    if (!Array.isArray(items)) {
      return NextResponse.json({ error: 'Expected an array of items for bulk update' }, { status: 400 })
    }

    const bulkOps = items.map((item: any) => {
      const { id, _id, ...updateData } = item
      const targetId = id || _id
      return {
        updateOne: {
          filter: { _id: targetId },
          update: { $set: updateData }
        }
      }
    })

    if (bulkOps.length > 0) {
      await model.bulkWrite(bulkOps)
    }

    return NextResponse.json({ success: true, count: bulkOps.length })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
