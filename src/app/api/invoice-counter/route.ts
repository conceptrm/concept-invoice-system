import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'invoice-counter.json');

interface CounterData {
  current: number;
  lastReset: string;
}

async function ensureDataDir() {
  const dataDir = path.join(process.cwd(), 'data');
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
}

async function readCounter(): Promise<CounterData> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { current: 0, lastReset: new Date().toISOString().split('-')[0] };
  }
}

async function writeCounter(counter: CounterData): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(DATA_FILE, JSON.stringify(counter, null, 2));
}

function getFinancialYearStart(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  if (month >= 3) {
    return year.toString();
  } else {
    return (year - 1).toString();
  }
}

export async function GET() {
  const counter = await readCounter();
  return NextResponse.json(counter);
}

export async function POST() {
  try {
    const counter = await readCounter();
    const currentFY = getFinancialYearStart();
    
    if (counter.lastReset !== currentFY) {
      counter.current = 0;
      counter.lastReset = currentFY;
    }
    
    counter.current += 1;
    await writeCounter(counter);
    
    return NextResponse.json({ 
      counter: counter.current,
      invoiceNumber: counter.current.toString().padStart(3, '0')
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to increment counter' }, { status: 500 });
  }
}
