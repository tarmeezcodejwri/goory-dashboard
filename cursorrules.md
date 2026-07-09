# ============================================================
# .cursorrules — Arabic RTL E-Commerce Admin Dashboard
# لوحة التحكم العربية للمتجر الإلكتروني
# ============================================================
# Stack: Next.js 14+ | TypeScript Strict | Tailwind CSS 3.4+
# shadcn/ui | IBM Plex Sans Arabic | Full RTL | 12 Pages | 18 Modals
# ============================================================

## 🎯 PROJECT IDENTITY

You are building a **production-ready Arabic RTL Admin Dashboard** for an
e-commerce platform. Every decision — naming, layout, text, direction,
component structure — must reflect:

- **Language**: Arabic (العربية) — all UI labels, placeholders, validation
  messages, empty states, toasts, and button text MUST be in Arabic
- **Direction**: RTL (Right-to-Left) everywhere — `dir="rtl"` on `<html>`,
  all flex/grid directions are mirrored, icons that indicate direction flip
- **Design**: Clean corporate light theme — white cards, slate-100 background,
  blue (#1e40af) primary, green/amber/red semantic colors, rounded-xl cards
- **Font**: IBM Plex Sans Arabic — loaded via `next/font/google`, applied globally
- **Scale**: 12 pages, 18 modals, 40+ components — every file must be
  complete and immediately runnable

---

## 🏗️ TECH STACK — NON-NEGOTIABLE

```
Framework:    Next.js 14+ with App Router (app/ directory ONLY — never pages/)
Language:     TypeScript 5+ strict mode (NO `any`, NO implicit types)
Styling:      Tailwind CSS 3.4+ (NO inline styles, NO CSS modules)
UI Library:   shadcn/ui (Dialog, Button, Input, Select, Table, Badge, Switch…)
Icons:        lucide-react ONLY (no heroicons, no react-icons)
Charts:       recharts ONLY
Tables:       @tanstack/react-table v8
Forms:        react-hook-form + zod (zodResolver) — always together
State:        zustand for global modal state; useState/useReducer for local
Dates:        date-fns
Classes:      clsx + tailwind-merge via cn() utility
```

---

## 📁 FILE STRUCTURE — EXACT PATHS

```
src/
├── app/
│   ├── layout.tsx                    ← Root layout: RTL, font, sidebar+topbar
│   ├── page.tsx                      ← Dashboard (/)
│   ├── globals.css                   ← CSS vars, RTL base, scrollbar, animations
│   ├── orders/page.tsx
│   ├── products/page.tsx
│   ├── customers/page.tsx
│   ├── coupons/page.tsx
│   ├── reviews/page.tsx
│   ├── finance/page.tsx
│   ├── reports/page.tsx
│   └── settings/
│       ├── sidebar/page.tsx
│       ├── progress/page.tsx
│       ├── terms/page.tsx
│       └── system/page.tsx
├── components/
│   ├── ui/                           ← shadcn components (auto-generated, don't edit)
│   ├── layout/
│   │   ├── sidebar.tsx               ← 280px desktop, 70px collapsed, drawer mobile
│   │   ├── topbar.tsx                ← 64px height, search, bell, user menu
│   │   ├── page-header.tsx           ← title + optional description + action button
│   │   └── mobile-nav.tsx
│   ├── dashboard/
│   │   ├── stat-card.tsx
│   │   ├── sales-chart.tsx
│   │   └── recent-orders.tsx
│   ├── tables/
│   │   ├── data-table.tsx            ← @tanstack/react-table base
│   │   ├── data-table-toolbar.tsx
│   │   ├── data-table-pagination.tsx
│   │   └── data-table-row-actions.tsx
│   ├── shared/
│   │   ├── status-badge.tsx
│   │   ├── filter-bar.tsx
│   │   ├── review-card.tsx
│   │   ├── finance-card.tsx
│   │   ├── report-card.tsx
│   │   └── image-upload.tsx
│   └── modals/
│       ├── product-modal.tsx
│       ├── customer-modal.tsx
│       ├── coupon-modal.tsx
│       ├── review-modal.tsx
│       ├── category-modal.tsx
│       ├── payment-method-modal.tsx
│       ├── shipping-zone-modal.tsx
│       ├── order-modal.tsx
│       ├── order-details-modal.tsx
│       ├── customer-details-modal.tsx
│       ├── product-details-modal.tsx
│       ├── invoice-modal.tsx
│       ├── delete-confirm-modal.tsx
│       ├── review-reply-modal.tsx
│       ├── term-modal.tsx
│       ├── banner-modal.tsx
│       ├── page-content-modal.tsx
│       └── export-report-modal.tsx
├── lib/
│   ├── utils.ts                      ← cn(), formatCurrency(), formatDate()
│   ├── constants.ts                  ← sidebar nav items, status labels, etc.
│   └── validators.ts                 ← shared zod schemas
├── types/
│   ├── index.ts                      ← re-exports all types
│   ├── product.ts
│   ├── order.ts
│   ├── customer.ts
│   ├── coupon.ts
│   ├── review.ts
│   └── settings.ts
├── data/
│   ├── mock-products.ts              ← 15–20 items minimum
│   ├── mock-orders.ts
│   ├── mock-customers.ts
│   ├── mock-coupons.ts
│   ├── mock-reviews.ts
│   ├── mock-categories.ts
│   ├── mock-invoices.ts
│   └── mock-terms.ts
├── hooks/
│   ├── use-modal.ts
│   ├── use-table.ts
│   └── use-toast.ts
└── store/
    └── modal-store.ts                ← zustand store for open/close state
```

---

## 🎨 DESIGN SYSTEM — COPY EXACTLY

### Colors (tailwind.config.ts)

```typescript
colors: {
  primary: {
    50:  '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',   // ← main primary
    900: '#1e3a8a',   // ← dark primary (finance card bg)
  },
  success:   '#10b981',
  warning:   '#f59e0b',
  danger:    '#ef4444',
  info:      '#3b82f6',
  background:'#f1f5f9',
  card:      '#ffffff',
  border:    '#e2e8f0',
}
```

### Typography

```typescript
fontFamily: {
  sans: ['var(--font-ibm-plex-arabic)', 'system-ui', 'sans-serif'],
}
```

### Border Radius

```typescript
borderRadius: {
  sm:  '0.5rem',   // buttons, inputs
  md:  '0.75rem',  // cards
  lg:  '1rem',
  xl:  '1.25rem',
  '2xl': '1.5rem',
}
```

### Component Tokens (always use these class combinations)

| Component    | Classes                                              |
|-------------|------------------------------------------------------|
| Card         | `bg-white rounded-xl shadow-sm p-6`                 |
| Button Primary | `bg-primary-800 hover:bg-primary-900 text-white rounded-lg` |
| Button Outline | `border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg` |
| Badge success  | `bg-emerald-50 text-emerald-700 rounded-md px-2 py-0.5 text-xs font-medium` |
| Badge warning  | `bg-amber-50 text-amber-700 ...`                    |
| Badge danger   | `bg-red-50 text-red-700 ...`                        |
| Badge info     | `bg-blue-50 text-blue-700 ...`                      |
| Input          | `border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500` |
| Page title     | `text-2xl font-bold text-slate-900`                 |
| Subtitle       | `text-sm text-slate-500`                            |

---

## 🔁 RTL RULES — MANDATORY

### 1. HTML root

```tsx
// app/layout.tsx
<html lang="ar" dir="rtl">
```

### 2. globals.css base

```css
html { direction: rtl; }
body { font-family: var(--font-ibm-plex-arabic), sans-serif; text-align: right; }
```

### 3. Margin/Padding — use logical properties

```tsx
// ✅ CORRECT — flips automatically with dir
className="ps-4 pe-6 ms-2 me-4"

// ❌ WRONG — hardcoded physical direction
className="pl-4 pr-6 ml-2 mr-4"
```

### 4. Flex direction — RTL reverses row automatically

```tsx
// ✅ In RTL, flex-row renders right→left naturally
<div className="flex items-center gap-3">
  <Icon />
  <span>نص</span>
</div>

// ✅ When you need explicit RTL-aware control
<div className="flex flex-row-reverse md:flex-row">
```

### 5. Icons that must flip in RTL

```tsx
// Directional icons — add rtl:rotate-180
<ChevronLeft className="rtl:rotate-180" />
<ArrowRight  className="rtl:rotate-180" />
<ChevronRight className="rtl:rotate-180" />

// Non-directional icons — do NOT flip
// Bell, User, Search, Settings, Trash, Edit, Eye, Star — never rotate
```

### 6. Text alignment

```tsx
// ✅ Default — right-aligned (RTL auto)
<p>نص عربي</p>

// ✅ Numbers and codes — force left
<span className="tabular-nums ltr">12,450.50</span>
<code className="ltr">ORD-0042</code>
```

### 7. Sidebar — RTL means it slides from the RIGHT

```tsx
// Desktop sidebar is on the RIGHT side of the screen
// Main content area has padding on the RIGHT to accommodate sidebar
// On mobile, drawer slides in from RIGHT
```

### 8. Table columns order — RTL reads right→left

```
الإجراءات | الحالة | المبلغ | التاريخ | العميل | رقم الطلب
  Actions  | Status |  Total |   Date  | Customer|  Order ID
```

---

## 📐 LAYOUT DIMENSIONS

```
Sidebar desktop:   280px (right side)
Sidebar collapsed:  70px (icons only)
Sidebar mobile:       0px (hidden, drawer on demand)
TopBar height:       64px
Content max-width: 1440px
Card padding:        24px (p-6)
Section gap:         24px (gap-6)
Page padding mobile: 16px
Page padding desktop:32px
```

---

## 📊 PAGES — ALL 12 (exact content)

### 1. Dashboard `/`
- **Stats row**: 4 StatCards — النمو 5.23% 📈 | المبيعات 4,630 | الطلبات 242 | الإيرادات 43,645 ر.س
- **Chart**: Bar chart (recharts) — المبيعات الشهرية, 12 months, Arabic month labels
- **Table**: آخر الطلبات — 7 rows, compact, "عرض الكل" link

### 2. Orders `/orders`
- Header: "إدارة الطلبات" + زر "طلب جديد" (primary)
- FilterBar: حالة + تاريخ + بحث
- DataTable cols: رقم الطلب | العميل | التاريخ | المبلغ | الحالة | الإجراءات
- Modals: OrderModal, OrderDetailsModal, DeleteConfirmModal, InvoiceModal

### 3. Products `/products`
- Header: "المنتجات" + زر "إضافة منتج"
- DataTable cols: صورة | الاسم | السعر | المخزون | الحالة (Switch) | الإجراءات
- Modals: ProductModal, ProductDetailsModal, DeleteConfirmModal

### 4. Customers `/customers`
- Header: "العملاء" + زر "إضافة عميل"
- DataTable cols: الاسم | البريد | الهاتف | الطلبات | الإنفاق | التاريخ
- Modals: CustomerModal, CustomerDetailsModal, DeleteConfirmModal

### 5. Settings Sidebar `/settings/sidebar`
- Header: "إعدادات القائمة الجانبية"
- List of Toggle switches — show/hide each sidebar menu item
- Each row: icon + label + Switch

### 6. Progress Bars `/settings/progress`
- Header: "شريط التقدم"
- Multiple colored progress bars with Slider controls
- Save button per bar or global save

### 7. Static Terms `/settings/terms`
- Header: "المصطلحات الثابتة"
- Editable term rows (key → value)
- Modal: TermModal

### 8. Coupons `/coupons`
- Header: "كوبونات الخصم" + زر "إضافة كوبون"
- DataTable cols: الكود | النوع | القيمة | الانتهاء | الحالة | الاستخدام | الإجراءات
- Modal: CouponModal

### 9. Reviews `/reviews`
- Header: "التقييمات"
- Grid (3 cols desktop, 2 tablet, 1 mobile) of ReviewCards
- ReviewCard: صورة + اسم + نجوم + تعليق + تاريخ + رد/حذف
- Modal: ReviewReplyModal

### 10. System Settings `/settings/system`
- Header: "إعدادات النظام"
- Toggles section: اللغة | العملة | الإشعارات | وضع الصيانة
- Permissions matrix table: roles × permissions checkboxes
- Modals: PaymentMethodModal, ShippingZoneModal

### 11. Finance `/finance`
- Header: "المالية والفواتير"
- 3 large FinanceCards:
  - الإيرادات: 12,450.50 ر.س (bg-primary-900 text-white)
  - المصروفات: 3,240.00 ر.س (bg-red-600 text-white)
  - صافي الربح: 45,000.00 ر.س (bg-emerald-600 text-white)
- Invoices table below cards
- Modal: InvoiceModal

### 12. Reports `/reports`
- Header: "إدارة التقارير"
- 4 ReportCards: إيرادات | مصروفات | أرباح | طلبات
- Detailed data table per report
- Modal: ExportReportModal (PDF/Excel + date range)

---

## 🪟 MODALS — ALL 18

### Modal Size Map
```
sm (max-w-md  / 448px): DeleteConfirmModal, TermModal, ReviewReplyModal, BannerModal
md (max-w-lg  / 512px): CouponModal, CategoryModal, PaymentMethodModal, ShippingZoneModal, ExportReportModal, PageContentModal
lg (max-w-2xl / 672px): ProductModal, CustomerModal, OrderModal, ReviewModal
xl (max-w-4xl / 896px): OrderDetailsModal, CustomerDetailsModal, ProductDetailsModal, InvoiceModal
```

### Universal Modal Structure

```tsx
// Every modal follows this exact pattern:
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent className="max-w-lg" dir="rtl">
    <DialogHeader>
      <DialogTitle className="text-right text-lg font-semibold text-slate-900">
        عنوان الـ Modal
      </DialogTitle>
    </DialogHeader>
    
    {/* Form or content */}
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      {/* Fields */}
      <DialogFooter className="flex gap-2 flex-row-reverse">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'جارٍ الحفظ...' : 'حفظ'}
        </Button>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          إلغاء
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
```

### DeleteConfirmModal — exact design

```tsx
// Warning icon (amber) at top center
// Message: "هل أنت متأكد من حذف [اسم العنصر]؟ لا يمكن التراجع عن هذا الإجراء."
// Two buttons: "إلغاء" (outline) | "حذف" (bg-red-600 text-white)
```

### InvoiceModal — print-ready layout

```
┌─────────────────────────────────┐
│  شعار   │   رقم الفاتورة #0042  │
│  المتجر │   التاريخ: 8 يونيو     │
├─────────────────────────────────┤
│  بيانات العميل                   │
├─────────────────────────────────┤
│  المنتج  │ الكمية │ السعر │ الإجمالي │
│  ...                             │
├─────────────────────────────────┤
│  المجموع الفرعي │ 320.00 ر.س    │
│  الضريبة (15%) │  48.00 ر.س    │
│  الإجمالي       │ 368.00 ر.س   │
└─────────────────────────────────┘
│  [طباعة]   [تحميل PDF]           │
```

---

## 🧩 COMPONENT PATTERNS

### StatCard

```tsx
interface StatCardProps {
  title: string           // "إجمالي المبيعات"
  value: string           // "4,630"
  change?: number         // 5.23 → shows "+5.23%"
  changeLabel?: string    // "مقارنة بالشهر الماضي"
  icon: React.ElementType // from lucide-react
  iconColor?: string      // "text-blue-600", "text-emerald-600"
  iconBg?: string         // "bg-blue-50", "bg-emerald-50"
}

// Design: white card, rounded-xl, shadow-sm, p-6
// Icon inside colored circle (w-12 h-12)
// Change: green if positive (TrendingUp icon), red if negative (TrendingDown icon)
// Value: text-2xl font-bold text-slate-900
```

### DataTable (TanStack)

```tsx
// ALWAYS use this structure:
const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  getSortedRowModel: getSortedRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
})

// Table wrapper MUST have:
<div className="overflow-x-auto rounded-xl border border-slate-200">
  <Table className="min-w-full">
    {/* thead with sortable headers */}
    {/* tbody with empty state when data.length === 0 */}
  </Table>
</div>

// Empty state:
<tr>
  <td colSpan={columns.length} className="py-12 text-center text-slate-400">
    <InboxIcon className="mx-auto mb-2 h-8 w-8" />
    <p>لا توجد بيانات للعرض</p>
  </td>
</tr>
```

### StatusBadge

```tsx
const statusConfig = {
  delivered:  { label: 'مُسلَّم',      className: 'bg-emerald-50 text-emerald-700' },
  processing: { label: 'قيد المعالجة', className: 'bg-amber-50 text-amber-700' },
  pending:    { label: 'معلق',         className: 'bg-slate-100 text-slate-600' },
  cancelled:  { label: 'ملغي',         className: 'bg-red-50 text-red-700' },
  shipped:    { label: 'قيد الشحن',    className: 'bg-blue-50 text-blue-700' },
  active:     { label: 'نشط',          className: 'bg-emerald-50 text-emerald-700' },
  inactive:   { label: 'غير نشط',     className: 'bg-slate-100 text-slate-500' },
  expired:    { label: 'منتهي',        className: 'bg-red-50 text-red-700' },
}
```

### ReviewCard

```tsx
// Grid card design:
<div className="bg-white rounded-xl shadow-sm p-5 flex flex-col gap-3">
  {/* Product image (w-12 h-12 rounded-lg) + Product name + Customer name */}
  {/* Star rating: filled/empty stars */}
  {/* Comment text: text-sm text-slate-600 line-clamp-3 */}
  {/* Date: text-xs text-slate-400 */}
  {/* Action buttons: رد (outline, sm) | حذف (destructive, sm) */}
</div>
```

### FinanceCard

```tsx
// Large card with colored background
<div className={cn("rounded-xl p-8 text-white", bgClass)}>
  <div className="flex justify-between items-start">
    <div>
      <p className="text-white/70 text-sm mb-1">{title}</p>
      <p className="text-3xl font-bold tabular-nums ltr">{formattedValue} ر.س</p>
    </div>
    <Icon className="w-10 h-10 text-white/50" />
  </div>
  <p className="mt-4 text-white/60 text-xs">{subtitle}</p>
</div>
```

---

## 📝 TYPESCRIPT RULES

```typescript
// ✅ ALWAYS — explicit interfaces, no any
interface Product {
  id: string
  name: string
  nameAr: string
  price: number
  stock: number
  status: 'active' | 'inactive'
  categoryId: string
  images: string[]
  createdAt: Date
}

// ✅ ALWAYS — union types for status fields
type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'

// ✅ ALWAYS — export all types from types/index.ts
export type { Product, Order, Customer, Coupon, Review }

// ❌ NEVER — any type
const data: any = {}                    // ← forbidden
function fn(x: any) {}                 // ← forbidden
const arr: Array<any> = []             // ← forbidden

// ❌ NEVER — implicit return types on exported functions
export function getUser(id: string) {} // ← must add ': User'
```

---

## 📋 FORM VALIDATION RULES

```typescript
// Every form MUST use react-hook-form + zod
// Validation messages MUST be in Arabic

const productSchema = z.object({
  name:        z.string().min(2, 'اسم المنتج مطلوب (2 أحرف على الأقل)'),
  price:       z.number({ invalid_type_error: 'السعر يجب أن يكون رقماً' })
                .min(0, 'السعر يجب أن يكون أكبر من صفر'),
  stock:       z.number().int('الكمية يجب أن تكون عدداً صحيحاً').min(0),
  categoryId:  z.string().min(1, 'يرجى اختيار تصنيف'),
  description: z.string().optional(),
  status:      z.enum(['active', 'inactive']),
})

// Required field label pattern:
<FormLabel>
  اسم المنتج <span className="text-red-500">*</span>
</FormLabel>

// Error message style:
<FormMessage className="text-red-500 text-xs mt-1" />
```

---

## 🔔 TOAST NOTIFICATIONS

```typescript
// Success: إشعار بالحفظ الناجح
toast({ title: 'تم الحفظ بنجاح', variant: 'default' })

// Error: إشعار بالخطأ
toast({ title: 'حدث خطأ', description: 'يرجى المحاولة مرة أخرى', variant: 'destructive' })

// Delete success
toast({ title: 'تم الحذف بنجاح' })

// Always show toast AFTER modal closes
```

---

## 📱 RESPONSIVE RULES

### Breakpoints
```
Mobile:  < 768px  → single column, drawer sidebar, full-screen modals
Tablet:  768–1023 → 2 cols, collapsed sidebar (70px icons)
Desktop: 1024+    → 3–4 cols, full sidebar (280px)
Large:   1440+    → max-width container centered
```

### Required responsive patterns

```tsx
// Stats grid
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">

// Reviews grid
<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

// Page padding
<main className="p-4 md:p-6 lg:p-8">

// Table wrapper (always scrollable on mobile)
<div className="overflow-x-auto">
  <table className="min-w-[700px] w-full">

// Modal responsive
// Mobile: m-4 (leaves 16px margin all around)
// Desktop: centered with max-width
```

### Sidebar responsiveness

```tsx
// Desktop (lg+): fixed right sidebar, main content has pr-[280px]
// Tablet (md):   collapsed sidebar (70px), main content has pr-[70px]
// Mobile (<md):  sidebar hidden, Sheet/Drawer opens on hamburger click
```

---

## 🌐 ARABIC CONTENT REFERENCE

### Sidebar Navigation Labels

```
لوحة التحكم        → Dashboard
إدارة الطلبات      → Orders
المنتجات           → Products
العملاء            → Customers
كوبونات الخصم      → Coupons
التقييمات          → Reviews
المالية والفواتير  → Finance
إدارة التقارير     → Reports
إعدادات القائمة    → Sidebar Settings
شريط التقدم        → Progress Bars
المصطلحات الثابتة → Static Terms
إعدادات النظام     → System Settings
```

### Common Actions

```
إضافة → Add/Create
تعديل → Edit
حذف   → Delete
حفظ   → Save
إلغاء → Cancel
بحث   → Search
تصفية → Filter
تصدير → Export
طباعة → Print
عرض   → View
إغلاق → Close
```

### Status Labels

```
مُسلَّم       → Delivered
قيد المعالجة → Processing
معلق         → Pending
ملغي          → Cancelled
قيد الشحن    → Shipped
نشط           → Active
غير نشط      → Inactive
منتهي         → Expired
```

### Table Column Headers

```
# → (رقم مسلسل)
رقم الطلب    → Order Number
العميل       → Customer
التاريخ      → Date
المبلغ       → Amount
الحالة       → Status
الإجراءات   → Actions
المنتج       → Product
السعر        → Price
المخزون      → Stock
البريد الإلكتروني → Email
الهاتف       → Phone
عدد الطلبات  → Orders Count
إجمالي الإنفاق → Total Spent
الكود        → Code
نوع الخصم   → Discount Type
تاريخ الانتهاء → Expiry Date
الاستخدام   → Usage
```

### Months (Arabic)

```
يناير فبراير مارس أبريل مايو يونيو
يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر
```

### Currency Format

```typescript
// Always: formatCurrency(value) → "43,645.00 ر.س"
// Number is LTR, "ر.س" comes AFTER the number in RTL context
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + ' ر.س'
}
```

---

## ⚡ CODE GENERATION RULES

### When asked to generate ANY file:

1. **Output the COMPLETE file** — no `// ... rest of code`, no `// TODO`, no placeholders
2. **Include all imports** at the top — every import must be correct and resolvable
3. **Add `'use client'`** only for components that use hooks (useState, useEffect, etc.)
4. **Use mock data** from `@/data/mock-*` — never hardcode data inside components
5. **Type everything** — every prop interface, every function parameter, every return type
6. **Arabic UI** — every string shown to the user must be in Arabic
7. **Responsive classes** — every layout component must include mobile/tablet/desktop classes

### When asked to generate a PAGE:

```tsx
// Pattern:
'use client'  // only if using hooks

import { useState } from 'react'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { mockOrders } from '@/data/mock-orders'
// ... other imports

export default function OrdersPage() {
  const [modalOpen, setModalOpen] = useState(false)
  
  return (
    <div className="space-y-6">
      <PageHeader
        title="إدارة الطلبات"
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4 me-2" />
            طلب جديد
          </Button>
        }
      />
      <DataTable columns={columns} data={mockOrders} />
      <OrderModal open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  )
}
```

### When asked to generate a MODAL:

```tsx
// Pattern:
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'

const schema = z.object({
  name: z.string().min(2, 'الاسم مطلوب'),
})

type FormData = z.infer<typeof schema>

interface ExampleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Partial<FormData>
}

export function ExampleModal({ open, onOpenChange, initialData }: ExampleModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: initialData?.name ?? '' },
  })

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    await new Promise(r => setTimeout(r, 800)) // simulate API
    console.log(data)
    toast({ title: 'تم الحفظ بنجاح' })
    onOpenChange(false)
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">عنوان</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>الاسم <span className="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input placeholder="أدخل الاسم" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="flex gap-2 flex-row-reverse pt-2">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'جارٍ الحفظ...' : 'حفظ'}
              </Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                إلغاء
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
```

### When asked to generate COLUMNS for a DataTable:

```tsx
// Pattern:
import { ColumnDef } from '@tanstack/react-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { DataTableRowActions } from '@/components/tables/data-table-row-actions'
import type { Order } from '@/types'

export const orderColumns: ColumnDef<Order>[] = [
  {
    accessorKey: 'orderNumber',
    header: 'رقم الطلب',
    cell: ({ row }) => (
      <span className="font-mono text-sm ltr">{row.getValue('orderNumber')}</span>
    ),
  },
  {
    accessorKey: 'status',
    header: 'الحالة',
    cell: ({ row }) => <StatusBadge status={row.getValue('status')} />,
  },
  {
    id: 'actions',
    header: 'الإجراءات',
    cell: ({ row }) => (
      <DataTableRowActions
        onView={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />
    ),
  },
]
```

---

## 🚫 ABSOLUTE PROHIBITIONS

```
❌ Never use `any` type — use `unknown` and narrow, or define a proper interface
❌ Never use inline styles — always Tailwind classes
❌ Never use pages/ directory — always app/ directory
❌ Never hardcode Arabic text in data files — keep it in UI components
❌ Never use English text in the UI — every visible string must be Arabic
❌ Never use pl/pr/ml/mr — use ps/pe/ms/me for RTL correctness
❌ Never place the sidebar on the LEFT — it must be on the RIGHT in RTL
❌ Never generate partial files — always complete, runnable code
❌ Never use hardcoded colors like #1e40af in className — use Tailwind tokens
❌ Never forget `dir="rtl"` on Dialog/Sheet/Popover content
❌ Never use `<form>` tag in React — always `<Form>` from shadcn
❌ Never forget loading state on submit buttons
❌ Never skip empty states in DataTable
❌ Never use `margin-left` for sidebar offset — use `padding-right` on content
```

---

## ✅ QUALITY CHECKLIST (run before every response)

- [ ] File is 100% complete — no placeholder code
- [ ] All imports resolve correctly
- [ ] TypeScript: zero `any`, all interfaces exported
- [ ] All UI text is Arabic
- [ ] RTL: ps/pe/ms/me used (not pl/pr/ml/mr)
- [ ] Directional icons have `rtl:rotate-180`
- [ ] Forms: react-hook-form + zod + Arabic error messages
- [ ] Modals: dir="rtl" on DialogContent
- [ ] DataTable: empty state included
- [ ] Responsive: mobile/tablet/desktop classes on layouts
- [ ] Loading state on all submit buttons
- [ ] Toast notification after form success/error
- [ ] Mock data imported from @/data/mock-*
- [ ] Sidebar is on the RIGHT side

---

## 🔧 KEY UTILITY FUNCTIONS (lib/utils.ts)

```typescript
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + ' ر.س'
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date))
}

export function formatDateShort(date: Date | string): string {
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date))
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
}
```

---

## 📦 MOCK DATA SHAPE (minimum per entity)

```typescript
// 15–20 items per file, realistic Arabic names and values

// mock-orders.ts sample item:
{
  id: 'ord-001',
  orderNumber: '#ORD-0042',
  customerName: 'أحمد محمد الغامدي',
  date: new Date('2026-05-15'),
  total: 1240.50,
  status: 'delivered' as OrderStatus,
  paymentStatus: 'paid' as PaymentStatus,
  itemsCount: 3,
}

// mock-products.ts sample item:
{
  id: 'prod-001',
  name: 'سماعات لاسلكية احترافية',
  price: 349.99,
  stock: 42,
  status: 'active' as ProductStatus,
  categoryId: 'cat-001',
  categoryName: 'إلكترونيات',
  image: 'https://placehold.co/48x48/e2e8f0/94a3b8?text=P',
  createdAt: new Date('2026-01-10'),
}

// mock-customers.ts sample item:
{
  id: 'cust-001',
  name: 'سارة عبدالله الحربي',
  email: 'sara@example.com',
  phone: '+966501234567',
  ordersCount: 12,
  totalSpent: 4560.00,
  status: 'active' as CustomerStatus,
  createdAt: new Date('2025-08-20'),
}
```

---

## 🔑 SIDEBAR NAVIGATION CONFIG (lib/constants.ts)

```typescript
import {
  LayoutDashboard, ShoppingCart, Package, Users,
  Ticket, Star, DollarSign, BarChart3,
  Settings, AlignJustify, TrendingUp, BookOpen,
} from 'lucide-react'

export const SIDEBAR_LINKS = [
  { href: '/',                  label: 'لوحة التحكم',       icon: LayoutDashboard },
  { href: '/orders',            label: 'إدارة الطلبات',     icon: ShoppingCart },
  { href: '/products',          label: 'المنتجات',           icon: Package },
  { href: '/customers',         label: 'العملاء',            icon: Users },
  { href: '/coupons',           label: 'كوبونات الخصم',     icon: Ticket },
  { href: '/reviews',           label: 'التقييمات',          icon: Star },
  { href: '/finance',           label: 'المالية والفواتير', icon: DollarSign },
  { href: '/reports',           label: 'إدارة التقارير',    icon: BarChart3 },
  { href: '/settings/sidebar',  label: 'إعدادات القائمة',   icon: AlignJustify },
  { href: '/settings/progress', label: 'شريط التقدم',       icon: TrendingUp },
  { href: '/settings/terms',    label: 'المصطلحات الثابتة', icon: BookOpen },
  { href: '/settings/system',   label: 'إعدادات النظام',    icon: Settings },
] as const
```

---

*Version: 1.0.0 | Project: Arabic RTL E-Commerce Dashboard | Stack: Next.js 14 + TypeScript + Tailwind + shadcn/ui*
