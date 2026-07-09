# 📦 DASHBOARD_COMPLETE_GUIDE.md

```markdown
# 🎯 Arabic E-Commerce Dashboard - Complete Development Guide

**لوحة التحكم العربية للمتجر الإلكتروني - الدليل الشامل للتطوير**

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Design System](#design-system)
4. [Layout Structure](#layout-structure)
5. [Pages Structure](#pages-structure-12-pages)
6. [Modals Structure](#modals-structure-18-modals)
7. [Components](#components)
8. [File Structure](#file-structure)
9. [Code Standards](#code-standards)
10. [RTL Implementation](#rtl-implementation)
11. [Responsive Design](#responsive-design)
12. [Data Structures](#data-structures)
13. [Development Workflow](#development-workflow)
14. [Installation Commands](#installation-commands)
15. [Generation Prompts](#generation-prompts)
16. [Checklist](#checklist)
17. [Best Practices](#best-practices)

---

## 📋 Project Overview

**Project**: Arabic RTL Admin Dashboard for E-Commerce  
**Language**: Arabic (RTL)  
**Framework**: Next.js 14+  
**Styling**: Tailwind CSS + shadcn/ui  
**Type Safety**: TypeScript Strict Mode  
**Total Pages**: 12  
**Total Modals**: 18  
**Total Components**: 40+

### Key Features
- ✅ Full RTL support (Arabic)
- ✅ Responsive (Mobile, Tablet, Desktop, Large)
- ✅ 12 complete pages
- ✅ 18 functional modals
- ✅ Dark/Light mode ready
- ✅ Pixel-perfect design
- ✅ IBM Plex Sans Arabic font
- ✅ Mock data included
- ✅ Accessibility compliant
- ✅ Production-ready

---

## 🏗️ Tech Stack

### Core Technologies
```
- Next.js: 14+ (App Router)
- React: 18+
- TypeScript: 5+ (Strict Mode)
- Tailwind CSS: 3.4+
- shadcn/ui: Latest
```

### Libraries & Dependencies
```
Runtime:
- lucide-react: Icons
- recharts: Charts & Graphs
- @tanstack/react-table: Data tables
- react-hook-form: Form handling
- @hookform/resolvers: Form validation
- zod: Schema validation
- zustand: State management
- date-fns: Date utilities
- clsx + tailwind-merge: Class utilities

Dev:
- ESLint
- Prettier
- TypeScript
```

### Minimum Requirements
```
Node.js: 18+
npm: 9+
```

---

## 🎨 Design System

### Color Palette

```typescript
// Primary Colors
primary: {
  50: '#eff6ff',
  100: '#dbeafe',
  200: '#bfdbfe',
  300: '#93c5fd',
  400: '#60a5fa',
  500: '#3b82f6',
  600: '#2563eb',
  700: '#1d4ed8',
  800: '#1e40af',  // Main Primary Color
  900: '#1e3a8a',  // Dark Primary
}

// Semantic Colors
success: '#10b981'   // Emerald-500
warning: '#f59e0b'   // Amber-500
danger: '#ef4444'    // Red-500
info: '#3b82f6'      // Blue-500

// Neutral Colors
background: '#f1f5f9'    // Slate-100
card: '#ffffff'          // White
border: '#e2e8f0'        // Slate-200
textPrimary: '#0f172a'   // Slate-900
textSecondary: '#64748b' // Slate-500
```

### Typography

```typescript
fontFamily: {
  sans: ['IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
}

fontWeights: {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
}

fontSizes: {
  xs: '0.75rem',     // 12px
  sm: '0.875rem',    // 14px
  base: '1rem',      // 16px
  lg: '1.125rem',    // 18px
  xl: '1.25rem',     // 20px
  '2xl': '1.5rem',   // 24px
  '3xl': '1.875rem', // 28px
}
```

### Spacing System

```typescript
// Base unit: 4px (0.25rem)
spacing: {
  0: '0',
  1: '0.25rem',  // 4px
  2: '0.5rem',   // 8px
  3: '0.75rem',  // 12px
  4: '1rem',     // 16px
  6: '1.5rem',   // 24px (Card padding)
  8: '2rem',     // 32px
  10: '2.5rem',  // 40px
  12: '3rem',    // 48px
}

// Component spacing
cardPadding: '24px'        // p-6
sectionGap: '24px'         // gap-6
pagePadding: '16px-32px'   // responsive
```

### Border Radius

```typescript
borderRadius: {
  sm: '0.5rem',    // 8px (Buttons, Inputs)
  md: '0.75rem',   // 12px (Cards)
  lg: '1rem',      // 16px
  xl: '1.25rem',   // 20px
}

// Usage
cards: 'rounded-xl'       // 12px
buttons: 'rounded-lg'     // 8px
inputs: 'rounded-lg'      // 8px
badges: 'rounded-md'      // 6px
```

### Shadows

```typescript
shadows: {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',     // Cards
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1)',   // Hover
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)', // Modals
}
```

### Animations

```typescript
animations: {
  'fade-in': 'fadeIn 0.2s ease-in-out',
  'scale-in': 'scaleIn 0.2s ease-out',
  'slide-in': 'slideIn 0.3s ease-out',
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
```

---

## 📐 Layout Structure

### Dimensions

```typescript
// Layout measurements
sidebar: {
  desktop: '280px',     // Full width
  collapsed: '70px',    // Icon only
  mobile: '0px',        // Hidden (drawer)
}

topBar: {
  height: '64px',       // 4rem
}

content: {
  maxWidth: '1440px',
  padding: {
    mobile: '16px',     // p-4
    desktop: '32px',    // p-8
  }
}
```

### Responsive Breakpoints

```typescript
breakpoints: {
  mobile: { min: '320px', max: '767px' },
  tablet: { min: '768px', max: '1023px' },
  desktop: { min: '1024px', max: '1439px' },
  large: { min: '1440px' },
}

// Tailwind classes
sm: '640px'
md: '768px'
lg: '1024px'
xl: '1280px'
'2xl': '1440px'
```

### Grid System

```typescript
// Dashboard Stats Grid
grid-cols-1   // Mobile
grid-cols-2   // Tablet
grid-cols-4   // Desktop

// Reviews Grid
grid-cols-1   // Mobile
grid-cols-2   // Tablet
grid-cols-3   // Desktop

// General
12-column base grid system
```

---

## 📊 Pages Structure (12 Pages)

### 1. Dashboard (/)

**Components**:
- 4 StatCards (grid responsive)
- Sales Chart (Bar chart - recharts)
- Recent Orders Table

**Data Display**:
- Growth: 5.23% (green)
- Total Sales: 4,630
- Total Orders: 242
- Revenue: 43,645 ر.س

**Features**:
- Real-time statistics
- Monthly sales visualization
- Quick access to recent orders

---

### 2. Orders Management (/orders)

**Components**:
- PageHeader (title + "New Order" button)
- FilterBar (status, date, search)
- DataTable (sortable, filterable)
- Pagination

**Table Columns**:
- Order ID
- Customer Name
- Date
- Total Amount
- Status (badge)
- Actions (view, edit, delete)

**Modals**:
- OrderModal (create/edit)
- OrderDetailsModal (view details)
- DeleteConfirmModal
- InvoiceModal (view/print invoice)

---

### 3. Products (/products)

**Components**:
- PageHeader (title + "Add Product" button)
- DataTable
- Toggle switches (active/inactive)

**Table Columns**:
- Thumbnail Image
- Product Name
- Price
- Stock Quantity
- Status (toggle)
- Actions

**Modals**:
- ProductModal (create/edit)
- ProductDetailsModal (view details)
- DeleteConfirmModal

---

### 4. Customers (/customers)

**Components**:
- PageHeader (title + "Add Customer" button)
- DataTable

**Table Columns**:
- Customer Name
- Email
- Phone
- Orders Count
- Total Spent
- Registration Date

**Modals**:
- CustomerModal (create/edit)
- CustomerDetailsModal (view details)
- DeleteConfirmModal

---

### 5. Sidebar Settings (/settings/sidebar)

**Components**:
- PageHeader
- Toggle List (show/hide menu items)

**Features**:
- Control sidebar visibility
- Enable/disable menu items
- Reorder menu items

---

### 6. Progress Bars (/settings/progress)

**Components**:
- PageHeader
- Progress Bars (different colors)
- Sliders (control values)
- Save buttons

---

### 7. Static Terms (/settings/terms)

**Components**:
- PageHeader
- Text fields list (editable terms)

**Modals**:
- TermModal (create/edit term)

---

### 8. Coupons (/coupons)

**Components**:
- PageHeader (title + "Add Coupon" button)
- DataTable
- FilterBar

**Table Columns**:
- Coupon Code
- Discount Type (% or fixed)
- Value
- Expiry Date
- Status
- Usage Count
- Actions

**Modals**:
- CouponModal (create/edit)

---

### 9. Reviews (/reviews)

**Components**:
- PageHeader
- Review Cards Grid (2-3 columns)

**Card Content**:
- Product Image
- Customer Name
- Star Rating (1-5)
- Review Text
- Date
- Reply/Delete buttons

**Modals**:
- ReviewReplyModal (reply to review)

---

### 10. System Settings (/settings/system)

**Components**:
- PageHeader
- General Settings (toggles)
- Permissions Table (roles × permissions matrix)

**Settings**:
- Language toggle
- Currency toggle
- Notifications toggle
- Maintenance mode toggle

**Modals**:
- PaymentMethodModal
- ShippingZoneModal

---

### 11. Finance & Invoices (/finance)

**Components**:
- PageHeader
- 3 Large Finance Cards
- Invoices Table

**Finance Cards**:
- Revenue: 12,450.50 ر.س (dark blue)
- Expenses: 3,240.00 ر.س (red)
- Net Profit: 45,000.00 ر.س (green)

**Modals**:
- InvoiceModal (view/print invoice)

---

### 12. Reports (/reports)

**Components**:
- PageHeader
- 4 Report Cards
- Detailed Tables

**Report Cards**:
- Revenue Report
- Expenses Report
- Profit Report
- Orders Report

**Modals**:
- ExportReportModal (export PDF/Excel)

---

## 🪟 Modals Structure (18 Modals)

### Modal Design Specifications

```typescript
// Common Modal Props
interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

// Modal Sizes
sizes: {
  sm: 'max-w-md',    // 448px - Simple forms
  md: 'max-w-lg',    // 512px - Standard forms
  lg: 'max-w-2xl',   // 672px - Complex forms
  xl: 'max-w-4xl',   // 896px - Details/Tables
}

// Modal Styling
background: 'white'
borderRadius: 'rounded-xl'  // 12px
shadow: 'shadow-2xl'
padding: 'p-6'  // 24px
overlay: 'bg-black/50 backdrop-blur-sm'
```

### 1. ProductModal
**Purpose**: Create/Edit Product  
**Fields**:
- Name (text input)
- Price (number input)
- Stock (number input)
- Category (select)
- Image (upload)
- Description (textarea)
- Status (toggle)

### 2. CustomerModal
**Purpose**: Create/Edit Customer  
**Fields**:
- Name (text)
- Email (email)
- Phone (tel)
- Address (textarea)
- Password (password - create only)

### 3. CouponModal
**Purpose**: Create/Edit Coupon  
**Fields**:
- Code (text)
- Discount Type (select: % or fixed)
- Value (number)
- Expiry Date (date picker)
- Minimum Order (number)
- Status (toggle)

### 4. ReviewModal
**Purpose**: Create/Edit Review  
**Fields**:
- Product (select)
- Customer (select)
- Rating (star input 1-5)
- Comment (textarea)
- Date (date picker)

### 5. CategoryModal
**Purpose**: Create/Edit Category  
**Fields**:
- Name (text)
- Description (textarea)
- Image (upload)
- Order/Position (number)

### 6. PaymentMethodModal
**Purpose**: Create/Edit Payment Method  
**Fields**:
- Name (text)
- Type (select)
- Details (textarea)
- Status (toggle)

### 7. ShippingZoneModal
**Purpose**: Create/Edit Shipping Zone  
**Fields**:
- Zone Name (text)
- Price (number)
- Estimated Days (number)

### 8. OrderModal
**Purpose**: Create/Edit Order  
**Fields**:
- Customer (select)
- Products (multi-select with quantities)
- Shipping Address (textarea)
- Payment Method (select)
- Status (select)

### 9. OrderDetailsModal
**Purpose**: View Order Details  
**Display**:
- Order Information
- Customer Details
- Products List
- Pricing Breakdown
- Timeline/Status History

### 10. CustomerDetailsModal
**Purpose**: View Customer Details  
**Display**:
- Personal Information
- Order History
- Total Spent
- Contact Details

### 11. ProductDetailsModal
**Purpose**: View Product Details  
**Display**:
- Product Information
- Images Gallery
- Stock Status
- Pricing
- Reviews Summary

### 12. InvoiceModal
**Purpose**: View/Print Invoice  
**Display**:
- Invoice Header (logo, number, date)
- Customer Information
- Items Table
- Totals (subtotal, tax, total)
- Print button

### 13. DeleteConfirmModal
**Purpose**: Confirm Deletion  
**Display**:
- Warning Icon
- Confirmation Message
- Cancel Button (outline)
- Delete Button (danger)

### 14. ReviewReplyModal
**Purpose**: Reply to Review  
**Fields**:
- Reply Text (textarea)
- Send Button

### 15. TermModal
**Purpose**: Create/Edit Static Term  
**Fields**:
- Key (text)
- Value (text)

### 16. BannerModal
**Purpose**: Create/Edit Banner  
**Fields**:
- Image (upload)
- Link (url)
- Title (text)
- Order/Position (number)

### 17. PageContentModal
**Purpose**: Edit Page Content  
**Fields**:
- Title (text)
- Content (rich text editor)

### 18. ExportReportModal
**Purpose**: Export Report  
**Fields**:
- File Type (select: PDF/Excel)
- Date Range (date range picker)
- Export Button

---

## 🧩 Components

### Layout Components

#### Sidebar
```typescript
interface SidebarProps {}

Features:
- Width: 280px (desktop), 70px (collapsed), drawer (mobile)
- Navigation menu (12 items)
- Active state highlighting
- Collapsible
- Icons from lucide-react
```

#### TopBar
```typescript
interface TopBarProps {}

Features:
- Height: 64px
- Search bar
- Notifications bell (with badge)
- User menu dropdown
- Responsive
```

#### PageHeader
```typescript
interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

Features:
- Page title
- Optional description
- Action button (create new)
- Breadcrumb support
```

---

### Dashboard Components

#### StatCard
```typescript
interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ElementType;
}

Design:
- Background: white
- Padding: p-6 (24px)
- Border radius: rounded-xl
- Shadow: shadow-sm
- Icon in colored circle
- Change percentage (green/red)
```

#### SalesChart
```typescript
interface SalesChartProps {
  data: ChartData[];
}

Features:
- Bar chart (recharts)
- 12 months data
- Responsive
- Arabic labels
```

#### RecentOrders
```typescript
interface RecentOrdersProps {
  orders: Order[];
}

Features:
- Table with 5-7 recent orders
- Compact design
- View all link
```

---

### Table Components

#### DataTable
```typescript
interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
}

Features:
- @tanstack/react-table
- Sortable columns
- Row selection (checkboxes)
- Action buttons per row
- Empty state
- Loading state
- Horizontal scroll (mobile)
```

#### DataTableToolbar
```typescript
Features:
- Search input
- Filter dropdowns
- Reset filters button
- Export button
```

#### DataTablePagination
```typescript
Features:
- Previous/Next buttons
- Page numbers
- Rows per page select
- Arabic text
```

---

### Shared Components

#### StatusBadge
```typescript
interface StatusBadgeProps {
  status: 'success' | 'warning' | 'danger' | 'info';
  label: string;
}

Colors:
- success: green (مكتمل, نشط)
- warning: yellow (قيد المعالجة, معلق)
- danger: red (ملغي, منتهي)
- info: blue (جديد, قيد الشحن)
```

#### ToggleSwitch
```typescript
interface ToggleSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
}

Features:
- shadcn Switch component
- Optional label
- RTL support
```

#### FilterBar
```typescript
interface FilterBarProps {
  onFilterChange: (filters: Filters) => void;
}

Features:
- Search input
- Select dropdowns
- Date range picker
- Reset button
```

#### ReviewCard
```typescript
interface ReviewCardProps {
  review: Review;
  onReply: () => void;
  onDelete: () => void;
}

Features:
- Product thumbnail
- Customer name
- Star rating (1-5)
- Review text
- Date
- Reply/Delete buttons
```

#### FinanceCard
```typescript
interface FinanceCardProps {
  title: string;
  value: number;
  type: 'revenue' | 'expenses' | 'profit';
}

Design:
- Large card
- Colored background
- Big value display
- Icon
```

#### ImageUpload
```typescript
interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
}

Features:
- Drag & drop
- File picker
- Preview
- Remove button
```

---

## 🗂️ File Structure

```
arabic-dashboard/
│
├── public/
│   └── images/
│
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout
│   │   ├── page.tsx                      # Dashboard
│   │   ├── globals.css                   # Global styles
│   │   │
│   │   ├── orders/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   │
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   │
│   │   ├── customers/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   │
│   │   ├── coupons/
│   │   │   └── page.tsx
│   │   │
│   │   ├── reviews/
│   │   │   └── page.tsx
│   │   │
│   │   ├── finance/
│   │   │   ├── page.tsx
│   │   │   └── invoices/[id]/page.tsx
│   │   │
│   │   ├── reports/
│   │   │   └── page.tsx
│   │   │
│   │   └── settings/
│   │       ├── sidebar/page.tsx
│   │       ├── progress/page.tsx
│   │       ├── terms/page.tsx
│   │       ├── system/page.tsx
│   │       ├── payment/page.tsx
│   │       └── shipping/page.tsx
│   │
│   ├── components/
│   │   ├── ui/                           # shadcn components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── select.tsx
│   │   │   ├── table.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── switch.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── toast.tsx
│   │   │   └── tooltip.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── sidebar.tsx
│   │   │   ├── topbar.tsx
│   │   │   ├── page-header.tsx
│   │   │   └── mobile-nav.tsx
│   │   │
│   │   ├── dashboard/
│   │   │   ├── stat-card.tsx
│   │   │   ├── sales-chart.tsx
│   │   │   └── recent-orders.tsx
│   │   │
│   │   ├── tables/
│   │   │   ├── data-table.tsx
│   │   │   ├── data-table-toolbar.tsx
│   │   │   ├── data-table-pagination.tsx
│   │   │   └── data-table-row-actions.tsx
│   │   │
│   │   ├── shared/
│   │   │   ├── status-badge.tsx
│   │   │   ├── toggle-switch.tsx
│   │   │   ├── filter-bar.tsx
│   │   │   ├── review-card.tsx
│   │   │   ├── finance-card.tsx
│   │   │   ├── report-card.tsx
│   │   │   └── image-upload.tsx
│   │   │
│   │   └── modals/
│   │       ├── product-modal.tsx
│   │       ├── customer-modal.tsx
│   │       ├── coupon-modal.tsx
│   │       ├── review-modal.tsx
│   │       ├── category-modal.tsx
│   │       ├── payment-method-modal.tsx
│   │       ├── shipping-zone-modal.tsx
│   │       ├── order-modal.tsx
│   │       ├── order-details-modal.tsx
│   │       ├── customer-details-modal.tsx
│   │       ├── product-details-modal.tsx
│   │       ├── invoice-modal.tsx
│   │       ├── delete-confirm-modal.tsx
│   │       ├── review-reply-modal.tsx
│   │       ├── term-modal.tsx
│   │       ├── banner-modal.tsx
│   │       ├── page-content-modal.tsx
│   │       └── export-report-modal.tsx
│   │
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── constants.ts
│   │   └── validators.ts
│   │
│   ├── types/
│   │   ├── index.ts
│   │   ├── product.ts
│   │   ├── order.ts
│   │   ├── customer.ts
│   │   ├── coupon.ts
│   │   ├── review.ts
│   │   └── settings.ts
│   │
│   ├── data/
│   │   ├── mock-products.ts
│   │   ├── mock-orders.ts
│   │   ├── mock-customers.ts
│   │   ├── mock-coupons.ts
│   │   ├── mock-reviews.ts
│   │   ├── mock-categories.ts
│   │   ├── mock-payment-methods.ts
│   │   ├── mock-shipping-zones.ts
│   │   ├── mock-terms.ts
│   │   ├── mock-banners.ts
│   │   └── mock-invoices.ts
│   │
│   ├── hooks/
│   │   ├── use-modal.ts
│   │   ├── use-table.ts
│   │   └── use-toast.ts
│   │
│   └── store/
│       └── modal-store.ts
│
├── .cursorrules
├── RULES.md
├── PROMPTS.md
├── CHECKLIST.md
├── QUICK_START.md
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
└── README.md
```

---

## 📝 Code Standards

### TypeScript Rules

```typescript
// ✅ DO - Use interfaces and strict types
interface User {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

function getUser(id: string): User {
  // implementation
}

// ❌ DON'T - Avoid any type
function getUser(id: any): any {
  // implementation
}

// ✅ Export all types
export interface Product {
  id: string;
  name: string;
  price: number;
}

// ✅ Use union types
type Status = 'active' | 'inactive' | 'pending';

// ✅ Use generics
function getData<T>(items: T[]): T[] {
  return items;
}
```

### React Rules

```typescript
// ✅ DO - Use functional components with hooks
'use client';

import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}

// ✅ Use TypeScript for props
interface ButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}

export function Button({ label, onClick, variant = 'primary' }: ButtonProps) {
  return <button onClick={onClick} className={variant}>{label}</button>;
}

// ❌ DON'T - Avoid class components
// ❌ DON'T - Avoid implicit any
```

### Tailwind CSS Rules

```typescript
// ✅ DO - Use Tailwind classes
<div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">

// ✅ Use responsive prefixes
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

// ✅ Use semantic colors
<div className="text-primary-900 bg-success text-white">

// ❌ DON'T - Avoid inline styles
<div style={{ backgroundColor: 'white', borderRadius: '12px' }}>

// ❌ DON'T - Avoid arbitrary values (use config)
<div className="w-[123px]">  // Add to tailwind.config.ts instead
```

### Form Handling

```typescript
// ✅ DO - Use react-hook-form + zod
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const schema = z.object({
  name: z.string().min(2, 'الاسم مطلوب'),
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  price: z.number().min(0, 'السعر يجب أن يكون موجب'),
});

type FormData = z.infer<typeof schema>;

export function ProductForm() {
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      price: 0,
    },
  });

  const onSubmit = (data: FormData) => {
    console.log(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>الاسم</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <Button type="submit">حفظ</Button>
    </form>
  );
}
```

### Component Structure

```typescript
// Component file structure
'use client';  // If using hooks

// 1. Imports
import { useState } from 'react';
import { Button } from '@/components/ui/button';

// 2. Types
interface ComponentProps {
  title: string;
  count: number;
}

// 3. Component
export function ComponentName({ title, count }: ComponentProps) {
  // Hooks
  const [state, setState] = useState(count);

  // Handlers
  const handleClick = () => {
    setState(state + 1);
  };

  // Render
  return (
    <div className="...">
      <h2>{title}</h2>
      <p>{state}</p>
      <Button onClick={handleClick}>Click</Button>
    </div>
  );
}

// 4. Export default (optional)
export default ComponentName;
```

---

## 🔄 RTL Implementation

### HTML Setup

```typescript
// app/layout.tsx
<html lang="ar" dir="rtl">
  <body>
    {/* Content */}
  </body>
</html>
```

### CSS Setup

```css
/* globals.css */
html {
  direction: rtl;
  text-align: right;
}

body {
  font-family: 'IBM Plex Sans Arabic', sans-serif;
}
```

### Tailwind RTL

```typescript
// ✅ Tailwind handles RTL automatically with dir="rtl"
<div className="mr-4">  // This becomes margin-left in RTL

// ✅ For explicit control
<div className="rtl:ml-4 ltr:mr-4">

// ✅ Use logical properties
<div className="ps-4 pe-4">  // padding-inline-start/end
<div className="ms-4 me-4">  // margin-inline-start/end
```

### Icon Flipping

```typescript
// Icons that should flip in RTL
<ChevronLeft className="rotate-180" />  // Becomes ChevronRight
<ArrowRight className="rotate-180" />   // Becomes ArrowLeft

// Or use transform
<div className="rtl:[&_svg]:rotate-180">
  <ChevronLeft />
</div>
```

### Text Alignment

```typescript
// All text is right-aligned by default in RTL
<h1 className="text-right">نص عربي</h1>

// For left-aligned (numbers, English)
<p className="text-left">12345</p>
```

---

## 📱 Responsive Design

### Mobile First Approach

```typescript
// ✅ Start with mobile, then add breakpoints
<div className="
  grid           // Mobile: 1 column
  md:grid-cols-2 // Tablet: 2 columns
  lg:grid-cols-4 // Desktop: 4 columns
  gap-4
">
```

### Component Responsive Patterns

#### Sidebar

```typescript
// Mobile (< 768px)
- Hidden by default
- Drawer on demand
- Full screen overlay
- Close on outside click

// Tablet (768px - 1023px)
- Collapsed (70px)
- Icons only
- Expandable on hover

// Desktop (1024px+)
- Full width (280px)
- Always visible
- Collapsible
```

#### Tables

```typescript
// Mobile
<div className="overflow-x-auto">
  <table className="min-w-full">
    {/* Horizontal scroll */}
  </table>
</div>

// Tablet & Desktop
<table className="w-full">
  {/* Full width */}
</table>
```

#### Modals

```typescript
// Mobile
<div className="fixed inset-0 m-4">  // Full screen with margin

// Tablet
<div className="fixed inset-0 m-8 max-w-2xl mx-auto">

// Desktop
<div className="fixed inset-0 flex items-center justify-center">
  <div className="max-w-lg w-full">
    {/* Centered, fixed width */}
  </div>
</div>
```

### Breakpoint Utilities

```typescript
// Hide/show elements
className="hidden md:block"        // Hidden on mobile, visible on tablet+
className="block md:hidden"        // Visible on mobile, hidden on tablet+

// Text sizes
className="text-sm md:text-base lg:text-lg"

// Padding
className="p-4 md:p-6 lg:p-8"

// Grid columns
className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
```

---

## 📊 Data Structures

### Product

```typescript
export interface Product {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  cost: number;
  sku: string;
  barcode?: string;
  stock: number;
  lowStockThreshold: number;
  category: Category;
  categoryId: string;
  images: string[];
  status: 'active' | 'inactive';
  isFeatured: boolean;
  tags: string[];
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### Order

```typescript
export interface Order {
  id: string;
  orderNumber: string;
  customer: Customer;
  customerId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shippingCost: number;
  discount: number;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentMethod: PaymentMethod;
  shippingAddress: Address;
  billingAddress: Address;
  notes?: string;
  trackingNumber?: string;
  shippedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: string;
  product: Product;
  productId: string;
  quantity: number;
  price: number;
  total: number;
}
```

### Customer

```typescript
export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  addresses: Address[];
  ordersCount: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderDate?: Date;
  status: 'active' | 'inactive' | 'blocked';
  notes?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Address {
  id: string;
  label: string;  // Home, Work, etc.
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  isDefault: boolean;
}
```

### Coupon

```typescript
export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderValue: number;
  maxDiscountValue?: number;
  usageLimit?: number;
  usageCount: number;
  validFrom: Date;
  validUntil: Date;
  applicableProducts?: Product[];
  applicableCategories?: Category[];
  status: 'active' | 'inactive' | 'expired';
  createdAt: Date;
  updatedAt: Date;
}
```

### Review

```typescript
export interface Review {
  id: string;
  product: Product;
  productId: string;
  customer: Customer;
  customerId: string;
  rating: number;  // 1-5
  title: string;
  comment: string;
  images: string[];
  isVerifiedPurchase: boolean;
  helpful: number;
  notHelpful: number;
  reply?: ReviewReply;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewReply {
  id: string;
  text: string;
  repliedBy: string;
  repliedAt: Date;
}
```

### Invoice

```typescript
export interface Invoice {
  id: string;
  invoiceNumber: string;
  order: Order;
  orderId: string;
  customer: Customer;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  dueDate: Date;
  paidAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}
```

---

## 🚀 Development Workflow

### Phase 1: Setup (Day 1)

```bash
# 1. Create Next.js project
npx create-next-app@latest arabic-dashboard \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir

# 2. Navigate to project
cd arabic-dashboard

# 3. Initialize shadcn/ui
npx shadcn@latest init

# 4. Install base components
npx shadcn@latest add \
  button \
  card \
  input \
  table \
  badge \
  switch \
  dialog \
  dropdown-menu \
  avatar \
  separator \
  scroll-area \
  tabs \
  toast \
  tooltip \
  select \
  textarea \
  label \
  form

# 5. Install additional packages
npm install \
  lucide-react \
  recharts \
  @tanstack/react-table \
  date-fns \
  zod \
  zustand \
  react-hook-form \
  @hookform/resolvers \
  clsx \
  tailwind-merge

# 6. Run development server
npm run dev
```

### Phase 2: Design System (Day 1-2)

1. Configure `tailwind.config.ts`
2. Setup `globals.css`
3. Add IBM Plex Sans Arabic font
4. Create color variables
5. Setup RTL
6. Create layout components (Sidebar, TopBar)

### Phase 3: Shared Components (Day 2-3)

1. Create Types
2. Create Mock Data
3. Build shared components:
   - StatCard
   - StatusBadge
   - DataTable
   - FilterBar
   - Pagination
   - PageHeader
   - Modal Wrapper

### Phase 4: Pages Development (Day 3-6)

**Day 3**: Dashboard + Orders
**Day 4**: Products + Customers
**Day 5**: Settings pages
**Day 6**: Finance + Reports

### Phase 5: Polish & Testing (Day 7)

1. Responsive testing
2. Performance optimization
3. Accessibility audit
4. Bug fixes
5. Documentation
6. Final review

---

## 📦 Installation Commands

### Complete Setup Script

```bash
#!/bin/bash

# Create project
npx create-next-app@latest arabic-dashboard \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir

cd arabic-dashboard

# Initialize shadcn/ui
npx shadcn@latest init << EOF
default
slate
yes
EOF

# Install all shadcn components
npx shadcn@latest add \
  button \
  card \
  input \
  table \
  badge \
  switch \
  dialog \
  dropdown-menu \
  avatar \
  separator \
  scroll-area \
  tabs \
  toast \
  tooltip \
  select \
  textarea \
  label \
  form \
  checkbox \
  radio-group \
  popover \
  command \
  skeleton

# Install additional dependencies
npm install \
  lucide-react \
  recharts \
  @tanstack/react-table \
  @tanstack/react-query \
  date-fns \
  date-fns-tz \
  zod \
  zustand \
  react-hook-form \
  @hookform/resolvers \
  clsx \
  tailwind-merge \
  class-variance-authority

# Install dev dependencies
npm install -D \
  @types/node \
  @types/react \
  @types/react-dom \
  typescript \
  tailwindcss \
  postcss \
  autoprefixer

echo "✅ Setup complete! Run 'npm run dev' to start."
```

### package.json Scripts

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "lint:fix": "next lint --fix",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,jsx}\"",
    "type-check": "tsc --noEmit",
    "clean": "rm -rf .next node_modules",
    "shadcn:add": "npx shadcn@latest add"
  }
}
```

---

## 📝 Generation Prompts

### Prompt 1: Project Setup & Layout

```
أنت مطور Next.js خبير. أنشئ لي مشروع لوحة تحكم عربية (RTL) لمتجر إلكتروني.

## المتطلبات:
- Next.js 14+ (App Router)
- TypeScript strict
- Tailwind CSS 3.4+
- shadcn/ui
- IBM Plex Sans Arabic font
- RTL layout

## المطلوب إنشاؤه:

1. **tailwind.config.ts** مع:
   - ألوان مخصصة (primary: #1e40af, success: #10b981, warning: #f59e0b, danger: #ef4444)
   - خط IBM Plex Sans Arabic
   - Border radius مخصص

2. **globals.css** مع:
   - متغيرات CSS للألوان
   - RTL direction
   - Custom scrollbar
   - Font family

3. **Root Layout** (app/layout.tsx) مع:
   - HTML dir="rtl" lang="ar"
   - IBM Plex Sans Arabic font
   - Sidebar + TopBar + Main Content structure

4. **Sidebar Component** مع:
   - عرض 280px (قابل للطي لـ 70px)
   - قائمة تنقل لـ 12 صفحة
   - أيقونات lucide-react
   - Active state highlighting
   - Responsive (drawer على الموبايل)

5. **TopBar Component** مع:
   - ارتفاع 64px
   - Search bar
   - Notifications bell
   - User menu

6. **lib/utils.ts** مع:
   - cn() function
   - formatCurrency() function
   - formatDate() function

## ملاحظات:
- استخدم shadcn components
- جميع النصوص بالعربية
- Responsive design
- الكود كامل وجاهز للتشغيل

أعطني الكود الكامل لكل ملف.
```

### Prompt 2: Shared Components & Types

```
الآن أنشئ المكونات المشتركة والأنواع والبيانات الوهمية:

## 1. Types (src/types/index.ts)
أنشئ interfaces لـ:
- Product, Order, Customer, Coupon, Review
- Category, PaymentMethod, ShippingZone, Invoice
- كل interface مع جميع الحقول المطلوبة

## 2. Mock Data (src/data/)
أنشئ ملفات منفصلة مع 15-20 عنصر وهمي لكل نوع:
- mock-products.ts
- mock-orders.ts
- mock-customers.ts
- mock-coupons.ts
- mock-reviews.ts
- mock-invoices.ts

## 3. Shared Components

### StatCard
- Props: title, value, change, changeLabel, icon
- Design: bg-white, rounded-xl, shadow-sm, p-6
- Icon in colored circle
- Change percentage (green/red)

### StatusBadge
- Props: status (success/warning/danger/info), label
- Colors: green, yellow, red, blue

### DataTable
- استخدام @tanstack/react-table
- Sortable headers
- Row checkboxes
- Action buttons
- Empty state
- Loading state
- Responsive (horizontal scroll on mobile)

### FilterBar
- Search input
- Dropdown selects
- Date range picker
- Reset button

### Pagination
- Arabic text
- Previous/Next buttons
- Page numbers

### PageHeader
- Props: title, description, action (button)
- Breadcrumb support

### Modal Wrapper
- Props: open, onOpenChange, title, children, footer, size
- استخدام shadcn Dialog
- Overlay with blur
- Close button
- Responsive sizing (sm/md/lg/xl)

## ملاحظات:
- TypeScript strict
- Props interfaces واضحة
- shadcn-based
- Responsive
- RTL-friendly
- بيانات وهمية كافية

أعطني كل ملف في كود كامل.
```

### Prompt 3: Dashboard & Main Pages

```
الآن أنشئ أول 4 شاشات رئيسية:

## صفحة 1: Dashboard (/)
- 4 StatCards في الأعلى (grid: 4/2/1 أعمدة)
  * النمو: 5.23% (أخضر)
  * المبيعات: 4,630
  * الطلبات: 242
  * الإيرادات: 43,645 ر.س
- Bar Chart (recharts) - المبيعات الشهرية (12 شهر)
- جدول آخر الطلبات (5-7 طلبات)

## صفحة 2: Orders (/orders)
- PageHeader: "إدارة الطلبات" + زر "طلب جديد"
- FilterBar: حالة الطلب, التاريخ, البحث
- DataTable: رقم الطلب, العميل, التاريخ, المبلغ, الحالة, الإجراءات
- Pagination
- Modals:
  * OrderModal (إضافة/تعديل)
  * OrderDetailsModal (عرض التفاصيل)
  * DeleteConfirmModal
  * InvoiceModal (عرض الفاتورة)

## صفحة 3: Products (/products)
- PageHeader: "المنتجات" + زر "إضافة منتج"
- DataTable: صورة مصغرة, الاسم, السعر, المخزون, الحالة (toggle), الإجراءات
- Modals:
  * ProductModal (إضافة/تعديل)
  * ProductDetailsModal (عرض التفاصيل)
  * DeleteConfirmModal

## صفحة 4: Customers (/customers)
- PageHeader: "العملاء" + زر "إضافة عميل"
- DataTable: الاسم, البريد, الهاتف, عدد الطلبات, إجمالي المشتريات, التاريخ
- Modals:
  * CustomerModal (إضافة/تعديل)
  * CustomerDetailsModal (عرض التفاصيل)
  * DeleteConfirmModal

## ملاحظات الـ Modals:
- استخدام shadcn Dialog
- Forms بـ react-hook-form + zod
- Validation messages بالعربية
- أزرار: إلغاء (outline) + حفظ (primary)
- Loading state عند الحفظ
- Toast notifications

## ملاحظات عامة:
- بيانات وهمية من ملفات mock
- كل صفحة في ملف منفصل
- Responsive كامل
- RTL كامل
- الكود كامل وجاهز

أعطني الكود الكامل لكل صفحة و modal.
```

### Prompt 4: Settings & Features Pages

```
أنشئ الشاشات من 5 إلى 9:

## صفحة 5: Sidebar Settings (/settings/sidebar)
- عنوان: "الحكم بالقائمة الجانبية"
- قائمة ToggleSwitches للتحكم في ظهور عناصر القائمة
- كل عنصر: اسم + toggle + أيقونة

## صفحة 6: Progress Bars (/settings/progress)
- عنوان: "الحكم بالباررات"
- عدة progress bars بألوان مختلفة
- Sliders للتحكم في القيم
- أزرار حفظ

## صفحة 7: Static Terms (/settings/terms)
- عنوان: "الحكم بالمصطلحات الثابتة"
- قائمة حقول نصية قابلة للتعديل
- Modal: TermModal (إضافة/تعديل مصطلح)

## صفحة 8: Coupons (/coupons)
- عنوان: "كوبونات الخصم"
- DataTable: الكود, نوع الخصم, القيمة, تاريخ الانتهاء, الحالة, الإجراءات
- Modal: CouponModal (إضافة/تعديل كوبون)

## صفحة 9: Reviews (/reviews)
- عنوان: "التقييمات"
- Grid من ReviewCards (2-3 أعمدة)
- كل بطاقة: صورة المنتج, اسم العميل, النجوم (1-5), التعليق, التاريخ, أزرار الرد/الحذف
- Modal: ReviewReplyModal (الرد على تقييم)

## ملاحظات:
- نفس البنية والـ styling
- بيانات وهمية كافية (10-15 عنصر)
- Responsive
- Modals تعمل بشكل صحيح
- Forms مع validation

أعطني الكود الكامل لكل صفحة و modal.
```

### Prompt 5: Finance, Reports & Final Touches

```
أنشئ آخر 3 شاشات واللمسات النهائية:

## صفحة 10: System Settings (/settings/system)
- عنوان: "إعدادات النظام"
- أقسام:
  * إعدادات عامة (toggles للغة, العملة, الإشعارات, الصيانة)
  * جدول الصلاحيات (الأدوار × الصلاحيات - checkboxes matrix)
- Modals:
  * PaymentMethodModal (إضافة/تعديل طريقة دفع)
  * ShippingZoneModal (إضافة/تعديل منطقة شحن)

## صفحة 11: Finance (/finance)
- عنوان: "المالية والفواتير"
- 3 FinanceCards كبيرة:
  * الإيرادات: 12,450.50 ر.س (أزرق داكن - bg-primary-900)
  * المصروفات: 3,240.00 ر.س (أحمر)
  * صافي الربح: 45,000.00 ر.س (أخضر)
- جدول الفواتير الأخيرة
- Modal: InvoiceModal (عرض/طباعة فاتورة)

## صفحة 12: Reports (/reports)
- عنوان: "إدارة التقارير"
- 4 ReportCards: إيرادات, مصروفات, أرباح, طلبات
- جداول مفصلة لكل تقرير
- Modal: ExportReportModal (تصدير PDF/Excel مع date range)

## اللمسات النهائية:

1. **Loading States**:
   - Skeleton screens لكل صفحة
   - Loading spinners للأزرار

2. **Error Handling**:
   - Error boundaries
   - Not-found page
   - Error messages بالعربية

3. **Navigation**:
   - جميع الروابط تعمل بين الصفحات
   - Active states في الـ sidebar
   - Breadcrumbs

4. **Interactions**:
   - Hover effects على الأزرار والبطاقات
   - Transitions ناعمة
   - Toast notifications

5. **Responsive Testing**:
   - Mobile (320px+): Sidebar drawer, single column
   - Tablet (768px+): Collapsed sidebar, 2 columns
   - Desktop (1024px+): Full sidebar, 3-4 columns
   - Large (1440px+): Max width container

6. **Performance**:
   - Lazy loading للـ modals
   - Code splitting
   - Image optimization

## ملاحظات:
- اختبر كل صفحة
- RTL في كل مكان
- نفس الـ design system
- الكود كامل وجاهز للإنتاج

أعطني الكود النهائي الكامل.
```

### Prompt 6: Polish & Documentation

```
المرحلة الأخيرة: التحسينات والتوثيق

## 1. Responsive Enhancements
تأكد من:
- Mobile: Sidebar drawer, full-screen modals, horizontal table scroll
- Tablet: Collapsed sidebar, 2-column grids
- Desktop: Full features
- All breakpoints tested

## 2. Accessibility
- ARIA labels على جميع العناصر التفاعلية
- Keyboard navigation (Tab, Enter, Escape)
- Focus management في الـ modals
- Screen reader support
- Color contrast WCAG AA

## 3. Animations
- Modal open/close animations (fade + scale)
- Page transitions
- Hover effects
- Loading skeletons
- Toast slide-in

## 4. Empty States
- جداول فارغة: أيقونة + نص + زر إجراء
- قوائم فارغة: رسالة ودية

## 5. Error States
- Form validation errors بالعربية
- Network errors
- Not found states

## 6. Documentation
أنشئ README.md يحتوي على:
- نظرة عامة على المشروع
- كيفية التثبيت والتشغيل
- هيكل المجلدات
- قائمة الـ pages
- قائمة الـ components
- قائمة الـ modals
- كيفية إضافة صفحة جديدة
- كيفية إضافة modal جديد
- قائمة الـ commands

## 7. Final Checklist
- [ ] جميع الـ 12 صفحة تعمل
- [ ] جميع الـ 18 modal تعمل
- [ ] Responsive على جميع الأجهزة
- [ ] RTL كامل
- [ ] TypeScript strict (لا يوجد any)
- [ ] لا يوجد console errors
- [ ] Performance optimized
- [ ] Accessibility compliant

أعطني الكود النهائي مع التوثيق الكامل.
```

---

## ✅ Checklist

### Phase 1: Setup (Day 1)
- [ ] Create Next.js project
- [ ] Install shadcn/ui
- [ ] Configure Tailwind with custom colors
- [ ] Add IBM Plex Sans Arabic font
- [ ] Create base layout (Sidebar + TopBar)
- [ ] Install base shadcn components

### Phase 2: Components (Day 2)
- [ ] Create Types
- [ ] Create Mock Data
- [ ] Create StatCard
- [ ] Create StatusBadge
- [ ] Create DataTable
- [ ] Create FilterBar
- [ ] Create Pagination
- [ ] Create PageHeader
- [ ] Create Modal Wrapper

### Phase 3: Main Pages (Day 3-4)
- [ ] Dashboard page
- [ ] Orders page + modals
- [ ] Products page + modals
- [ ] Customers page + modals

### Phase 4: Settings (Day 5)
- [ ] Sidebar Settings
- [ ] Progress Bars
- [ ] Static Terms + modal
- [ ] Coupons + modal
- [ ] Reviews + modal

### Phase 5: Finance & Reports (Day 6)
- [ ] System Settings
- [ ] Finance page + invoice modal
- [ ] Reports page + export modal

### Phase 6: Polish (Day 7)
- [ ] Responsive testing
- [ ] Performance optimization
- [ ] Accessibility audit
- [ ] Final polish
- [ ] Documentation

### Final Testing
- [ ] All 12 pages working
- [ ] All 18 modals working
- [ ] Responsive on all devices
- [ ] Full RTL support
- [ ] TypeScript strict (no any)
- [ ] No console errors
- [ ] Performance optimized
- [ ] Accessibility compliant

---

## 🌟 Best Practices

### Performance

```typescript
// ✅ Use 'use client' only when necessary
'use client';  // Only for components using hooks

// ✅ Lazy load modals
import dynamic from 'next/dynamic';
const ProductModal = dynamic(() => import('./modals/product-modal'), {
  loading: () => <Skeleton />
});

// ✅ Use React.memo for expensive components
export const DataTable = React.memo(({ data, columns }: Props) => {
  return <Table>...</Table>;
});

// ✅ Optimize images
import Image from 'next/image';
<Image src="/logo.png" alt="Logo" width={100} height={100} priority />

// ✅ Use skeleton loaders
<Skeleton className="h-4 w-[250px]" />
```

### Accessibility

```typescript
// ✅ ARIA labels
<button aria-label="إغلاق النافذة">X</button>

// ✅ Keyboard navigation
<button 
  onClick={handleClick}
  onKeyDown={(e) => e.key === 'Enter' && handleClick()}
  tabIndex={0}
>
  Click me
</button>

// ✅ Focus management in modals
useEffect(() => {
  if (isOpen) {
    firstInputRef.current?.focus();
  }
}, [isOpen]);

// ✅ Screen reader support
<div role="alert" aria-live="polite">
  تم الحفظ بنجاح
</div>

// ✅ Color contrast (WCAG AA)
// Use tools like WebAIM Contrast Checker
```

### Code Quality

```typescript
// ✅ No any type
interface User {
  id: string;  // Not: id: any
}

// ✅ Export types
export interface Product {
  id: string;
}

// ✅ Use const
const MAX_ITEMS = 100;  // Not: let MAX_ITEMS = 100

// ✅ Destructure props
export function Component({ title, count }: ComponentProps) {
  // Not: export function Component(props: ComponentProps)
}

// ✅ Keep components small (< 200 lines)
// Split large components into smaller ones

// ✅ Single responsibility
// Each component should do one thing
```

### Testing

```typescript
// ✅ Test responsive on all breakpoints
// Chrome DevTools: Toggle device toolbar
// Test: 320px, 768px, 1024px, 1440px

// ✅ Test RTL layout
// Verify all text is right-aligned
// Verify icons flip correctly

// ✅ Test modals
// Open/close with mouse
// Open/close with keyboard (Enter, Escape)
// Focus trap works

// ✅ Test forms
// Validation messages appear
// Success/error states
// Loading states

// ✅ Test tables
// Sorting works
// Filtering works
// Pagination works
// Horizontal scroll on mobile
```

---

## 📚 Resources

### Documentation
- [Next.js Docs](https://nextjs.org/docs)
- [React Docs](https://react.dev)
- [TypeScript Docs](https://www.typescriptlang.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com)
- [@tanstack/react-table](https://tanstack.com/table)
- [React Hook Form](https://react-hook-form.com)
- [Zod](https://zod.dev)
- [Recharts](https://recharts.org)
- [Lucide Icons](https://lucide.dev)

### Tools
- [Figma Design](link-to-figma)
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)
- [axe DevTools](https://www.deque.com/axe/devtools/)

### Learning Resources
- [Next.js Learn](https://nextjs.org/learn)
- [Tailwind CSS Course](https://tailwindcss.com/course)
- [TypeScript Tutorial](https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html)

---

## 🔧 Troubleshooting

### Common Issues

**Issue**: Fonts not loading
```bash
# Solution: Ensure IBM Plex Sans Arabic is imported
import { IBM_Plex_Sans_Arabic } from 'next/font/google';

const ibmPlex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
});
```

**Issue**: RTL not working
```bash
# Solution: Ensure dir="rtl" is set
<html lang="ar" dir="rtl">
```

**Issue**: shadcn components not working
```bash
# Solution: Reinitialize shadcn
npx shadcn@latest init
```

**Issue**: TypeScript errors
```bash
# Solution: Run type check
npm run type-check

# Fix strict mode errors by adding proper types
```

**Issue**: Tailwind styles not applying
```bash
# Solution: Check content paths in tailwind.config.ts
content: [
  './pages/**/*.{ts,tsx}',
  './components/**/*.{ts,tsx}',
  './app/**/*.{ts,tsx}',
  './src/**/*.{ts,tsx}',
]
```

---

## 📞 Support

For issues or questions:
- Check the documentation
- Review the troubleshooting section
- Check GitHub issues
- Ask in community forums

---

**Last Updated**: 2026-06-08  
**Version**: 1.0.0  
**Author**: Development Team  
**License**: MIT

---

**🎉 Happy Coding!**
```

---

## 🎯 كيفية استخدام هذا الملف

1. **احفظ الملف** باسم `DASHBOARD_COMPLETE_GUIDE.md` في جذر المشروع

2. **استخدمه كمرجع شامل** أثناء التطوير

3. **اتبع الـ Prompts** بالترتيب لتوليد الكود

4. **راجع الـ Checklist** لتتبع التقدم

5. **ارجع للأقسام المختلفة** عند الحاجة:
   - Design System للألوان والـ Typography
   - Components للمكونات الجاهزة
   - Data Structures للـ Types
   - Prompts لتوليد الكود

---

**هذا الملف يحتوي على كل ما تحتاجه لبناء لوحة التحكم بنجاح!** 🚀