'use client'

import { useState, useEffect, useCallback } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { DataTableRowActions } from '@/components/tables/data-table-row-actions'
import { FinanceCard } from '@/components/shared/finance-card'
import { StatusBadge } from '@/components/shared/status-badge'
import { InvoiceModal } from '@/components/modals/invoice-modal'
import { formatCurrency, formatDateShort } from '@/lib/utils'
import { OrderService } from '@/lib/api-services'
import { Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import type { Invoice, Order } from '@/types'

export default function FinancePage() {
  const { toast } = useToast()
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchOrders = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await OrderService.getAll()
      if (res.success && res.data) {
        setOrders(res.data)
      } else {
        setOrders([])
        toast.error('فشل في تحميل الطلبات للمالية', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setOrders([])
      toast.error('خطأ أثناء تحميل بيانات المالية', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // Derive invoices from orders
  const invoices: Invoice[] = orders.map((o) => ({
    id: o.id,
    invoiceNumber: `INV-${o.orderNumber.replace('#', '')}`,
    orderId: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerId: o.customerId,
    items: o.items.map((item) => ({
      id: item.id,
      description: item.productName,
      quantity: item.quantity,
      unitPrice: item.price,
      total: item.total,
    })),
    subtotal: o.subtotal,
    taxRate: 15,
    taxAmount: o.tax,
    discount: o.discount,
    total: o.total,
    status: o.paymentStatus === 'paid' ? 'paid' : o.paymentStatus === 'refunded' ? 'cancelled' : 'draft',
    dueDate: new Date(o.createdAt),
    createdAt: new Date(o.createdAt),
    updatedAt: new Date(o.updatedAt),
  }))

  const totalRevenue = orders.reduce((sum, o) => o.paymentStatus === 'paid' ? sum + o.total : sum, 0)
  const totalExpenses = orders.reduce((sum, o) => sum + (o.subtotal * 0.4), 0) // Assume cost is roughly 40% of subtotal
  const netProfit = totalRevenue - totalExpenses

  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'invoiceNumber', header: 'رقم الفاتورة', cell: ({ row }) => <span className="font-mono text-sm ltr">{row.getValue('invoiceNumber')}</span> },
    { accessorKey: 'customerName', header: 'العميل', cell: ({ row }) => <span className="font-medium">{row.getValue('customerName')}</span> },
    { accessorKey: 'total', header: 'المبلغ', cell: ({ row }) => <span className="font-medium tabular-nums">{formatCurrency(row.getValue('total'))}</span> },
    { accessorKey: 'status', header: 'الحالة', cell: ({ row }) => <StatusBadge status={row.getValue('status')} type="invoice" /> },
    { accessorKey: 'dueDate', header: 'تاريخ الاستحقاق', cell: ({ row }) => <span className="text-sm text-slate-500">{formatDateShort(row.getValue('dueDate'))}</span> },
    { id: 'actions', header: 'الإجراءات', cell: ({ row }) => (
      <DataTableRowActions
        onView={() => {
          const order = orders.find(o => o.id === row.original.orderId) ?? null
          setSelectedOrder(order)
          setInvoiceModalOpen(true)
        }}
        viewLabel="عرض الفاتورة"
      />
    )},
  ]

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader title="المالية والفواتير" description="نظرة عامة على الإيرادات والمصروفات" />

        {/* Finance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <FinanceCard title="الإيرادات" value={totalRevenue} type="revenue" subtitle="إجمالي إيرادات الفترة الحالية" />
          <FinanceCard title="المصروفات" value={totalExpenses} type="expenses" subtitle="إجمالي المصروفات التشغيلية" />
          <FinanceCard title="صافي الربح" value={netProfit} type="profit" subtitle="صافي الأرباح بعد الخصم" />
        </div>

        {/* Invoices Table */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-3 sm:mb-4">الفواتير الأخيرة</h3>
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
            </div>
          ) : (
            <DataTable columns={columns} data={invoices} />
          )}
        </div>

        <InvoiceModal open={invoiceModalOpen} onOpenChange={setInvoiceModalOpen} order={selectedOrder} />
      </div>
    </DashboardShell>
  )
}
