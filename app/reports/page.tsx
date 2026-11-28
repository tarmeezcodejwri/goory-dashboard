'use client'

import { Loader2, Package, ShoppingCart, Users } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { StatCard } from '@/components/dashboard/stat-card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDashboardStats } from '@/hooks/use-dashboard-stats'
import { formatCurrency, formatNumber } from '@/lib/utils'

type SalesRow = { id: string; title: string; orderCount: number; revenue: number }

function SalesBreakdown({ title, rows }: { title: string; rows: SalesRow[] }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-white">
      <h2 className="px-4 pt-4 text-base font-semibold text-slate-900">{title}</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">الاسم</TableHead>
            <TableHead className="text-right">عدد الطلبات</TableHead>
            <TableHead className="text-right">قيمة البنود</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && <TableRow><TableCell colSpan={3}>لا توجد بنود طلبات</TableCell></TableRow>}
          {[...rows].sort((a, b) => b.orderCount - a.orderCount).map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.title}</TableCell>
              <TableCell>{formatNumber(row.orderCount)}</TableCell>
              <TableCell className="tabular-nums">{formatCurrency(row.revenue)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

export default function ReportsPage() {
  const { stats, error, retry } = useDashboardStats()
  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="التقارير" description="ملخص تشغيلي لسجل الطلبات والعملاء والمخزون" />
        {error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل التقرير. {error}</p>
            <Button variant="outline" onClick={retry}>إعادة المحاولة</Button>
          </div>
        ) : stats ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard title="الطلبات المعلقة" value={formatNumber(stats.pendingOrders)} icon={ShoppingCart} />
              <StatCard title="العملاء النشطون" value={formatNumber(stats.activeClients)} icon={Users} />
              <StatCard title="وحدات المخزون" value={formatNumber(stats.totalInventory)} icon={Package} />
            </div>
            <p className="text-sm text-slate-600">تشمل الجداول بنود الطلبات في جميع الحالات وعلى امتداد السجل.</p>
            <div className="grid gap-4 xl:grid-cols-2">
              <SalesBreakdown title="بنود الطلبات حسب المنتج" rows={stats.salesByProduct.map(({ productId, productName, ...row }) => ({
                id: productId, title: productName, ...row,
              }))} />
              <SalesBreakdown title="بنود الطلبات حسب التصنيف" rows={stats.salesByCategory.map(({ categoryId, categoryName, ...row }) => ({
                id: categoryId, title: categoryName, ...row,
              }))} />
            </div>
          </>
        ) : (
          <div role="status" aria-label="جارٍ تحميل التقرير" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
