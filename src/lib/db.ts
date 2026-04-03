// Database API for Concept Invoice System
import { getSupabase, isSupabaseConfigured } from './supabase';

// Types
export interface Company {
  id: string;
  name: string;
  prefix: string;
  color: string;
  gstin: string;
  pan: string;
  address: string;
  city: string;
  state: string;
  pin: string;
  phone: string;
  email: string;
  bank: string;
  accno: string;
  ifsc: string;
  branch: string;
  upi: string;
  logo?: string;
  signature?: string;
  stamp?: string;
  invoice_count: number;
  financial_year: string;
}

export interface Customer {
  id: string;
  name: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  city: string;
  pincode: string;
}

export interface Product {
  id: string;
  name: string;
  hsn: string;
  unit: string;
  rate: number;
  gst: number;
  description: string;
  category: string;
}

export interface InvoiceItem {
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  discount: number;
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  taxAmt: number;
  total: number;
}

export interface Invoice {
  id: string;
  company_id: string;
  company?: Company;
  invoice_no: string;
  inv_type: string;
  inv_template: string;
  date: string;
  supply_type: string;
  place_of_supply: string;
  transport: string;
  vehicle: string;
  customer_gstin: string;
  customer_name: string;
  customer_address: string;
  customer_phone: string;
  customer_email: string;
  customer_state: string;
  same_ship: boolean;
  ship_name: string;
  ship_address: string;
  ship_state: string;
  items: InvoiceItem[];
  subtotal: number;
  total_discount: number;
  taxable_value: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_tax: number;
  round_off: number;
  grand_total: number;
  notes: string;
  terms: string;
  status: string;
  cancel_reason?: string;
  cancelled_at?: string;
  payments?: Payment[];
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  date: string;
  amount: number;
  mode: string;
  ref_no: string;
  note: string;
}

export interface Quotation {
  id: string;
  company_id: string;
  company?: Company;
  quo_no: string;
  date: string;
  valid_until: string;
  status: string;
  customer_name: string;
  customer_gstin: string;
  customer_phone: string;
  customer_email: string;
  customer_address: string;
  customer_state: string;
  items: InvoiceItem[];
  subtotal: number;
  total_discount: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  grand_total: number;
  notes: string;
  terms: string;
}

export interface ProformaInvoice {
  id: string;
  company_id: string;
  company?: Company;
  pi_no: string;
  date: string;
  valid_until: string;
  supply_type: string;
  place_of_supply: string;
  status: string;
  template: string;
  cust_gstin: string;
  cust_name: string;
  cust_phone: string;
  cust_email: string;
  cust_state: string;
  cust_addr: string;
  items: InvoiceItem[];
  subtotal: number;
  total_discount: number;
  taxable_value: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_tax: number;
  grand_total: number;
  notes: string;
  terms: string;
}

export interface ServiceRecord {
  id: string;
  customer_name: string;
  model: string;
  serial: string;
  ton: string;
  type: string;
  gas_type: string;
  install_date: string;
  last_service: string;
  next_service: string;
  notes: string;
  location: string;
}

export interface Technician {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  specialisation: string;
}

export interface TCRPart {
  name: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface TCR {
  id: string;
  company_id: string;
  technician_id: string;
  tcr_no: string;
  date: string;
  time: string;
  next_date: string;
  status: string;
  cust_name: string;
  cust_phone: string;
  cust_addr: string;
  equip_type: string;
  model: string;
  serial: string;
  capacity: string;
  gas_type: string;
  location: string;
  complaint: string;
  work_done: string;
  parts: TCRPart[];
  labour: number;
  visiting: number;
  gas_chrg: number;
  other_chrg: number;
  other_chrg_desc: string;
  discount: number;
  parts_tot: number;
  grand_total: number;
  pay_status: string;
  tech_pay_status: string;
  collected: number;
  remarks: string;
}

export interface Challan {
  id: string;
  company_id: string;
  challan_no: string;
  date: string;
  status: string;
  cust_name: string;
  cust_gstin: string;
  cust_phone: string;
  cust_addr: string;
  cust_state: string;
  transport: string;
  vehicle: string;
  ref_inv: string;
  purpose: string;
  items: any[];
  total_qty: number;
  total_amt: number;
  notes: string;
}

// Helper to format date
export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

export const formatMoney = (n: number): string => {
  if (!n && n !== 0) return '0.00';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(n);
};

// =============================================
// COMPANIES API
// =============================================
export const fetchCompanies = async (): Promise<Company[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('companies')
    .select('*')
    .order('name');
  if (error) throw error;
  return data || [];
};

export const saveCompany = async (company: Partial<Company>): Promise<Company> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (company.id) {
    const { data, error } = await supabase!
      .from('companies')
      .update({ ...company, updated_at: new Date().toISOString() })
      .eq('id', company.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('companies')
      .insert(company)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

// =============================================
// CUSTOMERS API
// =============================================
export const fetchCustomers = async (): Promise<Customer[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('customers')
    .select('*')
    .order('name');
  if (error) throw error;
  return data || [];
};

export const saveCustomer = async (customer: Partial<Customer>): Promise<Customer> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (customer.id) {
    const { data, error } = await supabase!
      .from('customers')
      .update({ ...customer, updated_at: new Date().toISOString() })
      .eq('id', customer.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('customers')
      .insert(customer)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteCustomer = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('customers').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// PRODUCTS API
// =============================================
export const fetchProducts = async (): Promise<Product[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('products')
    .select('*')
    .order('name');
  if (error) throw error;
  return data || [];
};

export const saveProduct = async (product: Partial<Product>): Promise<Product> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (product.id) {
    const { data, error } = await supabase!
      .from('products')
      .update({ ...product, updated_at: new Date().toISOString() })
      .eq('id', product.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('products')
      .insert(product)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteProduct = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('products').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// INVOICES API
// =============================================
export const fetchInvoices = async (): Promise<Invoice[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('invoices')
    .select('*, payments(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const saveInvoice = async (invoice: Partial<Invoice>): Promise<Invoice> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  // Extract payments and handle separately
  const { payments, ...invoiceData } = invoice;
  
  if (invoice.id) {
    const { data, error } = await supabase!
      .from('invoices')
      .update({ ...invoiceData, updated_at: new Date().toISOString() })
      .eq('id', invoice.id)
      .select()
      .single();
    if (error) throw error;
    
    // Save payments if provided
    if (payments && Array.isArray(payments)) {
      // Delete existing payments
      await supabase!.from('payments').delete().eq('invoice_id', invoice.id);
      
      // Insert new payments
      for (const payment of payments) {
        await supabase!.from('payments').insert({
          ...payment,
          invoice_id: invoice.id
        });
      }
    }
    
    return data;
  } else {
    const { data, error } = await supabase!
      .from('invoices')
      .insert(invoiceData)
      .select()
      .single();
    if (error) throw error;
    
    // Save payments if provided
    if (payments && Array.isArray(payments) && data.id) {
      for (const payment of payments) {
        await supabase!.from('payments').insert({
          ...payment,
          invoice_id: data.id
        });
      }
    }
    
    return data;
  }
};

export const deleteInvoice = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('invoices').delete().eq('id', id);
  if (error) throw error;
};

export const getNextInvoiceNo = async (prefix: string): Promise<string> => {
  if (!isSupabaseConfigured()) {
    // Fallback to local counter
    const counterKey = `invoice_counter_${prefix}`;
    const current = parseInt(localStorage.getItem(counterKey) || '0') + 1;
    localStorage.setItem(counterKey, current.toString());
    return `${prefix}-${String(current).padStart(3, '0')}`;
  }
  
  const supabase = getSupabase();
  
  // Get current counter
  const { data: counter, error: counterError } = await supabase!
    .from('invoice_counters')
    .select('counter')
    .eq('id', prefix)
    .single();
  
  if (counterError || !counter) {
    // Create counter if not exists
    await supabase!.from('invoice_counters').upsert({ id: prefix, counter: 1 });
    return `${prefix}-001`;
  }
  
  const nextCounter = (counter.counter || 0) + 1;
  await supabase!
    .from('invoice_counters')
    .update({ counter: nextCounter, updated_at: new Date().toISOString() })
    .eq('id', prefix);
  
  return `${prefix}-${String(nextCounter).padStart(3, '0')}`;
};

// =============================================
// PAYMENTS API
// =============================================
export const savePayment = async (payment: Partial<Payment>): Promise<Payment> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (payment.id) {
    const { data, error } = await supabase!
      .from('payments')
      .update(payment)
      .eq('id', payment.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('payments')
      .insert(payment)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deletePayment = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('payments').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// QUOTATIONS API
// =============================================
export const fetchQuotations = async (): Promise<Quotation[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('quotations')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const saveQuotation = async (quotation: Partial<Quotation>): Promise<Quotation> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (quotation.id) {
    const { data, error } = await supabase!
      .from('quotations')
      .update({ ...quotation, updated_at: new Date().toISOString() })
      .eq('id', quotation.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('quotations')
      .insert(quotation)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteQuotation = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('quotations').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// PROFORMA INVOICES API
// =============================================
export const fetchProformaInvoices = async (): Promise<ProformaInvoice[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('proforma_invoices')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const saveProformaInvoice = async (pi: Partial<ProformaInvoice>): Promise<ProformaInvoice> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (pi.id) {
    const { data, error } = await supabase!
      .from('proforma_invoices')
      .update({ ...pi, updated_at: new Date().toISOString() })
      .eq('id', pi.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('proforma_invoices')
      .insert(pi)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteProformaInvoice = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('proforma_invoices').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// SERVICE HISTORY API
// =============================================
export const fetchServiceHistory = async (): Promise<ServiceRecord[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('service_history')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const saveServiceRecord = async (record: Partial<ServiceRecord>): Promise<ServiceRecord> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (record.id) {
    const { data, error } = await supabase!
      .from('service_history')
      .update({ ...record, updated_at: new Date().toISOString() })
      .eq('id', record.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('service_history')
      .insert(record)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteServiceRecord = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('service_history').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// TECHNICIANS API
// =============================================
export const fetchTechnicians = async (): Promise<Technician[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('technicians')
    .select('*')
    .order('name');
  if (error) throw error;
  return data || [];
};

export const saveTechnician = async (tech: Partial<Technician>): Promise<Technician> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (tech.id) {
    const { data, error } = await supabase!
      .from('technicians')
      .update({ ...tech, updated_at: new Date().toISOString() })
      .eq('id', tech.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('technicians')
      .insert(tech)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteTechnician = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('technicians').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// TCR API
// =============================================
export const fetchTCRs = async (): Promise<TCR[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('tcr')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const saveTCR = async (tcr: Partial<TCR>): Promise<TCR> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (tcr.id) {
    const { data, error } = await supabase!
      .from('tcr')
      .update({ ...tcr, updated_at: new Date().toISOString() })
      .eq('id', tcr.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('tcr')
      .insert(tcr)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteTCR = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('tcr').delete().eq('id', id);
  if (error) throw error;
};

// =============================================
// CHALLANS API
// =============================================
export const fetchChallans = async (): Promise<Challan[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase!
    .from('challans')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const saveChallan = async (challan: Partial<Challan>): Promise<Challan> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const supabase = getSupabase();
  
  if (challan.id) {
    const { data, error } = await supabase!
      .from('challans')
      .update({ ...challan, updated_at: new Date().toISOString() })
      .eq('id', challan.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase!
      .from('challans')
      .insert(challan)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};

export const deleteChallan = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabase();
  const { error } = await supabase!.from('challans').delete().eq('id', id);
  if (error) throw error;
};
