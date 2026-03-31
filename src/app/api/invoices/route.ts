import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { Invoice } from '@/types';

const DATA_FILE = path.join(process.cwd(), 'data', 'invoices.json');

async function ensureDataDir() {
  const dataDir = path.join(process.cwd(), 'data');
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
}

async function readInvoices(): Promise<Invoice[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeInvoices(invoices: Invoice[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(DATA_FILE, JSON.stringify(invoices, null, 2));
}

export async function GET() {
  const invoices = await readInvoices();
  return NextResponse.json(invoices);
}

export async function POST(request: Request) {
  try {
    const invoice = await request.json();
    const invoices = await readInvoices();
    
    invoices.push(invoice);
    await writeInvoices(invoices);
    
    return NextResponse.json({ success: true, invoice });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create invoice' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const invoices = await readInvoices();
    
    const filtered = invoices.filter((inv: Invoice) => inv.id !== id);
    await writeInvoices(filtered);
    
    return NextResponse.json({ success: true, invoices: filtered });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete invoice' }, { status: 500 });
  }
}
