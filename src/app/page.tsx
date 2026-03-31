'use client';

import { useState, useEffect, useCallback } from 'react';
import { InventoryItem, Invoice } from '@/types';
import InventoryManager from '@/components/InventoryManager';
import InvoiceGenerator from '@/components/InvoiceGenerator';
import { Package, Receipt, Settings, History, Cloud, CloudOff } from 'lucide-react';
import { BUSINESS_INFO } from '@/lib/utils';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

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
  const [isOnline, setIsOnline] = useState(false);

  const fetchInventory = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      const savedInventory = localStorage.getItem(INVENTORY_KEY);
      if (savedInventory) setInventory(JSON.parse(savedInventory));
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase!
        .from('inventory')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const mappedData: InventoryItem[] = (data || []).map(item => ({
        id: item.id,
        materialCode: item.material_code,
        materialDescription: item.material_description,
        dp: parseFloat(item.dp) || 0,
        mrp: parseFloat(item.mrp) || 0,
        qty: parseInt(item.qty) || 0,
        dateOfBilling: item.date_of_billing,
      }));
      
      setInventory(mappedData);
      setIsOnline(true);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      const savedInventory = localStorage.getItem(INVENTORY_KEY);
      if (savedInventory) setInventory(JSON.parse(savedInventory));
    }
  }, []);

  const fetchInvoices = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      const savedInvoices = localStorage.getItem(INVOICES_KEY);
      if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase!
        .from('invoices')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const mappedData: Invoice[] = (data || []).map(item => ({
        id: item.id,
        invoiceNumber: item.invoice_number,
        date: item.date,
        customerName: item.customer_name,
        customerAddress: item.customer_address || '',
        customerGST: item.customer_gst || '',
        items: item.items,
        subtotal: parseFloat(item.subtotal) || 0,
        cgst: parseFloat(item.cgst) || 0,
        sgst: parseFloat(item.sgst) || 0,
        total: parseFloat(item.total) || 0,
        createdAt: item.created_at,
      }));
      
      setInvoices(mappedData);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      const savedInvoices = localStorage.getItem(INVOICES_KEY);
      if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
    }
  }, []);

  const addInventoryItem = useCallback(async (item: InventoryItem) => {
    if (!isSupabaseConfigured()) {
      setInventory(prev => {
        const newInventory = [...prev, item];
        localStorage.setItem(INVENTORY_KEY, JSON.stringify(newInventory));
        return newInventory;
      });
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { error } = await supabase!.from('inventory').insert({
        id: item.id,
        material_code: item.materialCode,
        material_description: item.materialDescription,
        dp: item.dp,
        mrp: item.mrp,
        qty: item.qty,
        date_of_billing: item.dateOfBilling,
      });
      
      if (error) throw error;
      setInventory(prev => [...prev, item]);
    } catch (error) {
      console.error('Error adding inventory:', error);
    }
  }, []);

  const updateInventoryItem = useCallback(async (item: InventoryItem) => {
    if (!isSupabaseConfigured()) {
      setInventory(prev => {
        const newInventory = prev.map(i => i.id === item.id ? item : i);
        localStorage.setItem(INVENTORY_KEY, JSON.stringify(newInventory));
        return newInventory;
      });
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { error } = await supabase!
        .from('inventory')
        .update({
          material_code: item.materialCode,
          material_description: item.materialDescription,
          dp: item.dp,
          mrp: item.mrp,
          qty: item.qty,
          date_of_billing: item.dateOfBilling,
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.id);
      
      if (error) throw error;
      setInventory(prev => prev.map(i => i.id === item.id ? item : i));
    } catch (error) {
      console.error('Error updating inventory:', error);
    }
  }, []);

  const deleteInventoryItem = useCallback(async (id: string) => {
    if (!isSupabaseConfigured()) {
      setInventory(prev => {
        const newInventory = prev.filter(i => i.id !== id);
        localStorage.setItem(INVENTORY_KEY, JSON.stringify(newInventory));
        return newInventory;
      });
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { error } = await supabase!.from('inventory').delete().eq('id', id);
      if (error) throw error;
      setInventory(prev => prev.filter(i => i.id !== id));
    } catch (error) {
      console.error('Error deleting inventory:', error);
    }
  }, []);

  const saveInvoices = useCallback(async (invoice: Invoice) => {
    if (!isSupabaseConfigured()) {
      setInvoices(prev => {
        const newInvoices = [...prev, invoice];
        localStorage.setItem(INVOICES_KEY, JSON.stringify(newInvoices));
        return newInvoices;
      });
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { error } = await supabase!.from('invoices').insert({
        id: invoice.id,
        invoice_number: invoice.invoiceNumber,
        date: invoice.date,
        customer_name: invoice.customerName,
        customer_address: invoice.customerAddress,
        customer_gst: invoice.customerGST,
        items: invoice.items,
        subtotal: invoice.subtotal,
        cgst: invoice.cgst,
        sgst: invoice.sgst,
        total: invoice.total,
      });
      
      if (error) throw error;
      setInvoices(prev => [...prev, invoice]);
    } catch (error) {
      console.error('Error saving invoice:', error);
    }
  }, []);

  const deleteInvoice = useCallback(async (id: string) => {
    if (!isSupabaseConfigured()) {
      setInvoices(prev => {
        const newInvoices = prev.filter(i => i.id !== id);
        localStorage.setItem(INVOICES_KEY, JSON.stringify(newInvoices));
        return newInvoices;
      });
      return;
    }
    
    try {
      const supabase = getSupabase();
      const { error } = await supabase!.from('invoices').delete().eq('id', id);
      if (error) throw error;
      setInvoices(prev => prev.filter(i => i.id !== id));
    } catch (error) {
      console.error('Error deleting invoice:', error);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
    fetchInvoices();
    setIsLoaded(true);
  }, [fetchInventory, fetchInvoices]);

  const getInvoiceCounter = useCallback((): number => {
    if (isSupabaseConfigured()) return 0;
    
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

  const incrementInvoiceCounter = useCallback(async (): Promise<string> => {
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabase();
        const currentYear = new Date().getFullYear();
        const { data, error } = await supabase!
          .from('invoice_counter')
          .select('*')
          .eq('id', 1)
          .single();
        
        if (error || !data) {
          const newCounter = 1;
          await supabase!.from('invoice_counter').insert({
            id: 1,
            counter: newCounter,
            financial_year: currentYear.toString(),
          });
          return newCounter.toString().padStart(3, '0');
        }
        
        const counter = data.counter + 1;
        await supabase!
          .from('invoice_counter')
          .update({ counter })
          .eq('id', 1);
        
        return counter.toString().padStart(3, '0');
      } catch (error) {
        console.error('Error incrementing counter:', error);
        return '001';
      }
    }
    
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
    saveInvoices(invoice);
    setShowInvoiceModal(false);
    setInvoiceItems([]);
    alert(`Invoice ${invoice.invoiceNumber} created successfully!`);
  };

  const handleStockUpdate = (updates: { id: string; qty: number }[]) => {
    setInventory(prev => prev.map(item => {
      const update = updates.find(u => u.id === item.id);
      if (update) {
        const newItem = { ...item, qty: Math.max(0, item.qty - update.qty) };
        updateInventoryItem(newItem);
        return newItem;
      }
      return item;
    }));
  };

  const handleDeleteInvoice = (id: string) => {
    if (!confirm('Delete this invoice?')) return;
    deleteInvoice(id);
  };

  const handleInventoryChange = (newInventory: InventoryItem[]) => {
    setInventory(newInventory);
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(newInventory));
  };

  const handleAddItem = async (item: InventoryItem) => {
    await addInventoryItem(item);
  };

  const handleUpdateItem = async (item: InventoryItem) => {
    await updateInventoryItem(item);
  };

  const handleDeleteItem = async (id: string) => {
    await deleteInventoryItem(id);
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
              <p className="text-sm text-gray-500 flex items-center gap-2">
                {BUSINESS_INFO.name}
                {isSupabaseConfigured() ? (
                  <span className="flex items-center gap-1 text-green-600">
                    <Cloud className="w-3 h-3" /> Cloud Sync
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-amber-600">
                    <CloudOff className="w-3 h-3" /> Local Only
                  </span>
                )}
              </p>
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
            onInventoryChange={handleInventoryChange}
            onGenerateInvoice={handleGenerateInvoice}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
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
              Edit your business details in the code. For now, data is stored {isSupabaseConfigured() ? 'in the cloud' : 'locally in your browser'}.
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
