# Inventory & Billing Tool

A professional inventory management and invoice generation tool built with Next.js, deployable on Vercel.

## Features

- **Inventory Management**
  - Add, edit, delete inventory items
  - Import from Excel (.xlsx) or CSV files
  - Export to Excel or CSV
  - Search by Material Code or Description
  - Stock quantity tracking with low stock indicators

- **Invoice Generation**
  - Generate invoices with auto-incrementing numbers
  - Invoice number format: `BusinessName/FinancialYear/001`
  - Support for multiple items per invoice
  - Automatic stock reduction on invoice creation
  - CGST/SGST tax calculations (9% each)
  - Print-ready invoice preview
  - Amount in words (Indian Rupees format)

- **Settings**
  - Customizable business information
  - GST number, address, contact details

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd inventory-billing-tool

# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## Deployment to Vercel

1. Push this code to a GitHub repository

2. Go to [vercel.com](https://vercel.com)

3. Click "Import Project"

4. Select your GitHub repository

5. Click "Deploy"

Your app will be live at `https://your-project.vercel.app`

## Configuration

Edit `src/lib/utils.ts` to update your business information:

```typescript
export const BUSINESS_INFO: BusinessInfo = {
  name: 'Your Business Name',
  address: '123 Business Street',
  city: 'City Name',
  state: 'State',
  gst: 'GSTIN123456789',
  phone: '+91 9876543210',
  email: 'business@email.com',
};
```

## Excel/CSV Import Format

Your Excel/CSV file should have these columns:

| Material Code | Material Description | DP | MRP | Qty | Date of Billing |
|--------------|---------------------|-----|-----|-----|-----------------|

Alternative column names also supported:
- Material Code: `materialCode`, `Material_Code`
- Material Description: `materialDescription`, `Description`
- DP: `dp`, `Dealer Price`
- MRP: `mrp`, `MRP`
- Qty: `qty`, `Quantity`, `quantity`
- Date of Billing: `dateOfBilling`, `Date`

## Data Storage

On Vercel (serverless), data is stored in the `/data` directory. Note that Vercel's ephemeral filesystem means data may be lost on redeployment. For production use, consider:

1. Using a database like PostgreSQL/MongoDB
2. Using Vercel's KV storage
3. Periodic data exports

For local development, data persists in the `data/` folder.

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- xlsx (Excel/CSV parsing)
- Lucide React (icons)

## License

MIT
