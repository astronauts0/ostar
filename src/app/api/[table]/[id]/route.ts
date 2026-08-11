import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase, InventoryItem, RepairTicket, Transaction, CashSession, BuybackRecord, StaffMember } from '../../../../lib/mongoose'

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

export async function GET(request: NextRequest, { params }: { params: Promise<{ table: string, id: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  try {
    const data = await model.findById(resolvedParams.id)
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ table: string, id: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  try {
    const body = await request.json()
    if (body.id) delete body.id
    const updated = await model.findByIdAndUpdate(resolvedParams.id, body, { new: true })
    return NextResponse.json(updated)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ table: string, id: string }> }) {
  // PATCH is used for partial updates
  return PUT(request, { params }) 
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ table: string, id: string }> }) {
  await connectToDatabase();
  const resolvedParams = await params;
  const model = getMongooseModel(resolvedParams.table) as any
  if (!model) return NextResponse.json({ error: 'Invalid table' }, { status: 400 })

  try {
    await model.findByIdAndDelete(resolvedParams.id)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
