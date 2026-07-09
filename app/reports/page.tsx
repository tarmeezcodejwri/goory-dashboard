'use client'

import { useMemo, useState, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { DataTable } from '@/components/tables/data-table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FileDown, Loader2 } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { formatCurrency } from '@/lib/utils'
import { DashboardService } from '@/lib/api-services'

// ============ Filter Section Component ============

interface FilterSectionProps {
  channel: string
  status: string
  dateFrom: string
  dateTo: string
  onChannelChange: (value: string | null) => void
  onStatusChange: (value: string | null) => void
  onDateFromChange: (value: string) => void
  onDateToChange: (value: string) => void
  durationLabel: string
}

function FilterSection({
  channel,
  status,
  dateFrom,
  dateTo,
  onChannelChange,
  onStatusChange,
  onDateFromChange,
  onDateToChange,
  durationLabel,
}: FilterSectionProps) {
  return (
    <div
      className="rounded-xl border p-4"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E4E9' }}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <Button
          className="flex-1 w-full max-w-[280px] h-[42px] text-[13px] font-medium"
          style={{ backgroundColor: '#1B2A8C' }}
        >
          تطبيق الفلاتر
        </Button>

        <div className="flex-1 min-w-0">
          <label className="block text-[11px] mb-1.5" style={{ color: '#6A7282' }}>
            قناة البيع
          </label>
          <Select value={channel} onValueChange={(value) => onChannelChange(value)}>
            <SelectTrigger className="h-[42px] w-full rounded-lg border border-[#E2E4E9] bg-white px-3 text-[12px] text-left shadow-none focus:ring-0">
              <SelectValue placeholder="كل القنوات" />
            </SelectTrigger>
            <SelectContent dir="rtl">
              <SelectItem value="">كل القنوات</SelectItem>
              <SelectItem value="online">المتجر الإلكتروني</SelectItem>
              <SelectItem value="retail">المتجر الفعلي</SelectItem>
              <SelectItem value="marketplace">السوق الإلكتروني</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-0">
          <label className="block text-[11px] mb-1.5" style={{ color: '#6A7282' }}>
            حالة الطلب
          </label>
          <Select value={status} onValueChange={(value) => onStatusChange(value)}>
            <SelectTrigger className="h-[42px] w-full rounded-lg border border-[#E2E4E9] bg-white px-3 text-[12px] text-left shadow-none focus:ring-0">
              <SelectValue placeholder="كل الحالات" />
            </SelectTrigger>
            <SelectContent dir="rtl">
              <SelectItem value="">كل الحالات</SelectItem>
              <SelectItem value="pending">معلق</SelectItem>
              <SelectItem value="processing">قيد المعالجة</SelectItem>
              <SelectItem value="shipped">قيد الشحن</SelectItem>
              <SelectItem value="delivered">مُسلَّم</SelectItem>
              <SelectItem value="cancelled">ملغي</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-0">
          <label className="block text-[11px] mb-1.5" style={{ color: '#6A7282' }}>
            النطاق الزمني
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => onDateFromChange(event.target.value)}
              className="h-[42px] rounded-lg border border-[#E2E4E9] bg-white px-3 text-[12px] text-left"
              dir="ltr"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(event) => onDateToChange(event.target.value)}
              className="h-[42px] rounded-lg border border-[#E2E4E9] bg-white px-3 text-[12px] text-left"
              dir="ltr"
            />
          </div>
          <p className="mt-2 text-[11px] text-[#6A7282]">{durationLabel}</p>
        </div>
      </div>
    </div>
  )
}

// ============ Custom Report Card ============

interface CustomReportCardProps {
  title: string
  value: string | number
  change: number
  suffix?: string
}

function CustomReportCard({ title, value, change, suffix }: CustomReportCardProps) {
  const isPositive = change > 0
  return (
    <div
      className="rounded-xl border p-6"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E4E9' }}
      
    >
      <div className="flex flex-col items-end text-right">
        <span className="text-[12px] mb-2" style={{ color: '#6A7282' }}>
          {title}
        </span>
        <div className="flex items-center gap-2 justify-end" dir="ltr">
          <span className="text-[28px] font-semibold" style={{ color: '#000000' }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
            {suffix && <span className="text-[20px] ml-1"> {suffix}</span>}
          </span>
        </div>
        <div className="flex items-center gap-1 mt-1">
          <span
            className="text-[12px] font-medium"
            style={{ color: isPositive ? '#10B981' : '#DC2626' }}
          >
            {isPositive ? '↑' : '↓'} {Math.abs(change)}%
          </span>
        </div>
      </div>
    </div>
  )
}

// ============ Data Tables ============

interface CitySalesRow {
  id: string
  city: string
  orders: number
  percentage: number
  channel: string
  status: string
  date: string
}

const citySalesData: CitySalesRow[] = [
  { id: '1', city: 'الرياض', orders: 540, percentage: 43.5, channel: 'online', status: 'delivered', date: '2026-04-02' },
  { id: '2', city: 'جدة', orders: 320, percentage: 25.8, channel: 'retail', status: 'processing', date: '2026-04-08' },
  { id: '3', city: 'الدمام', orders: 150, percentage: 12.1, channel: 'marketplace', status: 'pending', date: '2026-04-15' },
]

const citySalesColumns: ColumnDef<CitySalesRow>[] = [
  {
    accessorKey: 'city',
    header: 'المدينة',
    cell: ({ row }) => (
      <span className="text-[12px] font-medium" style={{ color: '#000000' }}>
        {row.getValue('city')}
      </span>
    ),
  },
  {
    accessorKey: 'orders',
    header: 'الطلبات',
    cell: ({ row }) => (
      <span className="text-[12px] tabular-nums" style={{ color: '#000000' }}>
        {row.getValue('orders')}
      </span>
    ),
  },
  {
    accessorKey: 'percentage',
    header: '%',
    cell: ({ row }) => (
      <span className="text-[12px] tabular-nums" style={{ color: '#000000' }}>
        {row.getValue('percentage')}%
      </span>
    ),
  },
]

interface BestSellingRow {
  id: string
  productName: string
  orders: number
  revenue: number
  channel: string
  status: string
  date: string
}

const bestSellingData: BestSellingRow[] = [
  { id: '1', productName: 'ريدمي 15C أسود 8-256', orders: 452, revenue: 12450, channel: 'online', status: 'delivered', date: '2026-04-03' },
  { id: '2', productName: 'هونر 600 لايت 5G', orders: 312, revenue: 8240, channel: 'retail', status: 'processing', date: '2026-04-11' },
  { id: '3', productName: 'خلاط برو 320 ضد الصدمات', orders: 185, revenue: 1850, channel: 'marketplace', status: 'pending', date: '2026-04-18' },
]

const bestSellingColumns: ColumnDef<BestSellingRow>[] = [
  {
    accessorKey: 'productName',
    header: 'اسم المنتج',
    cell: ({ row }) => (
      <span className="text-[12px]" style={{ color: '#000000' }}>
        {row.getValue('productName')}
      </span>
    ),
  },
  {
    accessorKey: 'orders',
    header: ({ column }) => (
      <div className="flex items-center gap-1 justify-end">
        الطلبات
        <span className="text-[10px]">⇅</span>
      </div>
    ),
    cell: ({ row }) => (
      <span className="text-[12px] tabular-nums" style={{ color: '#000000' }}>
        {row.getValue('orders')}
      </span>
    ),
  },
  {
    accessorKey: 'revenue',
    header: ({ column }) => (
      <div className="flex items-center gap-1 justify-end">
        الإيرادات
        <span className="text-[10px]">⇅</span>
      </div>
    ),
    cell: ({ row }) => (
      <span className="text-[12px] tabular-nums" style={{ color: '#000000' }}>
        {formatCurrency(row.getValue('revenue'))}
      </span>
    ),
  },
]

// ============ Main Page ============

export default function ReportsPage() {
  const [channel, setChannel] = useState('')
  const [status, setStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('2026-04-01')
  const [dateTo, setDateTo] = useState('2026-04-30')
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalSales: 42850,
    totalSalesChange: 12.5,
    netSales: 37260,
    netSalesChange: 10.2,
    taxCollected: 5590,
    taxCollectedChange: 12.5,
    totalOrders: 1240,
    totalOrdersChange: -2.1
  })

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await DashboardService.getStats()
        if (res.success && res.data) {
          const d = res.data
          const sales = d.totalSales ?? 42850
          setStats({
            totalSales: sales,
            totalSalesChange: d.totalSalesChange ?? 12.5,
            netSales: Math.round(sales * 0.85 * 100) / 100, // Assume 15% VAT
            netSalesChange: d.totalSalesChange ?? 10.2,
            taxCollected: Math.round(sales * 0.15 * 100) / 100,
            taxCollectedChange: d.totalSalesChange ?? 12.5,
            totalOrders: d.totalOrders ?? 1240,
            totalOrdersChange: d.totalOrdersChange ?? -2.1
          })
        }
      } catch (err) {
        console.error('Error loading stats for reports:', err)
      } finally {
        setIsLoading(false)
      }
    }
    loadStats()
  }, [])

  const durationLabel = useMemo(() => {
    if (!dateFrom || !dateTo) {
      return 'اختر نطاقًا زمنيًا لعرض المدة'
    }

    const from = new Date(dateFrom)
    const to = new Date(dateTo)
    const timeDiff = to.getTime() - from.getTime()
    const days = Math.max(0, Math.ceil(timeDiff / (1000 * 60 * 60 * 24)))

    return `المدة: ${days} يوم${days === 1 ? '' : ''}`
  }, [dateFrom, dateTo])

  const filteredCitySalesData = useMemo(() => {
    return citySalesData.filter((row) => {
      const matchesChannel = channel ? row.channel === channel : true
      const matchesStatus = status ? row.status === status : true
      const matchesDate = (!dateFrom || row.date >= dateFrom) && (!dateTo || row.date <= dateTo)
      return matchesChannel && matchesStatus && matchesDate
    })
  }, [channel, status, dateFrom, dateTo])

  const filteredBestSellingData = useMemo(() => {
    return bestSellingData.filter((row) => {
      const matchesChannel = channel ? row.channel === channel : true
      const matchesStatus = status ? row.status === status : true
      const matchesDate = (!dateFrom || row.date >= dateFrom) && (!dateTo || row.date <= dateTo)
      return matchesChannel && matchesStatus && matchesDate
    })
  }, [channel, status, dateFrom, dateTo])

  return (
    <DashboardShell>
      <div className="space-y-6">
          {/* ===== HEADER ===== */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col items-end gap-0.5">
              <h1 className="text-[22px] sm:text-[28px] font-normal leading-[42px]" style={{ color: '#000000' }}>
                إدارة التقارير
              </h1>
              <p className="text-[12px]" style={{ color: '#6A7282' }}>
                الرئيسية / التقارير
              </p>
            </div>

            <div className="flex flex-wrap gap-2 justify-end shrink-0">
              <Button
                variant="outline"
                className="h-[38px] px-4 text-[13px] font-medium"
                style={{ borderColor: '#E2E4E9', backgroundColor: '#FFFFFF', color: '#000000' }}
              >
                <FileDown className="w-4 h-4" />
                تصدير PDF
              </Button>
              <Button
                variant="outline"
                className="h-[38px] px-4 text-[13px] font-medium"
                style={{ borderColor: '#E2E4E9', backgroundColor: '#FFFFFF', color: '#000000' }}
              >
                <FileDown className="w-4 h-4" />
                تصدير CSV
              </Button>
            </div>
          </div>

          {/* ===== FILTER SECTION ===== */}
          <FilterSection
            channel={channel}
            status={status}
            dateFrom={dateFrom}
            dateTo={dateTo}
            onChannelChange={(value) => setChannel(value ?? '')}
            onStatusChange={(value) => setStatus(value ?? '')}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
            durationLabel={durationLabel}
          />

          {/* ===== REPORT CARDS ===== */}
          {isLoading ? (
            <div className="flex h-20 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#1B2A8C]" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" >
              <CustomReportCard
                title="إجمالي المبيعات"
                value={stats.totalSales}
                change={stats.totalSalesChange}
                suffix="ر.س"
              />
              <CustomReportCard
                title="صافي المبيعات (بدون ضريبة)"
                value={stats.netSales}
                change={stats.netSalesChange}
                suffix="ر.س"
              />
              <CustomReportCard
                title="إجمالي الضريبة المحصلة"
                value={stats.taxCollected}
                change={stats.taxCollectedChange}
                suffix="ر.س"
              />
              <CustomReportCard
                title="إجمالي الطلبات"
                value={stats.totalOrders}
                change={stats.totalOrdersChange}
              />
            </div>
          )}

          {/* ===== BOTTOM TABLES ===== */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" dir="rtl">
            {/* Sales by City */}
            <div
              className="rounded-xl border overflow-hidden"
              style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E4E9' }}
            >
              <div
                className="border-b px-4 py-3 text-[13px] font-medium"
                style={{ borderColor: '#E2E4E9', color: '#000000' }}
              >
                المبيعات حسب المدينة
              </div>
              <DataTable columns={citySalesColumns} data={filteredCitySalesData} />
            </div>

            {/* Best Selling Products */}
            <div
              className="lg:col-span-2 rounded-xl border overflow-hidden"
              style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E4E9' }}
            >
              <div
                className="border-b px-4 py-3 text-[13px] font-medium"
                style={{ borderColor: '#E2E4E9', color: '#000000' }}
              >
                المنتجات الأكثر مبيعاً
              </div>
              <DataTable columns={bestSellingColumns} data={filteredBestSellingData} />
            </div>
          </div>
      </div>
    </DashboardShell>
  )
}
