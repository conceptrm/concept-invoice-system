import { BusinessInfo } from '@/types';

export const BUSINESS_INFO: BusinessInfo = {
  name: 'CONCEPT',
  address: '12B MANOHARPUKUR ROAD, KOL-700026',
  address: '64, Southern Avenue, Kol-29',
  city:'Kolkata',
  state: 'West Bengal',
  gst: '19AAGFC0246G1ZP',
  phone: '+91 9830352671 /9330482155',
  email: 'concept_rm55@ymail.com',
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
