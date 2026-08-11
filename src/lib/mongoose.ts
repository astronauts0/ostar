import mongoose, { Schema } from 'mongoose';

const MONGODB_URI = process.env.DATABASE_URL;

if (!MONGODB_URI) {
  throw new Error('Please define the DATABASE_URL environment variable inside .env');
}

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

export async function connectToDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI as string, opts).then((mongoose) => {
      return mongoose;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

// Transform `_id` to `id` for JSON output
const toJSONTransform = {
  virtuals: true,
  versionKey: false,
  transform: (doc: any, ret: any) => {
    ret.id = ret._id.toString();
    delete ret._id;
  }
};

const InventoryItemSchema = new Schema({
  sku: { type: String, required: true },
  imei: { type: String },
  name: { type: String, required: true },
  brand: { type: String, required: true },
  model: { type: String, required: true },
  category: { type: String, required: true },
  grade: { type: String, required: true },
  qty: { type: Number, required: true },
  lowStockThreshold: { type: Number, required: true },
  costPrice: { type: Number, required: true },
  sellPrice: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});
InventoryItemSchema.set('toJSON', toJSONTransform);
export const InventoryItem = mongoose.models.InventoryItem || mongoose.model('InventoryItem', InventoryItemSchema);

const RepairTicketSchema = new Schema({
  ticketNumber: { type: String, required: true },
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true },
  deviceModel: { type: String, required: true },
  deviceBrand: { type: String, required: true },
  issue: [{ type: String }],
  notes: { type: String },
  voiceNoteBlob: { type: String },
  voiceNoteMimeType: { type: String },
  status: { type: String, required: true },
  technicianName: { type: String },
  estimatedCost: { type: Number },
  order: { type: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
RepairTicketSchema.set('toJSON', toJSONTransform);
export const RepairTicket = mongoose.models.RepairTicket || mongoose.model('RepairTicket', RepairTicketSchema);

const TransactionItemSchema = new Schema({
  inventoryId: { type: String, required: true },
  name: { type: String, required: true },
  qty: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  subtotal: { type: Number, required: true },
}, { _id: false }); 

const TransactionSchema = new Schema({
  receiptNumber: { type: String, required: true },
  items: [TransactionItemSchema],
  subtotal: { type: Number, required: true },
  discount: { type: Number, required: true },
  tax: { type: Number, required: true },
  total: { type: Number, required: true },
  paymentMethod: { type: String, required: true },
  cashTendered: { type: Number },
  cardAmount: { type: Number },
  change: { type: Number },
  linkedTicketId: { type: String },
  linkedTicketNumber: { type: String },
  voided: { type: Boolean, default: false },
  voidedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});
TransactionSchema.set('toJSON', toJSONTransform);
export const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', TransactionSchema);

const CashSessionSchema = new Schema({
  date: { type: String, required: true },
  openingCash: { type: Number, required: true },
  closingCash: { type: Number },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
});
CashSessionSchema.set('toJSON', toJSONTransform);
export const CashSession = mongoose.models.CashSession || mongoose.model('CashSession', CashSessionSchema);

const BuybackRecordSchema = new Schema({
  deviceModel: { type: String, required: true },
  brand: { type: String, required: true },
  cosmeticCondition: { type: String, required: true },
  functionalGrade: { type: String, required: true },
  offerPrice: { type: Number, required: true },
  pushedToInventory: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
BuybackRecordSchema.set('toJSON', toJSONTransform);
export const BuybackRecord = mongoose.models.BuybackRecord || mongoose.model('BuybackRecord', BuybackRecordSchema);

const StaffMemberSchema = new Schema({
  name: { type: String, required: true },
  role: { type: String, required: true },
  colorTag: { type: String, required: true },
  active: { type: Boolean, default: true },
  joinedAt: { type: Date, default: Date.now },
});
StaffMemberSchema.set('toJSON', toJSONTransform);
export const StaffMember = mongoose.models.StaffMember || mongoose.model('StaffMember', StaffMemberSchema);
