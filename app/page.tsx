'use client'
import { useState, useEffect } from 'react'
import { TrendingUp, ShoppingCart, Users, DollarSign, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { StatCard } from '@/components/dashboard/stat-card'
import { SalesChart } from '@/components/dashboard/sales-chart'
import { RecentOrders } from '@/components/dashboard/recent-orders'
import { LowStockAlerts } from '@/components/dashboard/low-stock-alerts'
import { DashboardService } from '@/lib/api-services'
import type { Order, Product } from '@/types'
import { useToast } from '@/hooks/use-toast'

export default function DashboardPage() {
  const { toast } = useToast()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    conversionRate: '0%',
    conversionRateChange: 0,
    newCustomers: '0',
    newCustomersChange: 0,
    totalOrders: '0',
    totalOrdersChange: 0,
    totalSales: '0 ر.س',
    totalSalesChange: 0,
    recentOrders: [] as Order[],
    lowStockAlerts: [] as Product[],
  })

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await DashboardService.getStats()
        if (res.success && res.data) {
          const d = res.data
          setStats({
            conversionRate: d.conversionRate !== undefined ? `${d.conversionRate}%` : '0%',
            conversionRateChange: d.conversionRateChange ?? 0,
            newCustomers: d.newCustomers !== undefined ? String(d.newCustomers) : '0',
            newCustomersChange: d.newCustomersChange ?? 0,
            totalOrders: d.totalOrders !== undefined ? String(d.totalOrders) : '0',
            totalOrdersChange: d.totalOrdersChange ?? 0,
            totalSales: d.totalSales !== undefined ? `${d.totalSales} ر.س` : '0 ر.س',
            totalSalesChange: d.totalSalesChange ?? 0,
            recentOrders: d.recentOrders ?? [],
            lowStockAlerts: d.lowStockAlerts ?? [],
          })
        } else {
          toast.error('حدث خطأ أثناء تحميل بيانات لوحة التحكم', res.message || 'فشل الاتصال بالخادم')
        }
      } catch (err: any) {
        toast.error('فشل تحميل إحصائيات لوحة التحكم', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
      } finally {
        setIsLoading(false)
      }
    }
    loadStats()
  }, [toast])

  if (isLoading) {
    return (
      <DashboardShell>
        <div className="flex h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
        </div>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="لوحة التحكم"
          description="نظرة عامة على أداء المتجر"
          breadcrumb="الرئيسية / لوحة التحكم"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <StatCard
            title="معدل التحويل"
            value={stats.conversionRate}
            change={stats.conversionRateChange}
            changeLabel="مقارنة بالشهر الماضي"
            icon={TrendingUp}
            iconColor="text-rose-600"
            iconBg="bg-rose-50"
          />
          <StatCard
            title="عملاء جدد"
            value={stats.newCustomers}
            change={stats.newCustomersChange}
            changeLabel="مقارنة بالشهر الماضي"
            icon={Users}
            iconColor="text-emerald-600"
            iconBg="bg-emerald-50"
          />
          <StatCard
            title="إجمالي الطلبات"
            value={stats.totalOrders}
            change={stats.totalOrdersChange}
            changeLabel="مقارنة بالشهر الماضي"
            icon={ShoppingCart}
            iconColor="text-blue-600"
            iconBg="bg-blue-50"
          />
          <StatCard
            title="إجمالي المبيعات"
            value={stats.totalSales}
            change={stats.totalSalesChange}
            changeLabel="مقارنة بالشهر الماضي"
            icon={DollarSign}
            iconColor="text-purple-600"
            iconBg="bg-purple-50"
          />
        </div>

        <SalesChart />

        <div className="grid gap-6 xl:grid-cols-[1.8fr_1fr]">
          <RecentOrders
            orders={stats.recentOrders}
            onView={(order) => setSelectedOrder(order)}
          />
          <LowStockAlerts products={stats.lowStockAlerts} />
        </div>
      </div>
    </DashboardShell>
  )
}
