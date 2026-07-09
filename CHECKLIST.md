# CHECKLIST.md — Project Progress Tracker
# ضع ✅ بجانب كل ملف بعد إنشائه والتحقق منه
# =====================================================

## PHASE 0 — Bootstrap ⬜
- [ ] npx create-next-app arabic-dashboard
- [ ] npx shadcn@latest init
- [ ] Install all dependencies
- [ ] npm run dev — server runs on localhost:3000

## PHASE 1 — Foundation ⬜
- [ ] tailwind.config.ts (custom colors, font, radius, animations)
- [ ] src/app/globals.css (RTL base, CSS vars, scrollbar, animations)
- [ ] src/lib/utils.ts (cn, formatCurrency, formatDate, getInitials)
- [ ] src/lib/constants.ts (SIDEBAR_LINKS, STATUS_MAPs)
- [ ] src/types/index.ts (ALL interfaces exported)
- [ ] src/app/layout.tsx (IBM font, dir=rtl, sidebar+topbar layout)

## PHASE 2 — Layout Components ⬜
- [ ] src/components/layout/sidebar.tsx (right side, 280/70/drawer)
- [ ] src/components/layout/topbar.tsx (64px, search+bell+user)
- [ ] src/components/layout/page-header.tsx (title + action slot)
- [ ] src/components/layout/mobile-nav.tsx (bottom mobile nav)

## PHASE 3 — Shared Components ⬜
- [ ] src/components/shared/status-badge.tsx
- [ ] src/components/tables/data-table.tsx (full TanStack implementation)
- [ ] src/components/tables/data-table-row-actions.tsx
- [ ] src/components/shared/filter-bar.tsx
- [ ] src/components/dashboard/stat-card.tsx
- [ ] src/components/dashboard/sales-chart.tsx (recharts)
- [ ] src/components/dashboard/recent-orders.tsx
- [ ] src/components/shared/review-card.tsx
- [ ] src/components/shared/finance-card.tsx
- [ ] src/components/shared/image-upload.tsx
- [ ] src/hooks/use-toast.ts

## PHASE 4 — Mock Data ⬜
- [ ] src/data/mock-orders.ts (20 items)
- [ ] src/data/mock-products.ts (20 items)
- [ ] src/data/mock-customers.ts (20 items)
- [ ] src/data/mock-coupons.ts (15 items)
- [ ] src/data/mock-reviews.ts (15 items)
- [ ] src/data/mock-categories.ts (10 items)
- [ ] src/data/mock-invoices.ts (15 items)
- [ ] src/data/mock-terms.ts (10 items)

## PHASE 5 — Dashboard Page ⬜
- [ ] src/app/page.tsx (StatCards + Chart + RecentOrders)

## PHASE 6 — Orders + Modals ⬜
- [ ] src/app/orders/page.tsx
- [ ] src/components/modals/order-modal.tsx
- [ ] src/components/modals/order-details-modal.tsx
- [ ] src/components/modals/invoice-modal.tsx (with print)
- [ ] src/components/modals/delete-confirm-modal.tsx

## PHASE 7 — Products + Modals ⬜
- [ ] src/app/products/page.tsx
- [ ] src/components/modals/product-modal.tsx
- [ ] src/components/modals/product-details-modal.tsx

## PHASE 8 — Customers + Modals ⬜
- [ ] src/app/customers/page.tsx
- [ ] src/components/modals/customer-modal.tsx
- [ ] src/components/modals/customer-details-modal.tsx

## PHASE 9 — Coupons + Reviews ⬜
- [ ] src/app/coupons/page.tsx
- [ ] src/components/modals/coupon-modal.tsx
- [ ] src/app/reviews/page.tsx
- [ ] src/components/modals/review-reply-modal.tsx

## PHASE 10 — Finance + Reports + Settings ⬜
- [ ] src/app/finance/page.tsx
- [ ] src/app/reports/page.tsx
- [ ] src/components/modals/export-report-modal.tsx
- [ ] src/app/settings/sidebar/page.tsx
- [ ] src/app/settings/progress/page.tsx
- [ ] src/app/settings/terms/page.tsx
- [ ] src/components/modals/term-modal.tsx
- [ ] src/app/settings/system/page.tsx
- [ ] src/components/modals/payment-method-modal.tsx
- [ ] src/components/modals/shipping-zone-modal.tsx

## PHASE 11 — Polish ⬜
- [ ] Loading skeletons in DataTable
- [ ] src/app/not-found.tsx (Arabic 404)
- [ ] src/app/error.tsx (Arabic error boundary)
- [ ] generateMetadata on all pages
- [ ] Keyboard shortcuts (Escape closes modals)
- [ ] All hover effects
- [ ] Final responsive audit

## FINAL VERIFICATION ⬜
- [ ] Zero TypeScript errors (npm run type-check)
- [ ] Zero console errors in browser
- [ ] All 12 pages render correctly
- [ ] All 18 modals open/close correctly
- [ ] All forms validate and submit with toasts
- [ ] Sidebar navigation works between all pages
- [ ] Mobile responsive (320px, 768px tested)
- [ ] RTL layout correct everywhere
- [ ] Numbers display LTR inside RTL
- [ ] Print invoice works

## PAGES COMPLETION STATUS

| Page | Route | Status |
|------|-------|--------|
| Dashboard | / | ⬜ |
| Orders | /orders | ⬜ |
| Products | /products | ⬜ |
| Customers | /customers | ⬜ |
| Coupons | /coupons | ⬜ |
| Reviews | /reviews | ⬜ |
| Finance | /finance | ⬜ |
| Reports | /reports | ⬜ |
| Sidebar Settings | /settings/sidebar | ⬜ |
| Progress | /settings/progress | ⬜ |
| Terms | /settings/terms | ⬜ |
| System Settings | /settings/system | ⬜ |

## MODALS COMPLETION STATUS

| Modal | File | Status |
|-------|------|--------|
| OrderModal | modals/order-modal.tsx | ⬜ |
| OrderDetailsModal | modals/order-details-modal.tsx | ⬜ |
| InvoiceModal | modals/invoice-modal.tsx | ⬜ |
| DeleteConfirmModal | modals/delete-confirm-modal.tsx | ⬜ |
| ProductModal | modals/product-modal.tsx | ⬜ |
| ProductDetailsModal | modals/product-details-modal.tsx | ⬜ |
| CustomerModal | modals/customer-modal.tsx | ⬜ |
| CustomerDetailsModal | modals/customer-details-modal.tsx | ⬜ |
| CouponModal | modals/coupon-modal.tsx | ⬜ |
| ReviewReplyModal | modals/review-reply-modal.tsx | ⬜ |
| TermModal | modals/term-modal.tsx | ⬜ |
| PaymentMethodModal | modals/payment-method-modal.tsx | ⬜ |
| ShippingZoneModal | modals/shipping-zone-modal.tsx | ⬜ |
| ExportReportModal | modals/export-report-modal.tsx | ⬜ |
| ReviewModal | modals/review-modal.tsx | ⬜ |
| CategoryModal | modals/category-modal.tsx | ⬜ |
| BannerModal | modals/banner-modal.tsx | ⬜ |
| PageContentModal | modals/page-content-modal.tsx | ⬜ |
| BannerModal | modals/banner-modal.tsx | ⬜ |

## COMPONENTS COMPLETION STATUS