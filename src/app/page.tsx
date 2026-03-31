'use client';

import { useState, useEffect, useCallback } from 'react';
import { InventoryItem, Invoice } from '@/types';
import InventoryManager from '@/components/InventoryManager';
import InvoiceGenerator from '@/components/InvoiceGenerator';
import { Package, Receipt, Settings, History } from 'lucide-react';
import { BUSINESS_INFO } from '@/lib/utils';

type Tab = 'inventory' | 'invoices' | 'settings';

const INVENTORY_KEY = 'inventory-billing-inventory';
const INVOICES_KEY = 'inventory-billing-invoices';
const COUNTER_KEY = 'inventory-billing-counter';
const COUNTER_RESET_KEY = 'inventory-billing-counter-reset';

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('inventory');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceItems, setInvoiceItems] = useState<InventoryItem[]>([]);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedInventory = localStorage.getItem(INVENTORY_KEY);
    const savedInvoices = localStorage.getItem(INVOICES_KEY);
    
    if (savedInventory) setInventory(JSON.parse(savedInventory));
    if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
    }
  }, [inventory, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
    }
  }, [invoices, isLoaded]);

  const getInvoiceCounter = useCallback((): number => {
    const now = new Date();
    const currentFY = now.getFullYear();
    const lastReset = localStorage.getItem(COUNTER_RESET_KEY);
    
    if (lastReset !== currentFY.toString()) {
      localStorage.setItem(COUNTER_RESET_KEY, currentFY.toString());
      localStorage.setItem(COUNTER_KEY, '0');
      return 0;
    }
    
    return parseInt(localStorage.getItem(COUNTER_KEY) || '0');
  }, []);

  const incrementInvoiceCounter = useCallback((): string => {
    const counter = getInvoiceCounter() + 1;
    const now = new Date();
    const currentFY = now.getFullYear();
    
    localStorage.setItem(COUNTER_KEY, counter.toString());
    localStorage.setItem(COUNTER_RESET_KEY, currentFY.toString());
    
    return counter.toString().padStart(3, '0');
  }, [getInvoiceCounter]);

  const handleGenerateInvoice = (items: InventoryItem[]) => {
    setInvoiceItems(items);
    setShowInvoiceModal(true);
  };

  const handleInvoiceCreate = (invoice: Invoice) => {
    setInvoices(prev => [...prev, invoice]);
    setShowInvoiceModal(false);
    setInvoiceItems([]);
    alert(`Invoice ${invoice.invoiceNumber} created successfully!`);
  };

  const handleStockUpdate = (updates: { id: string; qty: number }[]) => {
    setInventory(prev => prev.map(item => {
      const update = updates.find(u => u.id === item.id);
      if (update) {
        return { ...item, qty: Math.max(0, item.qty - update.qty) };
      }
      return item;
    }));
  };

  const handleDeleteInvoice = (id: string) => {
    if (!confirm('Delete this invoice?')) return;
    setInvoices(prev => prev.filter(inv => inv.id !== id));
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Inventory & Billing Tool</h1>
              <p className="text-sm text-gray-500">{BUSINESS_INFO.name}</p>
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
              Edit your business details in the code. For now, data is stored locally in your browser.
            </p>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Business Name:</span>
                <span className="font-semibold">{BUSINESS_INFO.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Address:</span>
                <span className="font-semibold">{BUSINESS_INFO.address}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">City:</span>
                <span className="font-semibold">{BUSINESS_INFO.city}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">State:</span>
                <span className="font-semibold">{BUSINESS_INFO.state}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">GSTIN:</span>
                <span className="font-semibold">{BUSINESS_INFO.gst}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Phone:</span>
                <span className="font-semibold">{BUSINESS_INFO.phone}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Email:</span>
                <span className="font-semibold">{BUSINESS_INFO.email}</span>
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
          getInvoiceCounter={getInvoiceCounter}
          incrementInvoiceCounter={incrementInvoiceCounter}
        />
      )}
    </div>
  );
}
