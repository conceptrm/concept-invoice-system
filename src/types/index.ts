export interface InventoryItem {
  id: string;
  materialCode: string;
  materialDescription: string;
  dp: number;
  mrp: number;
  qty: number;
  dateOfBilling: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  customerName: string;
  customerAddress: string;
  customerGST: string;
  items: InvoiceItem[];
  subtotal: number;
  cgst: number;
  sgst: number;
  total: number;
  createdAt: string;
}

export interface InvoiceItem {
  materialCode: string;
  materialDescription: string;
  dp: number;
  mrp: number;
  qty: number;
  amount: number;
}

export interface BusinessInfo {
  name: string;
  address: string;
  city: string;
  state: string;
  gst: string;
  phone: string;
  email: string;
}
