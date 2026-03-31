import * as XLSX from 'xlsx';
import { InventoryItem } from '@/types';

export const downloadAsExcel = (data: InventoryItem[], filename: string = 'inventory') => {
  const ws = XLSX.utils.json_to_sheet(data.map((item, index) => ({
    'Sr. No.': index + 1,
    'Material Code': item.materialCode,
    'Material Description': item.materialDescription,
    'DP': item.dp,
    'MRP': item.mrp,
    'Qty': item.qty,
    'Date of Billing': item.dateOfBilling,
  })));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
  
  const colWidths = [
    { wch: 8 },
    { wch: 15 },
    { wch: 30 },
    { wch: 10 },
    { wch: 10 },
    { wch: 8 },
    { wch: 15 },
  ];
  ws['!cols'] = colWidths;

  XLSX.writeFile(wb, `${filename}.xlsx`);
};

export const downloadAsCSV = (data: InventoryItem[], filename: string = 'inventory') => {
  const ws = XLSX.utils.json_to_sheet(data.map((item, index) => ({
    'Sr. No.': index + 1,
    'Material Code': item.materialCode,
    'Material Description': item.materialDescription,
    'DP': item.dp,
    'MRP': item.mrp,
    'Qty': item.qty,
    'Date of Billing': item.dateOfBilling,
  })));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Inventory');

  XLSX.writeFile(wb, `${filename}.csv`);
};

export const parseExcelOrCSV = (file: File): Promise<InventoryItem[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const inventoryItems: InventoryItem[] = jsonData.map((row: any, index: number) => ({
          id: `imported-${Date.now()}-${index}`,
          materialCode: row['Material Code'] || row['materialCode'] || row['Material_Code'] || '',
          materialDescription: row['Material Description'] || row['materialDescription'] || row['Description'] || '',
          dp: parseFloat(row['DP'] || row['dp'] || row['Dealer Price'] || 0),
          mrp: parseFloat(row['MRP'] || row['mrp'] || row['MRP'] || 0),
          qty: parseInt(row['Qty'] || row['qty'] || row['Quantity'] || row['quantity'] || 0),
          dateOfBilling: row['Date of Billing'] || row['dateOfBilling'] || row['Date'] || new Date().toISOString().split('T')[0],
        }));

        resolve(inventoryItems);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsBinaryString(file);
  });
};
