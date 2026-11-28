'use client'

import { useState } from 'react'
import { TrendingUp, ShoppingCart, Users, DollarSign, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { StatCard } from '@/components/dashboard/stat-card'
import { RecentOrders } from '@/components/dashboard/recent-orders'
import { OrderDetailsModal } from '@/components/modals/order-details-modal'
import { Button } from '@/components/ui/button'
import { useDashboardStats } from '@/hooks/use-dashboard-stats'
import { formatCurrency, formatNumber } from '@/lib/utils'
import type { Order } from '@/types'

export default function DashboardPage() {
  const { stats, error, retry } = useDashboardStats()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader title="لوحة التحكم" description="نظرة عامة على أداء المتجر" breadcrumb="الرئيسية / لوحة التحكم" />
        {error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل لوحة التحكم. {error}</p>
            <Button variant="outline" onClick={retry}>إعادة المحاولة</Button>
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="معدل التحويل" value={(stats.conversionRate * 100).toFixed(1) + '%'} icon={TrendingUp} />
              <StatCard title="العملاء النشطون" value={formatNumber(stats.activeClients)} icon={Users} />
              <StatCard title="الطلبات المؤكدة والمشحونة والمسلّمة" value={formatNumber(stats.totalOrders)} icon={ShoppingCart} />
              <StatCard title="قيمة الطلبات المؤكدة والمشحونة والمسلّمة" value={formatCurrency(stats.totalRevenue)} icon={DollarSign} />
            </div>
            <RecentOrders orders={stats.recentOrders} onView={setSelectedOrder} />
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
