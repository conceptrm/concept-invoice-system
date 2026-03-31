'use client';

import { useState, useEffect } from 'react';
import { InventoryItem, Invoice } from '@/types';
import InventoryManager from '@/components/InventoryManager';
import InvoiceGenerator from '@/components/InvoiceGenerator';
import { Package, Receipt, Settings, History } from 'lucide-react';
import { BUSINESS_INFO } from '@/lib/utils';

type Tab = 'inventory' | 'invoices' | 'settings';

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('inventory');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceItems, setInvoiceItems] = useState<InventoryItem[]>([]);
  const [businessInfo, setBusinessInfo] = useState(BUSINESS_INFO);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  useEffect(() => {
    fetchInventory();
    fetchInvoices();
  }, []);

  const fetchInventory = async () => {
    try {
      const res = await fetch('/api/inventory');
      const data = await res.json();
      setInventory(data);
    } catch (error) {
      console.error('Failed to fetch inventory');
    }
  };

  const fetchInvoices = async () => {
    try {
      const res = await fetch('/api/invoices');
      const data = await res.json();
      setInvoices(data);
    } catch (error) {
      console.error('Failed to fetch invoices');
    }
  };

  const handleGenerateInvoice = (items: InventoryItem[]) => {
    setInvoiceItems(items);
    setShowInvoiceModal(true);
  };

  const handleInvoiceCreate = (invoice: Invoice) => {
    setShowInvoiceModal(false);
    setInvoiceItems([]);
    fetchInvoices();
    alert(`Invoice ${invoice.invoiceNumber} created successfully!`);
  };

  const handleStockUpdate = async (updates: { id: string; qty: number }[]) => {
    try {
      await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      fetchInventory();
    } catch (error) {
      console.error('Failed to update stock');
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!confirm('Delete this invoice?')) return;
    try {
      await fetch(`/api/invoices?id=${id}`, { method: 'DELETE' });
      fetchInvoices();
    } catch (error) {
      alert('Failed to delete invoice');
    }
  };

  return (
    <div className="min-h-screen">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Inventory & Billing Tool</h1>
              <p className="text-sm text-gray-500">{businessInfo.name}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('inventory')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'inventory'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Package className="w-4 h-4" />
                Inventory
              </button>
              <button
                onClick={() => setActiveTab('invoices')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'invoices'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Receipt className="w-4 h-4" />
                Invoices
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'settings'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'inventory' && (
          <InventoryManager
            inventory={inventory}
            onInventoryChange={setInventory}
            onGenerateInvoice={handleGenerateInvoice}
          />
        )}

        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <History className="w-5 h-5" />
                Invoice History
              </h2>
              <div className="text-sm text-gray-500">
                Total Invoices: {invoices.length}
              </div>
            </div>

            <div className="bg-white rounded-lg border overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Invoice #</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Customer</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Items</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Total</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        No invoices yet. Generate an invoice from the inventory.
                      </td>
                    </tr>
                  ) : (
                    invoices.slice().reverse().map((inv) => (
                      <tr key={inv.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-sm">{inv.invoiceNumber}</td>
                        <td className="px-4 py-3 text-sm">{inv.date}</td>
                        <td className="px-4 py-3 text-sm">{inv.customerName}</td>
                        <td className="px-4 py-3 text-sm text-right">{inv.items.length}</td>
                        <td className="px-4 py-3 text-sm text-right font-semibold">
                          ₹{inv.total.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleDeleteInvoice(inv.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="bg-white rounded-lg border p-6 max-w-xl">
            <h2 className="text-lg font-semibold mb-4">Business Settings</h2>
            <p className="text-sm text-gray-500 mb-4">
              Edit your business details in the <code className="bg-gray-100 px-1 rounded">src/lib/utils.ts</code> file.
            </p>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Business Name:</span>
                <span className="font-semibold">{businessInfo.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Address:</span>
                <span className="font-semibold">{businessInfo.address}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">City:</span>
                <span className="font-semibold">{businessInfo.city}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">State:</span>
                <span className="font-semibold">{businessInfo.state}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">GSTIN:</span>
                <span className="font-semibold">{businessInfo.gst}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Phone:</span>
                <span className="font-semibold">{businessInfo.phone}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Email:</span>
                <span className="font-semibold">{businessInfo.email}</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {showInvoiceModal && (
        <InvoiceGenerator
          items={invoiceItems}
          onInvoiceCreate={handleInvoiceCreate}
          onCancel={() => {
            setShowInvoiceModal(false);
            setInvoiceItems([]);
          }}
          onStockUpdate={handleStockUpdate}
        />
      )}
    </div>
  );
}
