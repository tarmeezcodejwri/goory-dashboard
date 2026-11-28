'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { StatCard } from '@/components/dashboard/stat-card'
import { RecentOrders } from '@/components/dashboard/recent-orders'
import { SalesChart } from '@/components/dashboard/sales-chart'
import { LowStockAlerts } from '@/components/dashboard/low-stock-alerts'
import { OrderDetailsModal } from '@/components/modals/order-details-modal'
import { Button } from '@/components/ui/button'
import { useDashboardStats } from '@/hooks/use-dashboard-stats'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { formatNumber } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import type { Order } from '@/types'

export default function DashboardPage() {
  const { stats, error, retry } = useDashboardStats()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const canViewOrders = useAuthStore((state) => state.admin?.permissions.includes('orders') ?? false)

  return (
    <DashboardShell pendingOrders={stats?.pendingOrders}>
      <div className="space-y-4 sm:space-y-5">
        <PageHeader title="لوحة التحكم" breadcrumb="الرئيسية / لوحة التحكم" />
        {error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل لوحة التحكم. {error}</p>
            <Button variant="outline" onClick={retry}>إعادة المحاولة</Button>
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
              <StatCard title="قيمة الطلبات المؤكدة والمشحونة والمسلّمة" value={<CurrencyAmount value={stats.totalRevenue} />} />
              <StatCard title="الطلبات المؤكدة والمشحونة والمسلّمة" value={formatNumber(stats.totalOrders)} />
              <StatCard title="العملاء النشطون" value={formatNumber(stats.activeClients)} />
              <StatCard title="معدل التحويل" value={<bdi>{(stats.conversionRate * 100).toFixed(2)}%</bdi>} />
            </div>
            <SalesChart history={stats.revenueHistory} />
            <div className="grid items-start gap-4 md:grid-cols-2">
              <RecentOrders orders={stats.recentOrders} showAll={canViewOrders} onView={canViewOrders ? setSelectedOrder : undefined} />
              <LowStockAlerts products={stats.lowStock} />
            </div>
          </>
        ) : (
          <div role="status" aria-label="جارٍ تحميل لوحة التحكم" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        )}
        <OrderDetailsModal open={!!selectedOrder} order={selectedOrder} onSave={retry}
          onOpenChange={(open) => { if (!open) setSelectedOrder(null) }} />
      </div>
    </DashboardShell>
  )
}
