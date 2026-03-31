'use client';

import { useState, useRef } from 'react';
import { InventoryItem } from '@/types';
import { parseExcelOrCSV, downloadAsExcel, downloadAsCSV } from '@/lib/excel';
import { generateId } from '@/lib/utils';
import { Upload, Download, Search, Plus, Trash2, Edit2, X, Check } from 'lucide-react';

interface InventoryManagerProps {
  inventory: InventoryItem[];
  onInventoryChange: (inventory: InventoryItem[]) => void;
  onGenerateInvoice: (items: InventoryItem[]) => void;
  onAddItem?: (item: InventoryItem) => Promise<void>;
  onUpdateItem?: (item: InventoryItem) => Promise<void>;
  onDeleteItem?: (id: string) => Promise<void>;
}

export default function InventoryManager({ 
  inventory, 
  onInventoryChange, 
  onGenerateInvoice,
  onAddItem,
  onUpdateItem,
  onDeleteItem
}: InventoryManagerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<Partial<InventoryItem>>({
    materialCode: '',
    materialDescription: '',
    dp: 0,
    mrp: 0,
    qty: 0,
    dateOfBilling: new Date().toISOString().split('T')[0],
  });

  const filteredInventory = inventory.filter(item =>
    item.materialCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.materialDescription.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const newItems = await parseExcelOrCSV(file);
      const itemsWithIds = newItems.map(item => ({
        ...item,
        id: generateId(),
      }));
      onInventoryChange([...inventory, ...itemsWithIds]);
      alert(`Successfully imported ${itemsWithIds.length} items`);
    } catch (error) {
      alert('Failed to parse file. Please check the format.');
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDownloadExcel = () => {
    downloadAsExcel(inventory, 'inventory-export');
  };

  const handleDownloadCSV = () => {
    downloadAsCSV(inventory, 'inventory-export');
  };

  const handleAddItem = async () => {
    if (!formData.materialCode || !formData.materialDescription) {
      alert('Material Code and Description are required');
      return;
    }

    const newItem: InventoryItem = {
      id: generateId(),
      materialCode: formData.materialCode!,
      materialDescription: formData.materialDescription!,
      dp: formData.dp || 0,
      mrp: formData.mrp || 0,
      qty: formData.qty || 0,
      dateOfBilling: formData.dateOfBilling || new Date().toISOString().split('T')[0],
    };

    if (onAddItem) {
      await onAddItem(newItem);
    } else {
      onInventoryChange([...inventory, newItem]);
    }
    setShowAddModal(false);
    setFormData({
      materialCode: '',
      materialDescription: '',
      dp: 0,
      mrp: 0,
      qty: 0,
      dateOfBilling: new Date().toISOString().split('T')[0],
    });
  };

  const handleUpdateItem = async () => {
    if (!editingItem) return;

    const updated = inventory.map(item =>
      item.id === editingItem.id ? { ...item, ...editingItem } : item
    );
    
    if (onUpdateItem) {
      await onUpdateItem(editingItem);
    }
    onInventoryChange(updated);
    setEditingItem(null);
  };

  const handleDeleteItem = async (id: string) => {
    if (confirm('Are you sure you want to delete this item?')) {
      if (onDeleteItem) {
        await onDeleteItem(id);
      } else {
        onInventoryChange(inventory.filter(item => item.id !== id));
      }
    }
  };

  const toggleSelectItem = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedItems.size === filteredInventory.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(filteredInventory.map(item => item.id)));
    }
  };

  const handleGenerateInvoice = () => {
    if (selectedItems.size === 0) {
      alert('Please select at least one item');
      return;
    }
    const selectedInventoryItems = inventory.filter(item => selectedItems.has(item.id));
    onGenerateInvoice(selectedInventoryItems);
    setSelectedItems(new Set());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="flex-1 min-w-[250px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Material Code or Description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Upload className="w-4 h-4" />
            Import
          </button>
          <button
            onClick={handleDownloadExcel}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Download className="w-4 h-4" />
            Excel
          </button>
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>
      </div>

      {selectedItems.size > 0 && (
        <div className="flex items-center gap-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <span className="text-blue-700 font-medium">
            {selectedItems.size} item(s) selected
          </span>
          <button
            onClick={handleGenerateInvoice}
            className="px-4 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            Generate Invoice
          </button>
          <button
            onClick={() => setSelectedItems(new Set())}
            className="px-4 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm"
          >
            Clear Selection
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={filteredInventory.length > 0 && selectedItems.size === filteredInventory.length}
                  onChange={toggleSelectAll}
                  className="w-4 h-4"
                />
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Material Code</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Description</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">DP</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">MRP</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Qty</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredInventory.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                  No inventory items found. Add items or import from Excel/CSV.
                </td>
              </tr>
            ) : (
              filteredInventory.map((item) => (
                <tr 
                  key={item.id} 
                  className={`hover:bg-gray-50 ${selectedItems.has(item.id) ? 'bg-blue-50' : ''}`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedItems.has(item.id)}
                      onChange={() => toggleSelectItem(item.id)}
                      className="w-4 h-4"
                    />
                  </td>
                  <td className="px-4 py-3 text-sm font-mono">{item.materialCode}</td>
                  <td className="px-4 py-3 text-sm">{item.materialDescription}</td>
                  <td className="px-4 py-3 text-sm text-right">₹{item.dp.toFixed(2)}</td>
                  <td className="px-4 py-3 text-sm text-right">₹{item.mrp.toFixed(2)}</td>
                  <td className="px-4 py-3 text-sm text-right">
                    <span className={`px-2 py-0.5 rounded ${item.qty < 10 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {item.qty}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{item.dateOfBilling}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => setEditingItem(item)}
                        className="p-1.5 text-blue-600 hover:bg-blue-100 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 text-red-600 hover:bg-red-100 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Add New Item</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Material Code *</label>
                <input
                  type="text"
                  value={formData.materialCode}
                  onChange={(e) => setFormData({ ...formData, materialCode: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Material Description *</label>
                <input
                  type="text"
                  value={formData.materialDescription}
                  onChange={(e) => setFormData({ ...formData, materialDescription: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">DP (Dealer Price)</label>
                  <input
                    type="number"
                    value={formData.dp}
                    onChange={(e) => setFormData({ ...formData, dp: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">MRP</label>
                  <input
                    type="number"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    value={formData.qty}
                    onChange={(e) => setFormData({ ...formData, qty: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date of Billing</label>
                  <input
                    type="date"
                    value={formData.dateOfBilling}
                    onChange={(e) => setFormData({ ...formData, dateOfBilling: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <button
                onClick={handleAddItem}
                className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Add Item
              </button>
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Edit Item</h3>
              <button onClick={() => setEditingItem(null)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Material Code</label>
                <input
                  type="text"
                  value={editingItem.materialCode}
                  onChange={(e) => setEditingItem({ ...editingItem, materialCode: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Material Description</label>
                <input
                  type="text"
                  value={editingItem.materialDescription}
                  onChange={(e) => setEditingItem({ ...editingItem, materialDescription: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">DP</label>
                  <input
                    type="number"
                    value={editingItem.dp}
                    onChange={(e) => setEditingItem({ ...editingItem, dp: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">MRP</label>
                  <input
                    type="number"
                    value={editingItem.mrp}
                    onChange={(e) => setEditingItem({ ...editingItem, mrp: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    value={editingItem.qty}
                    onChange={(e) => setEditingItem({ ...editingItem, qty: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={editingItem.dateOfBilling}
                    onChange={(e) => setEditingItem({ ...editingItem, dateOfBilling: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <button
                onClick={handleUpdateItem}
                className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Update Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
