'use client';

import { useState, useEffect } from 'react';
import { InventoryItem, Invoice, BusinessInfo } from '@/types';
import { BUSINESS_INFO, getFinancialYear, formatCurrency, formatDate, generateId } from '@/lib/utils';
import { X, Printer, FileText, Trash2 } from 'lucide-react';

interface InvoiceGeneratorProps {
  items: InventoryItem[];
  onInvoiceCreate: (invoice: Invoice) => void;
  onCancel: () => void;
  onStockUpdate: (updates: { id: string; qty: number }[]) => void;
}

export default function InvoiceGenerator({
  items,
  onInvoiceCreate,
  onCancel,
  onStockUpdate,
}: InvoiceGeneratorProps) {
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerGST, setCustomerGST] = useState('');
  const [invoiceItems, setInvoiceItems] = useState<{ item: InventoryItem; qty: number }[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    setInvoiceItems(items.map(item => ({ item, qty: Math.min(item.qty, 1) })));
    
    fetch('/api/invoice-counter', { method: 'POST' })
      .then(res => res.json())
      .then(data => {
        const fy = getFinancialYear().split('-')[0].slice(-2) + getFinancialYear().split('-')[1].slice(-2);
        setInvoiceNumber(`${BUSINESS_INFO.name.replace(/\s+/g, '')}/${fy}/${data.invoiceNumber}`);
      });
  }, [items]);

  const updateItemQty = (id: string, qty: number) => {
    setInvoiceItems(items =>
      items.map(inv =>
        inv.item.id === id ? { ...inv, qty: Math.min(Math.max(0, qty), inv.item.qty) } : inv
      )
    );
  };

  const removeItem = (id: string) => {
    setInvoiceItems(items => items.filter(inv => inv.item.id !== id));
  };

  const subtotal = invoiceItems.reduce((sum, inv) => sum + inv.item.dp * inv.qty, 0);
  const cgst = subtotal * 0.09;
  const sgst = subtotal * 0.09;
  const total = subtotal + cgst + sgst;

  const handleCreateInvoice = async () => {
    if (!customerName) {
      alert('Customer name is required');
      return;
    }
    if (invoiceItems.length === 0) {
      alert('Add at least one item');
      return;
    }

    const invoice: Invoice = {
      id: generateId(),
      invoiceNumber,
      date: invoiceDate,
      customerName,
      customerAddress,
      customerGST,
      items: invoiceItems.map(inv => ({
        materialCode: inv.item.materialCode,
        materialDescription: inv.item.materialDescription,
        dp: inv.item.dp,
        mrp: inv.item.mrp,
        qty: inv.qty,
        amount: inv.item.dp * inv.qty,
      })),
      subtotal,
      cgst,
      sgst,
      total,
      createdAt: new Date().toISOString(),
    };

    try {
      await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoice),
      });

      onStockUpdate(invoiceItems.map(inv => ({ id: inv.item.id, qty: inv.qty })));
      onInvoiceCreate(invoice);
    } catch (error) {
      alert('Failed to create invoice');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (showPreview) {
    return (
      <div className="fixed inset-0 bg-gray-100 z-50 overflow-auto">
        <div className="max-w-3xl mx-auto my-4 bg-white p-8 shadow-2xl print:shadow-none print:m-0">
          <div className="flex justify-between items-start mb-6 no-print">
            <button
              onClick={() => setShowPreview(false)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg"
            >
              <X className="w-4 h-4" />
              Close Preview
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </button>
          </div>

          <div className="border-2 border-black p-6" id="invoice-print">
            <div className="text-center border-b-2 border-black pb-4 mb-4">
              <h1 className="text-2xl font-bold">{BUSINESS_INFO.name.toUpperCase()}</h1>
              <p className="text-sm mt-1">{BUSINESS_INFO.address}</p>
              <p className="text-sm">{BUSINESS_INFO.city}, {BUSINESS_INFO.state}</p>
              <p className="text-sm">GSTIN: {BUSINESS_INFO.gst} | Phone: {BUSINESS_INFO.phone}</p>
              <p className="text-sm">Email: {BUSINESS_INFO.email}</p>
            </div>

            <div className="flex justify-between mb-4">
              <div>
                <h3 className="font-semibold">Invoice To:</h3>
                <p className="font-semibold">{customerName}</p>
                <p className="text-sm whitespace-pre-line">{customerAddress}</p>
                {customerGST && <p className="text-sm">GSTIN: {customerGST}</p>}
              </div>
              <div className="text-right">
                <p><span className="font-semibold">Invoice No:</span> {invoiceNumber}</p>
                <p><span className="font-semibold">Date:</span> {formatDate(invoiceDate)}</p>
                <p><span className="font-semibold">Financial Year:</span> {getFinancialYear()}</p>
              </div>
            </div>

            <table className="w-full border-collapse border border-black mb-4 text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-black px-2 py-1 text-left">Sr.</th>
                  <th className="border border-black px-2 py-1 text-left">Material Code</th>
                  <th className="border border-black px-2 py-1 text-left">Description</th>
                  <th className="border border-black px-2 py-1 text-right">DP</th>
                  <th className="border border-black px-2 py-1 text-right">Qty</th>
                  <th className="border border-black px-2 py-1 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceItems.map((inv, index) => (
                  <tr key={inv.item.id}>
                    <td className="border border-black px-2 py-1">{index + 1}</td>
                    <td className="border border-black px-2 py-1 font-mono">{inv.item.materialCode}</td>
                    <td className="border border-black px-2 py-1">{inv.item.materialDescription}</td>
                    <td className="border border-black px-2 py-1 text-right">{formatCurrency(inv.item.dp)}</td>
                    <td className="border border-black px-2 py-1 text-right">{inv.qty}</td>
                    <td className="border border-black px-2 py-1 text-right">{formatCurrency(inv.item.dp * inv.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end mb-4">
              <table className="w-64 border-collapse text-sm">
                <tr>
                  <td className="border border-black px-2 py-1">Subtotal:</td>
                  <td className="border border-black px-2 py-1 text-right">{formatCurrency(subtotal)}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">CGST (9%):</td>
                  <td className="border border-black px-2 py-1 text-right">{formatCurrency(cgst)}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">SGST (9%):</td>
                  <td className="border border-black px-2 py-1 text-right">{formatCurrency(sgst)}</td>
                </tr>
                <tr className="font-bold bg-gray-100">
                  <td className="border border-black px-2 py-1">Total:</td>
                  <td className="border border-black px-2 py-1 text-right">{formatCurrency(total)}</td>
                </tr>
              </table>
            </div>

            <div className="border-t-2 border-black pt-4">
              <p className="text-sm font-semibold mb-2">Amount in Words:</p>
              <p className="text-sm italic">{numberToWords(Math.floor(total))} Rupees Only</p>
            </div>

            <div className="mt-8 flex justify-between text-sm">
              <div>
                <p className="border-t border-black pt-2 w-40 text-center">Customer Signature</p>
              </div>
              <div className="text-center">
                <p className="border-t border-black pt-2 w-40">For {BUSINESS_INFO.name}</p>
                <p className="text-xs mt-1">Authorized Signatory</p>
              </div>
            </div>

            <div className="mt-8 text-center text-xs text-gray-600 border-t border-black pt-4">
              <p>Terms & Conditions:</p>
              <p>1. Goods once sold will not be taken back.</p>
              <p>2. Payment due within 30 days.</p>
              <p>3. Subject to jurisdiction.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Create Invoice
          </h2>
          <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-700">Customer Details</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Customer name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <textarea
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Full address"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">GST Number</label>
                <input
                  type="text"
                  value={customerGST}
                  onChange={(e) => setCustomerGST(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="GSTIN"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-gray-700">Invoice Details</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number</label>
                <input
                  type="text"
                  value={invoiceNumber}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">Financial Year: <span className="font-semibold">{getFinancialYear()}</span></p>
                <p className="text-sm text-gray-600 mt-1">Business: <span className="font-semibold">{BUSINESS_INFO.name}</span></p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-700 mb-3">Invoice Items</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Material Code</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Description</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">DP</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Available</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Qty</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Amount</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoiceItems.map((inv) => (
                    <tr key={inv.item.id}>
                      <td className="px-4 py-3 font-mono text-sm">{inv.item.materialCode}</td>
                      <td className="px-4 py-3 text-sm">{inv.item.materialDescription}</td>
                      <td className="px-4 py-3 text-sm text-right">{formatCurrency(inv.item.dp)}</td>
                      <td className="px-4 py-3 text-sm text-right">{inv.item.qty}</td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="1"
                          max={inv.item.qty}
                          value={inv.qty}
                          onChange={(e) => updateItemQty(inv.item.id, parseInt(e.target.value) || 1)}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-semibold">
                        {formatCurrency(inv.item.dp * inv.qty)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => removeItem(inv.item.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <div className="w-72 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>CGST (9%):</span>
                <span>{formatCurrency(cgst)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>SGST (9%):</span>
                <span>{formatCurrency(sgst)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total:</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={onCancel}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => setShowPreview(true)}
              className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
            >
              Preview Invoice
            </button>
            <button
              onClick={handleCreateInvoice}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Create Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function numberToWords(num: number): string {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return 'Zero';
  if (num < 20) return ones[num];
  if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '');
  if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' ' + numberToWords(num % 100) : '');
  if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + numberToWords(num % 1000) : '');
  if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + numberToWords(num % 100000) : '');
  return numberToWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 ? ' ' + numberToWords(num % 10000000) : '');
}
