import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { InventoryItem } from '@/types';

const DATA_FILE = path.join(process.cwd(), 'data', 'inventory.json');

async function ensureDataDir() {
  const dataDir = path.join(process.cwd(), 'data');
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
}

async function readInventory(): Promise<InventoryItem[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeInventory(items: InventoryItem[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2));
}

export async function GET() {
  const inventory = await readInventory();
  return NextResponse.json(inventory);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const inventory = await readInventory();
    
    if (body.items && Array.isArray(body.items)) {
      inventory.push(...body.items);
    } else {
      inventory.push(body);
    }
    
    await writeInventory(inventory);
    return NextResponse.json({ success: true, inventory });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to add item' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const inventory = await readInventory();
    const index = inventory.findIndex((item: InventoryItem) => item.id === body.id);
    
    if (index !== -1) {
      inventory[index] = { ...inventory[index], ...body };
      await writeInventory(inventory);
      return NextResponse.json({ success: true, inventory });
    }
    
    return NextResponse.json({ error: 'Item not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const inventory = await readInventory();
    
    const filtered = inventory.filter((item: InventoryItem) => item.id !== id);
    await writeInventory(filtered);
    
    return NextResponse.json({ success: true, inventory: filtered });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const inventory = await readInventory();
    
    if (body.updates && Array.isArray(body.updates)) {
      body.updates.forEach((update: { id: string; qty: number }) => {
        const index = inventory.findIndex((item: InventoryItem) => item.id === update.id);
        if (index !== -1) {
          inventory[index].qty = Math.max(0, inventory[index].qty - update.qty);
        }
      });
      
      await writeInventory(inventory);
      return NextResponse.json({ success: true, inventory });
    }
    
    return NextResponse.json({ error: 'Invalid updates' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update inventory' }, { status: 500 });
  }
}
