'use client'

import { useState, useCallback } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { OrderItemThumbnail } from '@/components/shared/order-item-thumbnail'
import { FilterBar } from '@/components/shared/filter-bar'
import { Button } from '@/components/ui/button'
import { OrderDetailsModal } from '@/components/modals/order-details-modal'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { OrderService } from '@/lib/api-services'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import { separateParcel } from '@/lib/delivery-groups'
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
  const [statusFilter, setStatusFilter] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const fetchOrders = useCallback((page: number, search: string, signal: AbortSignal) =>
    OrderService.getAll({
      page, search, perPage: 10, status: statusFilter, paymentMethod: paymentFilter, salesChannel: channelFilter,
    }, signal), [statusFilter, paymentFilter, channelFilter])
  const { search, setSearch, setPage, reload, isLoading, data, meta, error } = usePaginatedList(fetchOrders)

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
      id: 'products',
      header: 'المنتجات',
      cell: ({ row }) => {
        const order = row.original
        const previews = order.itemPreviews ?? order.items.slice(0, 3)
        const remaining = order.itemsCount - previews.length

        if (previews.length === 0) return <span className="text-slate-500">—</span>

        return (
          <div className="flex w-max items-center gap-1.5">
            {previews.map((item) => <OrderItemThumbnail key={item.id} item={item} />)}
            {remaining > 0 && (
              <span className="rounded-md bg-slate-100 px-1.5 py-1 text-xs font-semibold text-slate-600">
                <bdi aria-hidden>+{remaining}</bdi>
                <span className="sr-only">{remaining} عناصر إضافية</span>
              </span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'total',
      header: 'الإجمالي',
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums text-slate-800 text-[13px]">
          <CurrencyAmount value={row.getValue('total')} />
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
      cell: ({ row }) => {
        const separate = separateParcel(row.original)
        const parcel = separate && separate.parcel.status !== row.original.status ? separate.parcel.status : null
        return (
          <div className="space-y-1">
            <StatusBadge status={row.original.status} type="order" label={
              row.original.fulfillmentMethod === 'pickup' ? (row.original.status === 'shipped' ? 'جاهز للاستلام' : row.original.status === 'delivered' ? 'تم الاستلام' : undefined)
                : row.original.fulfillmentMethod === 'digital' && row.original.status === 'delivered' ? 'تم التنفيذ' : undefined
            } />
            {parcel && (
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                الشحنة: <StatusBadge status={parcel} type="order" />
              </div>
            )}
          </div>
        )
      },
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
      <div className="space-y-4">
        <PageHeader title="إدارة الطلبات" breadcrumb="الرئيسية / الطلبات" />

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
              onChange: (value) => { setStatusFilter(value); setPage(1) },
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
              onChange: (value) => { setPaymentFilter(value); setPage(1) },
              options: [
                { label: 'ماستركارد / مدى', value: 'ماستركارد / مدى' },
                { label: 'فيزا', value: 'فيزا' },
                { label: 'آبل باي', value: 'آبل باي' },
                { label: 'تحويل بنكي', value: 'تحويل بنكي' },
                { label: 'الدفع عند الاستلام', value: 'الدفع عند الاستلام' },
                { label: 'تابي', value: 'تابي' },
              ],
            },
            {
              key: 'channel',
              label: 'قناة البيع',
              value: channelFilter,
              onChange: (value) => { setChannelFilter(value); setPage(1) },
              options: [
                { label: 'المتجر الإلكتروني', value: 'web' },
                { label: 'الجوال', value: 'mobile' },
              ],
            },
          ]}
          onReset={() => {
            setSearch('')
            setStatusFilter('')
            setPaymentFilter('')
            setChannelFilter('')
          }}
        />

        {/* Data Table */}
        {isLoading ? (
          <div role="status" aria-label="جارٍ تحميل الطلبات" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل الطلبات. {error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : meta && (
          <DataTable columns={columns} data={data} tabLabel={`الطلبات (${meta.total})`}
            serverPagination={{ ...meta, onPageChange: setPage }} />
        )}

        <OrderDetailsModal
          open={detailsModalOpen}
          onOpenChange={(open) => {
            setDetailsModalOpen(open)
            if (!open) setSelectedOrder(null)
          }}
          order={selectedOrder}
          onSave={reload}
        />
      </div>
    </DashboardShell>
  )
}
