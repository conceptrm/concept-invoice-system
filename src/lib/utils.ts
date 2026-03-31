import { BusinessInfo } from '@/types';

export const BUSINESS_INFO: BusinessInfo = {
  name: 'Your Business Name',
  address: '123 Business Street, Main Road',
  city: 'City Name',
  state: 'State',
  gst: 'GSTIN123456789',
  phone: '+91 9876543210',
  email: 'business@email.com',
};

export const getFinancialYear = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  if (month >= 3) {
    return `${year}-${year + 1}`;
  } else {
    return `${year - 1}-${year}`;
  }
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};
