'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, DoughnutController, BarController } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { 
  Home, FileText, Users, Package, BarChart3, Building2, Settings, LogOut,
  Plus, Search, Filter, Eye, Edit, Trash2, Download, Printer, Send,
  ChevronDown, X, Check, AlertTriangle, Clock, Truck, CreditCard,
  Menu, Sun, Moon, Cloud, CloudOff, Save, RefreshCw, Wrench, Truck as TCRIcon,
  FileCheck, Receipt
} from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  Company, Customer, Product, Invoice, InvoiceItem, Quotation, Payment,
  fetchCompanies, fetchCustomers, fetchProducts, fetchInvoices,
  fetchQuotations, saveInvoice, deleteInvoice, getNextInvoiceNo,
  saveCustomer, deleteCustomer, saveProduct, deleteProduct,
  saveQuotation, deleteQuotation, saveCompany,
  formatDate, formatMoney
} from '@/lib/db';

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, DoughnutController, BarController);

type Page = 'dashboard' | 'newInvoice' | 'invoiceList' | 'customers' | 'products' | 
            'quotations' | 'reports' | 'companies';

interface AppState {
  page: Page;
  companies: Company[];
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
  quotations: Quotation[];
  selectedCompany: Company | null;
  isDarkMode: boolean;
  isLoading: boolean;
  isOnline: boolean;
}

const INITIAL_STATE: AppState = {
  page: 'dashboard',
  companies: [],
  customers: [],
  products: [],
  invoices: [],
  quotations: [],
  selectedCompany: null,
  isDarkMode: false,
  isLoading: true,
  isOnline: false,
};

export default function ConceptInvoiceApp() {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Invoice form state
  const [invoiceForm, setInvoiceForm] = useState({
    invoiceNo: '',
    date: new Date().toISOString().split('T')[0],
    supplyType: 'intra',
    placeOfSupply: 'West Bengal',
    transport: '',
    vehicle: '',
    customerGSTIN: '',
    customerName: '',
    customerAddress: '',
    customerPhone: '',
    customerEmail: '',
    customerState: 'West Bengal',
    items: [] as InvoiceItem[],
    notes: '',
    terms: 'Goods once sold will not be taken back. Payment due within 30 days.',
    status: 'unpaid',
  });
  
  const [showPreview, setShowPreview] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);

  // Load data
  const loadData = useCallback(async () => {
    setState(s => ({ ...s, isLoading: true }));
    
    try {
      if (isSupabaseConfigured()) {
        const [companies, customers, products, invoices, quotations] = await Promise.all([
          fetchCompanies(),
          fetchCustomers(),
          fetchProducts(),
          fetchInvoices(),
          fetchQuotations(),
        ]);
        
        setState(s => ({
          ...s,
          companies,
          customers,
          products,
          invoices,
          quotations,
          isLoading: false,
          isOnline: true,
        }));
      } else {
        // Fallback to localStorage
        const savedCompanies = localStorage.getItem('concept_companies');
        const savedCustomers = localStorage.getItem('concept_customers');
        const savedProducts = localStorage.getItem('concept_products');
        const savedInvoices = localStorage.getItem('concept_invoices');
        const savedQuotations = localStorage.getItem('concept_quotations');
        
        setState(s => ({
          ...s,
          companies: savedCompanies ? JSON.parse(savedCompanies) : [],
          customers: savedCustomers ? JSON.parse(savedCustomers) : [],
          products: savedProducts ? JSON.parse(savedProducts) : [],
          invoices: savedInvoices ? JSON.parse(savedInvoices) : [],
          quotations: savedQuotations ? JSON.parse(savedQuotations) : [],
          isLoading: false,
          isOnline: false,
        }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setState(s => ({ ...s, isLoading: false }));
    }
  }, []);

  useEffect(() => {
    loadData();
    
    // Apply dark mode
    if (state.isDarkMode) {
      document.documentElement.classList.add('dark');
    }
  }, [loadData, state.isDarkMode]);

  // Navigation
  const navigate = (page: Page) => {
    setState(s => ({ ...s, page }));
    setSidebarOpen(false);
  };

  // Add invoice item
  const addInvoiceItem = () => {
    const newItem: InvoiceItem = {
      description: '',
      hsn: '',
      qty: 1,
      unit: 'Nos',
      rate: 0,
      discount: 0,
      taxableValue: 0,
      gstRate: 18,
      cgst: 0,
      sgst: 0,
      igst: 0,
      taxAmt: 0,
      total: 0,
    };
    setInvoiceForm(f => ({ ...f, items: [...f.items, newItem] }));
  };

  // Update invoice item
  const updateInvoiceItem = (index: number, field: keyof InvoiceItem, value: any) => {
    setInvoiceForm(f => {
      const items = [...f.items];
      items[index] = { ...items[index], [field]: value };
      
      // Recalculate totals
      const qty = field === 'qty' ? value : items[index].qty;
      const rate = field === 'rate' ? value : items[index].rate;
      const discount = field === 'discount' ? value : items[index].discount;
      const gstRate = field === 'gstRate' ? value : items[index].gstRate;
      
      const gross = qty * rate;
      const discountAmt = gross * discount / 100;
      const taxable = gross - discountAmt;
      const taxAmt = taxable * gstRate / 100;
      const isInter = f.supplyType === 'inter';
      
      items[index].taxableValue = taxable;
      items[index].taxAmt = taxAmt;
      items[index].cgst = isInter ? 0 : taxAmt / 2;
      items[index].sgst = isInter ? 0 : taxAmt / 2;
      items[index].igst = isInter ? taxAmt : 0;
      items[index].total = taxable + taxAmt;
      
      return { ...f, items };
    });
  };

  // Remove invoice item
  const removeInvoiceItem = (index: number) => {
    setInvoiceForm(f => ({ ...f, items: f.items.filter((_, i) => i !== index) }));
  };

  // Calculate totals
  const totals = useMemo(() => {
    const f = invoiceForm;
    const subtotal = f.items.reduce((sum, item) => sum + item.qty * item.rate, 0);
    const totalDiscount = f.items.reduce((sum, item) => sum + (item.qty * item.rate * item.discount / 100), 0);
    const taxableValue = f.items.reduce((sum, item) => sum + item.taxableValue, 0);
    const totalTax = f.items.reduce((sum, item) => sum + item.taxAmt, 0);
    const totalCGST = f.items.reduce((sum, item) => sum + item.cgst, 0);
    const totalSGST = f.items.reduce((sum, item) => sum + item.sgst, 0);
    const totalIGST = f.items.reduce((sum, item) => sum + item.igst, 0);
    const beforeRound = taxableValue + totalTax;
    const roundOff = Math.round(beforeRound) - beforeRound;
    const grandTotal = beforeRound + roundOff;
    
    return { subtotal, totalDiscount, taxableValue, totalTax, totalCGST, totalSGST, totalIGST, roundOff, grandTotal };
  }, [invoiceForm]);

  // Generate invoice number
  const generateInvoiceNo = async () => {
    if (!state.selectedCompany) return;
    const no = await getNextInvoiceNo(state.selectedCompany.prefix);
    setInvoiceForm(f => ({ ...f, invoiceNo: no }));
  };

  // Select company
  const selectCompany = (company: Company) => {
    setState(s => ({ ...s, selectedCompany: company }));
    generateInvoiceNo();
  };

  // Save invoice
  const handleSaveInvoice = async () => {
    if (!state.selectedCompany) {
      alert('Please select a company');
      return;
    }
    if (!invoiceForm.customerName) {
      alert('Customer name is required');
      return;
    }
    if (invoiceForm.items.length === 0) {
      alert('Please add at least one item');
      return;
    }

    const invoice: Partial<Invoice> = {
      company_id: state.selectedCompany.id,
      invoice_no: invoiceForm.invoiceNo,
      date: invoiceForm.date,
      supply_type: invoiceForm.supplyType,
      place_of_supply: invoiceForm.placeOfSupply,
      transport: invoiceForm.transport,
      vehicle: invoiceForm.vehicle,
      customer_gstin: invoiceForm.customerGSTIN,
      customer_name: invoiceForm.customerName,
      customer_address: invoiceForm.customerAddress,
      customer_phone: invoiceForm.customerPhone,
      customer_email: invoiceForm.customerEmail,
      customer_state: invoiceForm.customerState,
      items: invoiceForm.items,
      subtotal: totals.subtotal,
      total_discount: totals.totalDiscount,
      taxable_value: totals.taxableValue,
      total_cgst: totals.totalCGST,
      total_sgst: totals.totalSGST,
      total_igst: totals.totalIGST,
      total_tax: totals.totalTax,
      round_off: totals.roundOff,
      grand_total: totals.grandTotal,
      notes: invoiceForm.notes,
      terms: invoiceForm.terms,
      status: invoiceForm.status,
    };

    try {
      if (isSupabaseConfigured()) {
        await saveInvoice(editingInvoice ? { ...invoice, id: editingInvoice.id } : invoice);
      } else {
        // Save to localStorage
        const savedInvoices = JSON.parse(localStorage.getItem('concept_invoices') || '[]');
        if (editingInvoice) {
          const idx = savedInvoices.findIndex((i: Invoice) => i.id === editingInvoice.id);
          if (idx >= 0) savedInvoices[idx] = { ...savedInvoices[idx], ...invoice };
        } else {
          savedInvoices.push({ ...invoice, id: `inv_${Date.now()}`, created_at: new Date().toISOString() });
        }
        localStorage.setItem('concept_invoices', JSON.stringify(savedInvoices));
      }
      
      alert(editingInvoice ? 'Invoice updated!' : 'Invoice saved!');
      resetInvoiceForm();
      loadData();
      navigate('invoiceList');
    } catch (error) {
      console.error('Error saving invoice:', error);
      alert('Error saving invoice');
    }
  };

  // Reset invoice form
  const resetInvoiceForm = () => {
    setInvoiceForm({
      invoiceNo: '',
      date: new Date().toISOString().split('T')[0],
      supplyType: 'intra',
      placeOfSupply: 'West Bengal',
      transport: '',
      vehicle: '',
      customerGSTIN: '',
      customerName: '',
      customerAddress: '',
      customerPhone: '',
      customerEmail: '',
      customerState: 'West Bengal',
      items: [],
      notes: '',
      terms: 'Goods once sold will not be taken back. Payment due within 30 days.',
      status: 'unpaid',
    });
    setEditingInvoice(null);
    setShowPreview(false);
  };

  // Edit invoice
  const editInvoice = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    const company = state.companies.find(c => c.id === invoice.company_id);
    if (company) {
      setState(s => ({ ...s, selectedCompany: company }));
    }
    
    setInvoiceForm({
      invoiceNo: invoice.invoice_no,
      date: invoice.date,
      supplyType: invoice.supply_type,
      placeOfSupply: invoice.place_of_supply || 'West Bengal',
      transport: invoice.transport || '',
      vehicle: invoice.vehicle || '',
      customerGSTIN: invoice.customer_gstin || '',
      customerName: invoice.customer_name,
      customerAddress: invoice.customer_address || '',
      customerPhone: invoice.customer_phone || '',
      customerEmail: invoice.customer_email || '',
      customerState: invoice.customer_state || 'West Bengal',
      items: invoice.items || [],
      notes: invoice.notes || '',
      terms: invoice.terms || '',
      status: invoice.status || 'unpaid',
    });
    
    navigate('newInvoice');
  };

  // Delete invoice
  const handleDeleteInvoice = async (id: string) => {
    if (!confirm('Delete this invoice?')) return;
    
    try {
      if (isSupabaseConfigured()) {
        await deleteInvoice(id);
      } else {
        const savedInvoices = JSON.parse(localStorage.getItem('concept_invoices') || '[]');
        const filtered = savedInvoices.filter((i: Invoice) => i.id !== id);
        localStorage.setItem('concept_invoices', JSON.stringify(filtered));
      }
      loadData();
    } catch (error) {
      console.error('Error deleting invoice:', error);
    }
  };

  // Auto-fill customer
  const autoFillCustomer = (gstin: string) => {
    const customer = state.customers.find(c => c.gstin === gstin);
    if (customer) {
      setInvoiceForm(f => ({
        ...f,
        customerName: customer.name,
        customerAddress: customer.address || '',
        customerPhone: customer.phone || '',
        customerEmail: customer.email || '',
        customerState: customer.state || 'West Bengal',
      }));
    }
  };

  // Fill from product
  const fillFromProduct = (index: number, product: Product) => {
    setInvoiceForm(f => {
      const items = [...f.items];
      items[index] = {
        ...items[index],
        description: product.name,
        hsn: product.hsn,
        unit: product.unit,
        rate: product.rate,
        gstRate: product.gst,
      };
      
      // Recalculate
      const qty = items[index].qty;
      const rate = items[index].rate;
      const discount = items[index].discount;
      const gstRate = items[index].gstRate;
      const gross = qty * rate;
      const discountAmt = gross * discount / 100;
      const taxable = gross - discountAmt;
      const taxAmt = taxable * gstRate / 100;
      const isInter = f.supplyType === 'inter';
      
      items[index].taxableValue = taxable;
      items[index].taxAmt = taxAmt;
      items[index].cgst = isInter ? 0 : taxAmt / 2;
      items[index].sgst = isInter ? 0 : taxAmt / 2;
      items[index].igst = isInter ? taxAmt : 0;
      items[index].total = taxable + taxAmt;
      
      return { ...f, items };
    });
  };

  // Stats
  const stats = useMemo(() => {
    const totalInvoices = state.invoices.length;
    const paidInvoices = state.invoices.filter(i => i.status === 'paid').length;
    const unpaidInvoices = state.invoices.filter(i => i.status === 'unpaid').length;
    const totalSales = state.invoices.reduce((sum, i) => sum + (i.grand_total || 0), 0);
    const paidAmount = state.invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.grand_total || 0), 0);
    
    return { totalInvoices, paidInvoices, unpaidInvoices, totalSales, paidAmount };
  }, [state.invoices]);

  // Chart data
  const companySalesData = useMemo(() => {
    const labels = state.companies.map(c => c.name);
    const data = state.companies.map(c => 
      state.invoices.filter(i => i.company_id === c.id).reduce((sum, i) => sum + (i.grand_total || 0), 0)
    );
    
    return {
      labels,
      datasets: [{
        data,
        backgroundColor: state.companies.map(c => c.color || '#c0392b'),
        borderWidth: 0,
      }],
    };
  }, [state.companies, state.invoices]);

  const monthlySalesData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const last6Months = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthIdx = (currentMonth - i + 12) % 12;
      last6Months.push(monthIdx);
    }
    
    const data = last6Months.map(monthIdx => {
      return state.invoices
        .filter(i => new Date(i.date).getMonth() === monthIdx && new Date(i.date).getFullYear() === new Date().getFullYear())
        .reduce((sum, i) => sum + (i.grand_total || 0), 0);
    });
    
    return {
      labels: last6Months.map(m => months[m]),
      datasets: [{
        label: 'Sales',
        data,
        backgroundColor: 'rgba(192, 57, 43, 0.75)',
        borderRadius: 6,
      }],
    };
  }, [state.invoices]);

  // Render pages
  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <FileText className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalInvoices}</p>
            <p className="text-sm text-gray-500">Total Invoices</p>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <Check className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.paidInvoices}</p>
            <p className="text-sm text-gray-500">Paid</p>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
            <Clock className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.unpaidInvoices}</p>
            <p className="text-sm text-gray-500">Unpaid</p>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            <Receipt className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{formatMoney(stats.totalSales)}</p>
            <p className="text-sm text-gray-500">Total Sales</p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow p-5">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Monthly Sales Trend</h3>
          <div className="h-64">
            <Bar 
              data={monthlySalesData} 
              options={{ 
                responsive: true, 
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
              }} 
            />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Company-wise Sales</h3>
          <div className="h-64 flex items-center justify-center">
            {stats.totalSales > 0 ? (
              <Doughnut 
                data={companySalesData} 
                options={{ 
                  responsive: true, 
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom' } }
                }} 
              />
            ) : (
              <p className="text-gray-500">No sales data</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Invoices</h3>
          <button 
            onClick={() => navigate('invoiceList')}
            className="text-sm text-red-600 hover:text-red-700"
          >
            View All →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice No</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {state.invoices.slice(0, 5).map(invoice => (
                <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3 text-sm font-mono text-red-600">{invoice.invoice_no}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{invoice.customer_name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(invoice.date)}</td>
                  <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900 dark:text-white">₹{formatMoney(invoice.grand_total)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      invoice.status === 'paid' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : invoice.status === 'partial'
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                    }`}>
                      {invoice.status?.toUpperCase() || 'UNPAID'}
                    </span>
                  </td>
                </tr>
              ))}
              {state.invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    No invoices yet. Create your first invoice!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderNewInvoice = () => (
    <div className="space-y-6">
      {/* Company Selection */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Select Company</h3>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {state.companies.map(company => (
              <div 
                key={company.id}
                onClick={() => selectCompany(company)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                  state.selectedCompany?.id === company.id
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-red-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: company.color || '#c0392b' }}
                  >
                    {company.prefix}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{company.name}</p>
                    <p className="text-sm text-gray-500">{company.gstin || 'No GSTIN'}</p>
                  </div>
                  {state.selectedCompany?.id === company.id && (
                    <Check className="w-5 h-5 text-red-600 ml-auto" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Invoice Details */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Invoice Details</h3>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                value={invoiceForm.invoiceNo}
                onChange={(e) => setInvoiceForm(f => ({ ...f, invoiceNo: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="CON-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Invoice Date
              </label>
              <input
                type="date"
                value={invoiceForm.date}
                onChange={(e) => setInvoiceForm(f => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Supply Type
              </label>
              <select
                value={invoiceForm.supplyType}
                onChange={(e) => {
                  setInvoiceForm(f => ({ ...f, supplyType: e.target.value }));
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="intra">Intra-State (CGST+SGST)</option>
                <option value="inter">Inter-State (IGST)</option>
              </select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Place of Supply
              </label>
              <select
                value={invoiceForm.placeOfSupply}
                onChange={(e) => setInvoiceForm(f => ({ ...f, placeOfSupply: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="West Bengal">West Bengal</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Transport Mode
              </label>
              <input
                type="text"
                value={invoiceForm.transport}
                onChange={(e) => setInvoiceForm(f => ({ ...f, transport: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Road / Air / Rail"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Vehicle / LR No
              </label>
              <input
                type="text"
                value={invoiceForm.vehicle}
                onChange={(e) => setInvoiceForm(f => ({ ...f, vehicle: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="WB01A 0000"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Customer Details */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Customer Details</h3>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                value={invoiceForm.customerName}
                onChange={(e) => setInvoiceForm(f => ({ ...f, customerName: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Customer / Company Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                GSTIN
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={invoiceForm.customerGSTIN}
                  onChange={(e) => setInvoiceForm(f => ({ ...f, customerGSTIN: e.target.value.toUpperCase() }))}
                  onBlur={(e) => autoFillCustomer(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white uppercase"
                  placeholder="22AAAAA0000A1Z5"
                  maxLength={15}
                />
                <button
                  type="button"
                  onClick={() => {
                    const cust = state.customers.find(c => c.gstin === invoiceForm.customerGSTIN);
                    if (cust) autoFillCustomer(cust.gstin);
                  }}
                  className="px-3 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg hover:bg-blue-200"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Address
            </label>
            <textarea
              value={invoiceForm.customerAddress}
              onChange={(e) => setInvoiceForm(f => ({ ...f, customerAddress: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Full address..."
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                State
              </label>
              <select
                value={invoiceForm.customerState}
                onChange={(e) => setInvoiceForm(f => ({ ...f, customerState: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="West Bengal">West Bengal</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Phone
              </label>
              <input
                type="text"
                value={invoiceForm.customerPhone}
                onChange={(e) => setInvoiceForm(f => ({ ...f, customerPhone: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Mobile number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={invoiceForm.customerEmail}
                onChange={(e) => setInvoiceForm(f => ({ ...f, customerEmail: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="customer@email.com"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Items / Services</h3>
          <button
            onClick={addInvoiceItem}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Plus className="w-4 h-4" />
            Add Row
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-red-600 text-white">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase w-10">#</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase min-w-[200px]">Description</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase w-24">HSN</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase w-20">Qty</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase w-20">Unit</th>
                <th className="px-3 py-2 text-right text-xs font-medium uppercase w-28">Rate (₹)</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase w-20">Disc%</th>
                <th className="px-3 py-2 text-right text-xs font-medium uppercase w-28">Taxable</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase w-20">GST%</th>
                <th className="px-3 py-2 text-right text-xs font-medium uppercase w-24">Tax Amt</th>
                <th className="px-3 py-2 text-right text-xs font-medium uppercase w-28">Total</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {invoiceForm.items.map((item, index) => (
                <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-3 py-2 text-sm text-gray-500">{index + 1}</td>
                  <td className="px-3 py-2">
                    <div className="relative">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateInvoiceItem(index, 'description', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                        placeholder="Description..."
                        list={`products-list-${index}`}
                      />
                      <datalist id={`products-list-${index}`}>
                        {state.products.map(p => (
                          <option key={p.id} value={p.name} />
                        ))}
                      </datalist>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={item.hsn}
                      onChange={(e) => updateInvoiceItem(index, 'hsn', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      placeholder="HSN"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={item.qty}
                      onChange={(e) => updateInvoiceItem(index, 'qty', parseFloat(e.target.value) || 0)}
                      className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-right"
                      min={0}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={item.unit}
                      onChange={(e) => updateInvoiceItem(index, 'unit', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      placeholder="Unit"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={item.rate}
                      onChange={(e) => updateInvoiceItem(index, 'rate', parseFloat(e.target.value) || 0)}
                      className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-right"
                      min={0}
                      step={0.01}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={item.discount}
                      onChange={(e) => updateInvoiceItem(index, 'discount', parseFloat(e.target.value) || 0)}
                      className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
                      min={0}
                      max={100}
                    />
                  </td>
                  <td className="px-3 py-2 text-right text-sm font-semibold text-gray-900 dark:text-white">
                    ₹{formatMoney(item.taxableValue)}
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={item.gstRate}
                      onChange={(e) => updateInvoiceItem(index, 'gstRate', parseFloat(e.target.value))}
                      className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    >
                      <option value={0}>0%</option>
                      <option value={5}>5%</option>
                      <option value={12}>12%</option>
                      <option value={18}>18%</option>
                      <option value={28}>28%</option>
                    </select>
                  </td>
                  <td className="px-3 py-2 text-right text-sm text-gray-900 dark:text-white">
                    ₹{formatMoney(item.taxAmt)}
                  </td>
                  <td className="px-3 py-2 text-right text-sm font-bold text-gray-900 dark:text-white">
                    ₹{formatMoney(item.total)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      onClick={() => removeInvoiceItem(index)}
                      className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {invoiceForm.items.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-gray-500">
                    No items added. Click "Add Row" to add items.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notes & Totals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Notes / Remarks
            </label>
            <textarea
              value={invoiceForm.notes}
              onChange={(e) => setInvoiceForm(f => ({ ...f, notes: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Payment instructions..."
            />
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Terms & Conditions
            </label>
            <textarea
              value={invoiceForm.terms}
              onChange={(e) => setInvoiceForm(f => ({ ...f, terms: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Tax Summary</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Sub Total</span>
              <span className="font-medium">₹{formatMoney(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total Discount</span>
              <span className="font-medium text-red-600">-₹{formatMoney(totals.totalDiscount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Taxable Value</span>
              <span className="font-medium">₹{formatMoney(totals.taxableValue)}</span>
            </div>
            {invoiceForm.supplyType === 'intra' ? (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">CGST</span>
                  <span className="font-medium">₹{formatMoney(totals.totalCGST)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">SGST</span>
                  <span className="font-medium">₹{formatMoney(totals.totalSGST)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">IGST</span>
                <span className="font-medium">₹{formatMoney(totals.totalIGST)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Round Off</span>
              <span className="font-medium">₹{formatMoney(totals.roundOff)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
              <span className="text-red-600">Grand Total</span>
              <span className="text-red-600">₹{formatMoney(totals.grandTotal)}</span>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Payment Status
            </label>
            <select
              value={invoiceForm.status}
              onChange={(e) => setInvoiceForm(f => ({ ...f, status: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
            </select>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-4">
        <button
          onClick={() => setShowPreview(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Eye className="w-4 h-4" />
          Preview
        </button>
        <button
          onClick={resetInvoiceForm}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <RefreshCw className="w-4 h-4" />
          Clear
        </button>
        <button
          onClick={handleSaveInvoice}
          className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
        >
          <Save className="w-4 h-4" />
          Save Invoice
        </button>
      </div>
    </div>
  );

  const renderInvoiceList = () => (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search invoices..."
              className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <select className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
          </select>
        </div>
        <button
          onClick={() => navigate('newInvoice')}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          <Plus className="w-4 h-4" />
          New Invoice
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice No</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {state.invoices.map(invoice => (
              <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="px-4 py-3 font-mono text-sm text-red-600 font-semibold">{invoice.invoice_no}</td>
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                  <div>{invoice.customer_name}</div>
                  <div className="text-xs text-gray-500">{invoice.customer_gstin || '-'}</div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(invoice.date)}</td>
                <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900 dark:text-white">₹{formatMoney(invoice.grand_total)}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    invoice.status === 'paid' 
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : invoice.status === 'partial'
                      ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                      : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                  }`}>
                    {invoice.status?.toUpperCase() || 'UNPAID'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={() => setShowPreview(true)}
                      className="p-1.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => editInvoice(invoice)}
                      className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteInvoice(invoice.id)}
                      className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {state.invoices.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No invoices found. Create your first invoice!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const [customerForm, setCustomerForm] = useState({
    name: '', gstin: '', address: '', phone: '', email: '', state: 'West Bengal', city: '', pincode: ''
  });
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const handleSaveCustomer = async () => {
    if (!customerForm.name) {
      alert('Customer name is required');
      return;
    }
    try {
      if (isSupabaseConfigured()) {
        await saveCustomer(editingCustomer ? { ...customerForm, id: editingCustomer.id } : customerForm);
      } else {
        const saved = JSON.parse(localStorage.getItem('concept_customers') || '[]');
        if (editingCustomer) {
          const idx = saved.findIndex((c: Customer) => c.id === editingCustomer.id);
          if (idx >= 0) saved[idx] = { ...saved[idx], ...customerForm };
        } else {
          saved.push({ ...customerForm, id: `cust_${Date.now()}`, created_at: new Date().toISOString() });
        }
        localStorage.setItem('concept_customers', JSON.stringify(saved));
      }
      alert(editingCustomer ? 'Customer updated!' : 'Customer saved!');
      setCustomerForm({ name: '', gstin: '', address: '', phone: '', email: '', state: 'West Bengal', city: '', pincode: '' });
      setEditingCustomer(null);
      loadData();
    } catch (error) {
      console.error('Error saving customer:', error);
    }
  };

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerForm({
      name: customer.name || '',
      gstin: customer.gstin || '',
      address: customer.address || '',
      phone: customer.phone || '',
      email: customer.email || '',
      state: customer.state || 'West Bengal',
      city: customer.city || '',
      pincode: customer.pincode || '',
    });
  };

  const handleDeleteCustomer = async (id: string) => {
    if (!confirm('Delete this customer?')) return;
    try {
      if (isSupabaseConfigured()) {
        await deleteCustomer(id);
      } else {
        const saved = JSON.parse(localStorage.getItem('concept_customers') || '[]');
        localStorage.setItem('concept_customers', JSON.stringify(saved.filter((c: Customer) => c.id !== id)));
      }
      loadData();
    } catch (error) {
      console.error('Error deleting customer:', error);
    }
  };

  const renderCustomers = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
          </h3>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name *</label>
              <input
                type="text"
                value={customerForm.name}
                onChange={(e) => setCustomerForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Customer / Company Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">GSTIN</label>
              <input
                type="text"
                value={customerForm.gstin}
                onChange={(e) => setCustomerForm(f => ({ ...f, gstin: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white uppercase"
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
              <input
                type="text"
                value={customerForm.phone}
                onChange={(e) => setCustomerForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Mobile number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input
                type="email"
                value={customerForm.email}
                onChange={(e) => setCustomerForm(f => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">State</label>
              <select
                value={customerForm.state}
                onChange={(e) => setCustomerForm(f => ({ ...f, state: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="West Bengal">West Bengal</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Gujarat">Gujarat</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="Punjab">Punjab</option>
                <option value="Rajasthan">Rajasthan</option>
                <option value="Haryana">Haryana</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City</label>
              <input
                type="text"
                value={customerForm.city}
                onChange={(e) => setCustomerForm(f => ({ ...f, city: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="City"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
            <textarea
              value={customerForm.address}
              onChange={(e) => setCustomerForm(f => ({ ...f, address: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Full address..."
            />
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleSaveCustomer}
              className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
            >
              <Save className="w-4 h-4" />
              {editingCustomer ? 'Update Customer' : 'Save Customer'}
            </button>
            {editingCustomer && (
              <button
                onClick={() => { setEditingCustomer(null); setCustomerForm({ name: '', gstin: '', address: '', phone: '', email: '', state: 'West Bengal', city: '', pincode: '' }); }}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">All Customers ({state.customers.length})</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search customers..."
              className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GSTIN</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">State</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {state.customers.map(customer => (
                <tr key={customer.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{customer.name}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500">{customer.gstin || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{customer.phone || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{customer.state || '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => handleEditCustomer(customer)} className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteCustomer(customer.id)} className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {state.customers.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No customers yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const [productForm, setProductForm] = useState({
    name: '', hsn: '', rate: 0, gst: 18, unit: 'Nos', category: '', description: ''
  });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const handleSaveProduct = async () => {
    if (!productForm.name) {
      alert('Product name is required');
      return;
    }
    try {
      if (isSupabaseConfigured()) {
        await saveProduct(editingProduct ? { ...productForm, id: editingProduct.id } : productForm);
      } else {
        const saved = JSON.parse(localStorage.getItem('concept_products') || '[]');
        if (editingProduct) {
          const idx = saved.findIndex((p: Product) => p.id === editingProduct.id);
          if (idx >= 0) saved[idx] = { ...saved[idx], ...productForm };
        } else {
          saved.push({ ...productForm, id: `prod_${Date.now()}`, created_at: new Date().toISOString() });
        }
        localStorage.setItem('concept_products', JSON.stringify(saved));
      }
      alert(editingProduct ? 'Product updated!' : 'Product saved!');
      setProductForm({ name: '', hsn: '', rate: 0, gst: 18, unit: 'Nos', category: '', description: '' });
      setEditingProduct(null);
      loadData();
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name || '',
      hsn: product.hsn || '',
      rate: product.rate || 0,
      gst: product.gst || 18,
      unit: product.unit || 'Nos',
      category: product.category || '',
      description: product.description || '',
    });
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    try {
      if (isSupabaseConfigured()) {
        await deleteProduct(id);
      } else {
        const saved = JSON.parse(localStorage.getItem('concept_products') || '[]');
        localStorage.setItem('concept_products', JSON.stringify(saved.filter((p: Product) => p.id !== id)));
      }
      loadData();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const renderProducts = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h3>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Name *</label>
              <input
                type="text"
                value={productForm.name}
                onChange={(e) => setProductForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Product name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">HSN Code</label>
              <input
                type="text"
                value={productForm.hsn}
                onChange={(e) => setProductForm(f => ({ ...f, hsn: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="HSN Code"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rate (₹)</label>
              <input
                type="number"
                value={productForm.rate}
                onChange={(e) => setProductForm(f => ({ ...f, rate: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                min={0}
                step={0.01}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">GST %</label>
              <select
                value={productForm.gst}
                onChange={(e) => setProductForm(f => ({ ...f, gst: parseFloat(e.target.value) }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value={0}>0%</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={28}>28%</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unit</label>
              <select
                value={productForm.unit}
                onChange={(e) => setProductForm(f => ({ ...f, unit: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="Nos">Nos</option>
                <option value="Kg">Kg</option>
                <option value="g">g</option>
                <option value="L">L</option>
                <option value="mL">mL</option>
                <option value="mtr">mtr</option>
                <option value="sqft">sqft</option>
                <option value="Hours">Hours</option>
                <option value="Days">Days</option>
                <option value="Box">Box</option>
                <option value="Pkt">Pkt</option>
                <option value="Set">Set</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
              <input
                type="text"
                value={productForm.category}
                onChange={(e) => setProductForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Category"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea
              value={productForm.description}
              onChange={(e) => setProductForm(f => ({ ...f, description: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Optional description..."
            />
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleSaveProduct}
              className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
            >
              <Save className="w-4 h-4" />
              {editingProduct ? 'Update Product' : 'Save Product'}
            </button>
            {editingProduct && (
              <button
                onClick={() => { setEditingProduct(null); setProductForm({ name: '', hsn: '', rate: 0, gst: 18, unit: 'Nos', category: '', description: '' }); }}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">All Products ({state.products.length})</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">HSN</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Rate</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">GST</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {state.products.map(product => (
                <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{product.name}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500">{product.hsn || '-'}</td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900 dark:text-white">₹{formatMoney(product.rate)}</td>
                  <td className="px-4 py-3 text-center text-sm text-gray-500">{product.gst}%</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{product.unit}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => handleEditProduct(product)} className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteProduct(product.id)} className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {state.products.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No products yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderQuotations = () => (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Quotations ({state.quotations.length})</h3>
        <button className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
          <Plus className="w-4 h-4" />
          New Quotation
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quote No</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {state.quotations.map(q => (
              <tr key={q.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="px-4 py-3 font-mono text-sm text-blue-600 font-semibold">{q.quo_no}</td>
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{q.customer_name}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(q.date)}</td>
                <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900 dark:text-white">₹{formatMoney(q.grand_total)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-center gap-2">
                    <button className="p-1.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteQuotation(q.id).then(() => loadData())} className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {state.quotations.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No quotations yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const [companyForm, setCompanyForm] = useState({
    name: '', prefix: '', address: '', phone: '', email: '', gstin: '', state: 'West Bengal', city: '', pincode: '', color: '#c0392b'
  });
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  const handleSaveCompany = async () => {
    if (!companyForm.name || !companyForm.prefix) {
      alert('Company name and prefix are required');
      return;
    }
    try {
      if (isSupabaseConfigured()) {
        await saveCompany(editingCompany ? { ...companyForm, id: editingCompany.id } : companyForm);
      } else {
        const saved = JSON.parse(localStorage.getItem('concept_companies') || '[]');
        if (editingCompany) {
          const idx = saved.findIndex((c: Company) => c.id === editingCompany.id);
          if (idx >= 0) saved[idx] = { ...saved[idx], ...companyForm };
        } else {
          saved.push({ ...companyForm, id: `comp_${Date.now()}`, created_at: new Date().toISOString() });
        }
        localStorage.setItem('concept_companies', JSON.stringify(saved));
      }
      alert(editingCompany ? 'Company updated!' : 'Company saved!');
      setCompanyForm({ name: '', prefix: '', address: '', phone: '', email: '', gstin: '', state: 'West Bengal', city: '', pincode: '', color: '#c0392b' });
      setEditingCompany(null);
      loadData();
    } catch (error) {
      console.error('Error saving company:', error);
    }
  };

  const handleEditCompany = (company: Company) => {
    setEditingCompany(company);
    setCompanyForm({
      name: company.name || '',
      prefix: company.prefix || '',
      address: company.address || '',
      phone: company.phone || '',
      email: company.email || '',
      gstin: company.gstin || '',
      state: company.state || 'West Bengal',
      city: company.city || '',
      pincode: company.pin || '',
      color: company.color || '#c0392b',
    });
  };

  const renderCompanies = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {editingCompany ? 'Edit Company' : 'Add New Company'}
          </h3>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Company Name *</label>
              <input
                type="text"
                value={companyForm.name}
                onChange={(e) => setCompanyForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Company name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Invoice Prefix *</label>
              <input
                type="text"
                value={companyForm.prefix}
                onChange={(e) => setCompanyForm(f => ({ ...f, prefix: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white uppercase"
                placeholder="CON"
                maxLength={5}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">GSTIN</label>
              <input
                type="text"
                value={companyForm.gstin}
                onChange={(e) => setCompanyForm(f => ({ ...f, gstin: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white uppercase"
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
              <input
                type="text"
                value={companyForm.phone}
                onChange={(e) => setCompanyForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Phone"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input
                type="email"
                value={companyForm.email}
                onChange={(e) => setCompanyForm(f => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="email@company.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">State</label>
              <select
                value={companyForm.state}
                onChange={(e) => setCompanyForm(f => ({ ...f, state: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="West Bengal">West Bengal</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City</label>
              <input
                type="text"
                value={companyForm.city}
                onChange={(e) => setCompanyForm(f => ({ ...f, city: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="City"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
              <input
                type="color"
                value={companyForm.color}
                onChange={(e) => setCompanyForm(f => ({ ...f, color: e.target.value }))}
                className="w-full h-10 border border-gray-300 dark:border-gray-600 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
            <textarea
              value={companyForm.address}
              onChange={(e) => setCompanyForm(f => ({ ...f, address: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Full address..."
            />
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleSaveCompany}
              className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
            >
              <Save className="w-4 h-4" />
              {editingCompany ? 'Update Company' : 'Save Company'}
            </button>
            {editingCompany && (
              <button
                onClick={() => { setEditingCompany(null); setCompanyForm({ name: '', prefix: '', address: '', phone: '', email: '', gstin: '', state: 'West Bengal', city: '', pincode: '', color: '#c0392b' }); }}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">All Companies ({state.companies.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Prefix</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GSTIN</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {state.companies.map(company => (
                <tr key={company.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3">
                    <div className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: company.color || '#c0392b' }}>
                      {company.prefix}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{company.name}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500">{company.gstin || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{company.phone || '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => handleEditCompany(company)} className="p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30 rounded">
                        <Edit className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {state.companies.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No companies yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderReports = () => {
    const currentYear = new Date().getFullYear();
    const yearInvoices = state.invoices.filter(i => new Date(i.date).getFullYear() === currentYear);
    const yearSales = yearInvoices.reduce((sum, i) => sum + (i.grand_total || 0), 0);
    const yearTax = yearInvoices.reduce((sum, i) => sum + (i.total_tax || 0), 0);

    const cgstTotal = yearInvoices.reduce((sum, i) => sum + (i.total_cgst || 0), 0);
    const sgstTotal = yearInvoices.reduce((sum, i) => sum + (i.total_sgst || 0), 0);
    const igstTotal = yearInvoices.reduce((sum, i) => sum + (i.total_igst || 0), 0);

    const paidSales = yearInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.grand_total || 0), 0);
    const unpaidSales = yearInvoices.filter(i => i.status === 'unpaid').reduce((sum, i) => sum + (i.grand_total || 0), 0);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Total Invoices</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{yearInvoices.length}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Total Sales ({currentYear})</p>
            <p className="text-2xl font-bold text-green-600">₹{formatMoney(yearSales)}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Total Tax</p>
            <p className="text-2xl font-bold text-blue-600">₹{formatMoney(yearTax)}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Outstanding</p>
            <p className="text-2xl font-bold text-orange-600">₹{formatMoney(unpaidSales)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">GST Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">CGST Collected</span>
                <span className="font-medium">₹{formatMoney(cgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">SGST Collected</span>
                <span className="font-medium">₹{formatMoney(sgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">IGST Collected</span>
                <span className="font-medium">₹{formatMoney(igstTotal)}</span>
              </div>
              <div className="flex justify-between border-t pt-3">
                <span className="text-red-600 font-semibold">Total GST</span>
                <span className="font-bold text-red-600">₹{formatMoney(cgstTotal + sgstTotal + igstTotal)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Payment Status</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">Paid Amount</span>
                <span className="font-medium text-green-600">₹{formatMoney(paidSales)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Unpaid Amount</span>
                <span className="font-medium text-orange-600">₹{formatMoney(unpaidSales)}</span>
              </div>
              <div className="flex justify-between border-t pt-3">
                <span className="font-semibold">Total</span>
                <span className="font-bold">₹{formatMoney(paidSales + unpaidSales)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Invoice Details</h3>
            <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
              <Download className="w-4 h-4" />
              Export Excel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Taxable</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Tax</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {yearInvoices.map(invoice => (
                  <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-3 font-mono text-sm text-red-600">{invoice.invoice_no}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(invoice.date)}</td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{invoice.customer_name}</td>
                    <td className="px-4 py-3 text-sm text-right">₹{formatMoney(invoice.taxable_value)}</td>
                    <td className="px-4 py-3 text-sm text-right">₹{formatMoney(invoice.total_tax)}</td>
                    <td className="px-4 py-3 text-sm text-right font-semibold">₹{formatMoney(invoice.grand_total)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        invoice.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {invoice.status?.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
                {yearInvoices.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No invoices this year</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderPageContent = () => {
    switch (state.page) {
      case 'dashboard':
        return renderDashboard();
      case 'newInvoice':
        return renderNewInvoice();
      case 'invoiceList':
        return renderInvoiceList();
      case 'customers':
        return renderCustomers();
      case 'products':
        return renderProducts();
      case 'quotations':
        return renderQuotations();
      case 'companies':
        return renderCompanies();
      case 'reports':
        return renderReports();
      default:
        return renderDashboard();
    }
  };

  if (state.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-64 bg-gray-900 text-white z-50 transform transition-transform lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="p-4 border-b border-gray-800">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            CONCEPT
          </h1>
          <p className="text-xs text-gray-400 mt-1">Invoice Management</p>
        </div>
        
        <nav className="p-4 space-y-1">
          <button
            onClick={() => navigate('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'dashboard' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <Home className="w-5 h-5" />
            Dashboard
          </button>
          
          <div className="text-xs text-gray-500 uppercase mt-4 mb-2 px-4">Invoices</div>
          
          <button
            onClick={() => navigate('newInvoice')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'newInvoice' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <Plus className="w-5 h-5" />
            New Invoice
          </button>
          
          <button
            onClick={() => navigate('invoiceList')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'invoiceList' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <FileText className="w-5 h-5" />
            All Invoices
          </button>

          <div className="text-xs text-gray-500 uppercase mt-4 mb-2 px-4">Master Data</div>
          
          <button
            onClick={() => navigate('customers')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'customers' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <Users className="w-5 h-5" />
            Customers
          </button>
          
          <button
            onClick={() => navigate('products')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'products' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <Package className="w-5 h-5" />
            Products
          </button>
          
          <button
            onClick={() => navigate('quotations')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'quotations' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <FileCheck className="w-5 h-5" />
            Quotations
          </button>
          
          <button
            onClick={() => navigate('companies')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'companies' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <Building2 className="w-5 h-5" />
            Companies
          </button>
          
          <button
            onClick={() => navigate('reports')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              state.page === 'reports' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            Reports
          </button>
        </nav>
        
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
          <button
            onClick={() => setState(s => ({ ...s, isDarkMode: !s.isDarkMode }))}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 mb-2"
          >
            {state.isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {state.isDarkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
          <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
            {state.isOnline ? (
              <>
                <Cloud className="w-4 h-4 text-green-500" />
                Cloud Sync
              </>
            ) : (
              <>
                <CloudOff className="w-4 h-4 text-orange-500" />
                Local Mode
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <Menu className="w-6 h-6" />
              </button>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {state.page === 'dashboard' && 'Dashboard'}
                {state.page === 'newInvoice' && 'New Tax Invoice'}
                {state.page === 'invoiceList' && 'All Tax Invoices'}
                {state.page === 'customers' && 'Customers'}
                {state.page === 'products' && 'Products / HSN'}
                {state.page === 'quotations' && 'Quotations'}
                {state.page === 'reports' && 'Sales Report'}
                {state.page === 'companies' && 'Companies'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setState(s => ({ ...s, isDarkMode: !s.isDarkMode }))}
                className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg lg:hidden"
              >
                {state.isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          {renderPageContent()}
        </main>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
              <h3 className="text-lg font-semibold">Invoice Preview</h3>
              <button
                onClick={() => setShowPreview(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {/* Simple preview - would need full invoice template */}
              <div className="text-center text-gray-500 py-12">
                <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Invoice Preview</p>
                <p className="text-sm mt-2">Full PDF preview would render here</p>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4 flex justify-end gap-4">
              <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                <Printer className="w-4 h-4" />
                Print
              </button>
              <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
