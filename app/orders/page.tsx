'use client'

import { useState, useEffect, useCallback } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Printer, Pencil, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { DataTable } from '@/components/tables/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { FilterBar } from '@/components/shared/filter-bar'
import { Button } from '@/components/ui/button'
import { OrderModal } from '@/components/modals/order-modal'
import { OrderDetailsModal } from '@/components/modals/order-details-modal'
import { InvoiceModal } from '@/components/modals/invoice-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { formatCurrency } from '@/lib/utils'
import { OrderService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
import type { Order } from '@/types'

function formatArabicDate(date: Date | string): string {
  const d = new Date(date)
  const months = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
  ]
  return `${d.getFullYear()} ${months[d.getMonth()]} ${d.getDate()}`
}

export default function OrdersPage() {
  const { toast } = useToast()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [orderModalOpen, setOrderModalOpen] = useState(false)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const fetchOrders = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await OrderService.getAll()
      if (res.success && res.data) {
        setOrders(res.data)
      } else {
        setOrders([])
        toast.error('فشل في تحميل الطلبات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setOrders([])
      toast.error('خطأ أثناء تحميل الطلبات', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      !search ||
      order.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      order.customerName.includes(search)
    const matchesStatus = !statusFilter || order.status === statusFilter
    const matchesPayment =
      !paymentFilter || order.paymentMethod === paymentFilter
    return matchesSearch && matchesStatus && matchesPayment
  })


  const columns: ColumnDef<Order>[] = [
    {
      accessorKey: 'orderNumber',
      header: 'رقم الطلب',
      cell: ({ row }) => (
        <span className="font-mono text-[13px] font-semibold text-[#1B2A8C]">
          {row.getValue('orderNumber')}
        </span>
      ),
    },
    {
      accessorKey: 'date',
      header: 'التاريخ',
      cell: ({ row }) => (
        <span className="text-slate-500 text-[13px]">
          {formatArabicDate(row.getValue('date'))}
        </span>
      ),
    },
    {
      accessorKey: 'customerName',
      header: 'العميل',
      cell: ({ row }) => (
        <span className="font-medium text-slate-800 text-[13px]">
          {row.getValue('customerName')}
        </span>
      ),
    },
    {
      accessorKey: 'total',
      header: 'الإجمالي',
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums text-slate-800 text-[13px]">
          {formatCurrency(row.getValue('total'))}
        </span>
      ),
    },
    {
      accessorKey: 'paymentMethod',
      header: 'الدفع',
      cell: ({ row }) => (
        <span className="text-slate-600 text-[13px]">
          {row.getValue('paymentMethod')}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'الحالة',
      cell: ({ row }) => (
        <StatusBadge status={row.getValue('status')} type="order" />
      ),
    },
    {
      id: 'actions',
      header: 'الإجراءات',
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          className="h-[30px] min-w-[56px] rounded-lg border border-[#1B2A8C] bg-white text-[#1B2A8C] text-xs font-normal hover:bg-[#1B2A8C]/5 px-[9px]"
          onClick={() => {
            setSelectedOrder(row.original)
            setDetailsModalOpen(true)
          }}
        >
          عرض
        </Button>
      ),
    },
  ]

  return (
    <DashboardShell>
      <div className="space-y-5">
        {/* Header: breadcrumb + title + primary action */}
        <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:items-center">
          <div className="flex flex-col items-end gap-0.5">
            <p className="text-xs text-[#6A7282]">الرئيسية / الطلبات</p>
            <h1 className="text-[22px] sm:text-[28px] font-bold leading-[42px] text-black">إدارة الطلبات</h1>
          </div>
          <Button
            onClick={() => setOrderModalOpen(true)}
            className="bg-[#1B2A8C] hover:bg-[#16237a] text-white font-normal rounded-lg px-4 py-2 text-[13px] leading-5 shadow-none gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            طلب جديد
          </Button>
        </div>

        {/* Filter Bar */}
        <FilterBar
          searchPlaceholder="رقم الطلب / الهاتف / الاسم"
          searchValue={search}
          onSearchChange={setSearch}
          filters={[
            {
              key: 'status',
              label: 'اختر الحالة',
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: 'معلق', value: 'pending' },
                { label: 'قيد التنفيذ', value: 'processing' },
                { label: 'تم الشحن', value: 'shipped' },
                { label: 'مُسلَّم', value: 'delivered' },
                { label: 'ملغي', value: 'cancelled' },
              ],
            },
            {
              key: 'payment',
              label: 'طريقة الدفع',
              value: paymentFilter,
              onChange: setPaymentFilter,
              options: [
                { label: 'مدي', value: 'مدي' },
                { label: 'فيزا', value: 'فيزا' },
                { label: 'Apple Pay', value: 'Apple Pay' },
                { label: 'تحويل بنكي', value: 'تحويل بنكي' },
              ],
            },
            {
              key: 'channel',
              label: 'قناة البيع',
              value: channelFilter,
              onChange: setChannelFilter,
              options: [
                { label: 'المتجر الإلكتروني', value: 'online' },
                { label: 'نقطة البيع', value: 'pos' },
                { label: 'الجوال', value: 'mobile' },
              ],
            },
          ]}
          actions={
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-[30px] shrink-0 rounded-lg border border-[#1B2A8C] bg-white text-[#1B2A8C] text-xs font-normal px-[9px] hover:bg-[#1B2A8C]/5 gap-2"
              >
                <Printer className="h-3 w-3" />
                طباعة الفواتير
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-[30px] shrink-0 rounded-lg border border-[#1B2A8C] bg-white text-[#1B2A8C] text-xs font-normal px-[5px] hover:bg-[#1B2A8C]/5 gap-2"
              >
                <Pencil className="h-3 w-3" />
                الحالة
              </Button>
            </>
          }
          onReset={() => {
            setSearch('')
            setStatusFilter('')
            setPaymentFilter('')
            setChannelFilter('')
          }}
        />

        {/* Data Table */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : (
          <DataTable columns={columns} data={filteredOrders} enableSelection />
        )}

        {/* Modals */}
        <OrderModal
          open={orderModalOpen}
          onOpenChange={(open) => {
            setOrderModalOpen(open)
            if (!open) setSelectedOrder(null)
          }}
          initialData={selectedOrder ?? undefined}
          onSave={fetchOrders}
        />

        <OrderDetailsModal
          open={detailsModalOpen}
          onOpenChange={(open) => {
            setDetailsModalOpen(open)
            if (!open) setSelectedOrder(null)
          }}
          order={selectedOrder}
          onSave={fetchOrders}
        />

        <InvoiceModal
          open={invoiceModalOpen}
          onOpenChange={setInvoiceModalOpen}
          order={selectedOrder}
        />

        <DeleteConfirmModal
          open={deleteModalOpen}
          onOpenChange={setDeleteModalOpen}
          title="تأكيد حذف الطلب"
          itemName={selectedOrder?.orderNumber ?? ''}
          onConfirm={() => {
            setDeleteModalOpen(false)
            setSelectedOrder(null)
          }}
        />
      </div>
    </DashboardShell>
  )
}
