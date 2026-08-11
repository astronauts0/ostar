import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

// Parse .env manually
const envPath = path.resolve(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const dbUrlMatch = envContent.match(/DATABASE_URL=["']?([^"'\n\r]+)["']?/);
if (dbUrlMatch) {
  process.env.DATABASE_URL = dbUrlMatch[1];
}

const MONGODB_URI = process.env.DATABASE_URL;

if (!MONGODB_URI) {
  throw new Error('Please define the DATABASE_URL environment variable inside .env');
}

// ─── Schemas (Matching your mongoose.ts) ─────────────────────────────────────
const InventoryItemSchema = new mongoose.Schema({
  sku: String, imei: String, name: String, brand: String, model: String,
  category: String, grade: String, qty: Number, lowStockThreshold: Number,
  costPrice: Number, sellPrice: Number, createdAt: { type: Date, default: Date.now },
});
const InventoryItem = mongoose.models.InventoryItem || mongoose.model('InventoryItem', InventoryItemSchema);

const RepairTicketSchema = new mongoose.Schema({
  ticketNumber: String, customerName: String, customerPhone: String,
  deviceModel: String, deviceBrand: String, issue: [String],
  notes: String, status: String, technicianName: String, estimatedCost: Number,
  createdAt: { type: Date, default: Date.now }, updatedAt: { type: Date, default: Date.now },
});
const RepairTicket = mongoose.models.RepairTicket || mongoose.model('RepairTicket', RepairTicketSchema);

const TransactionItemSchema = new mongoose.Schema({
  inventoryId: String, name: String, qty: Number, unitPrice: Number, subtotal: Number,
}, { _id: false }); 

const TransactionSchema = new mongoose.Schema({
  receiptNumber: String, items: [TransactionItemSchema],
  subtotal: Number, discount: Number, tax: Number, total: Number,
  paymentMethod: String, cashTendered: Number, change: Number,
  createdAt: { type: Date, default: Date.now },
});
const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', TransactionSchema);

const StaffMemberSchema = new mongoose.Schema({
  name: String, role: String, colorTag: String, active: { type: Boolean, default: true },
  joinedAt: { type: Date, default: Date.now },
});
const StaffMember = mongoose.models.StaffMember || mongoose.model('StaffMember', StaffMemberSchema);

// ─── Data Generation ──────────────────────────────────────────────────────────
async function seed() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI as string);
  console.log('Connected!');

  console.log('Clearing existing data...');
  await Promise.all([
    InventoryItem.deleteMany({}),
    RepairTicket.deleteMany({}),
    Transaction.deleteMany({}),
    StaffMember.deleteMany({}),
  ]);

  // 1. Staff Members
  console.log('Adding Staff Members...');
  const staff = await StaffMember.insertMany([
    { name: 'Alex Rivera', role: 'Technician', colorTag: '#ef4444' },
    { name: 'Jordan Lee', role: 'Technician', colorTag: '#3b82f6' },
    { name: 'Sam Chen', role: 'Manager', colorTag: '#10b981' },
    { name: 'Taylor Brooks', role: 'Sales', colorTag: '#f59e0b' },
    { name: 'Casey Smith', role: 'Technician', colorTag: '#8b5cf6' },
  ]);

  // 2. Inventory Items
  console.log('Adding Inventory Items...');
  const brands = ['Apple', 'Samsung', 'Google', 'OnePlus'];
  const categories = ['Device', 'Part', 'Accessory', 'Refurb'];
  const inventoryData = [];

  for (let i = 1; i <= 50; i++) {
    const brand = brands[Math.floor(Math.random() * brands.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const costPrice = Math.floor(Math.random() * 200) + 10;
    
    inventoryData.push({
      sku: `SKU-${1000 + i}`,
      name: `${brand} ${category === 'Device' ? 'Phone' : category} ${i}`,
      brand: brand,
      model: `${brand} Model ${i % 5}`,
      category: category,
      grade: ['A', 'B', 'C', 'Refurb'][Math.floor(Math.random() * 4)],
      qty: Math.floor(Math.random() * 50) + 1,
      lowStockThreshold: 5,
      costPrice: costPrice,
      sellPrice: costPrice * 1.5,
    });
  }
  const inventory = await InventoryItem.insertMany(inventoryData);

  // 3. Repair Tickets
  console.log('Adding Repair Tickets...');
  const ticketData = [];
  const statuses = ['Intake', 'In Repair', 'Ready', 'Completed'];
  const issues = ['Cracked Screen', 'Battery Drain', 'Water Damage', 'Camera Not Working', 'Not Charging'];

  for (let i = 1; i <= 30; i++) {
    ticketData.push({
      ticketNumber: `TKT-${2000 + i}`,
      customerName: `Customer ${i}`,
      customerPhone: `555-01${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`,
      deviceBrand: brands[Math.floor(Math.random() * brands.length)],
      deviceModel: `Model X${i}`,
      issue: [issues[Math.floor(Math.random() * issues.length)]],
      status: statuses[Math.floor(Math.random() * statuses.length)],
      technicianName: staff[Math.floor(Math.random() * staff.length)].name,
      estimatedCost: Math.floor(Math.random() * 150) + 50,
      notes: 'Customer brought in device. Needs quick fix.',
    });
  }
  await RepairTicket.insertMany(ticketData);

  // 4. Transactions
  console.log('Adding Transactions...');
  const txData = [];
  for (let i = 1; i <= 20; i++) {
    const itemsCount = Math.floor(Math.random() * 3) + 1;
    const txItems = [];
    let subtotal = 0;

    for (let j = 0; j < itemsCount; j++) {
      const invItem = inventory[Math.floor(Math.random() * inventory.length)];
      const qty = Math.floor(Math.random() * 2) + 1;
      const totalItemPrice = invItem.sellPrice * qty;
      
      txItems.push({
        inventoryId: invItem._id.toString(),
        name: invItem.name,
        qty: qty,
        unitPrice: invItem.sellPrice,
        subtotal: totalItemPrice,
      });
      subtotal += totalItemPrice;
    }

    const tax = subtotal * 0.08;
    const total = subtotal + tax;

    txData.push({
      receiptNumber: `RCPT-${5000 + i}`,
      items: txItems,
      subtotal: subtotal,
      discount: 0,
      tax: tax,
      total: total,
      paymentMethod: ['Cash', 'Card'][Math.floor(Math.random() * 2)],
    });
  }
  await Transaction.insertMany(txData);

  console.log('✨ Seed completed successfully! Added substantial mock data.');
  mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  mongoose.disconnect();
});
