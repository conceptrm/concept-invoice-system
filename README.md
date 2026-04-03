# Concept Invoice System

A cloud-based invoice management system for businesses with multiple companies.

## Features

- **Multi-Company Support** - Manage invoices for multiple businesses (CONCEPT, JHARNA REFRIGERATION, RM ENTERPRISE)
- **Tax Invoices** - Create GST-compliant tax invoices with CGST/SGST or IGST
- **Customers & Products** - Manage your customer database and product catalog
- **Quotations** - Create and manage quotations
- **Reports** - GST summary, sales reports, payment status
- **Cloud Sync** - Data syncs across all devices via Supabase
- **Dark Mode** - Toggle between light and dark themes
- **Responsive** - Works on desktop, tablet, and mobile

## Quick Setup

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up (free)
2. Click **New Project**
3. Give it a name (e.g., "Concept Invoice")
4. Set a strong database password - **save this!**
5. Select a region closest to you
6. Wait for project to create (~2 minutes)

### 2. Run Database Schema

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click **New Query**
3. Copy the entire contents of `supabase/schema.sql`
4. Paste into the SQL Editor
5. Click **Run**

This creates all tables with sample data (3 companies, 1 customer, 8 products).

### 3. Get API Keys

1. Go to **Settings** → **API** in Supabase
2. Find these values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

### 4. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Replace the values with your actual Supabase credentials.

### 5. Run Locally

```bash
cd inventory-billing-tool
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel (Free)

### Option 1: One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/inventory-billing-tool)

### Option 2: Manual Deploy

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Sign up/Login with GitHub
4. Click **New Project**
5. Import your GitHub repository
6. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your anon key
7. Click **Deploy**

Your app will be live at `https://your-project.vercel.app`

## Usage

1. **Select Company** - Choose which company to create invoice for (top of New Invoice page)
2. **Add Customer** - Either type manually or use saved customers
3. **Add Items** - Add products/services with GST rates
4. **Save Invoice** - Invoice is saved and synced to cloud
5. **View All** - See all invoices in the list with search/filter

## Offline Mode

If Supabase is not configured, the app automatically falls back to localStorage. Data will only be available on that device.

## Tech Stack

- **Framework**: Next.js 14
- **UI**: Tailwind CSS
- **Charts**: Chart.js + react-chartjs-2
- **Database**: Supabase (PostgreSQL)
- **Icons**: Lucide React
- **PDF**: html2canvas + jsPDF

## File Structure

```
inventory-billing-tool/
├── src/
│   ├── app/
│   │   └── page.tsx          # Main React application
│   └── lib/
│       ├── supabase.ts       # Supabase client
│       └── db.ts             # Database operations
├── supabase/
│   └── schema.sql            # Database schema
├── .env.local.example        # Environment template
└── package.json
```

## Support

For issues or feature requests, create an issue on GitHub.
