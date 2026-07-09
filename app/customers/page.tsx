'use client'

import { useState, useEffect, useCallback } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { FilterBar } from '@/components/shared/filter-bar'
import { Button } from '@/components/ui/button'
import { CustomerModal } from '@/components/modals/customer-modal'
import { CustomerDetailsModal } from '@/components/modals/customer-details-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { formatCurrency, formatDateMonthYear, getInitials, formatNumber, formatRelativeTime } from '@/lib/utils'
import { ClientService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
import type { Customer } from '@/types'
import { ShoppingCart, Phone, Tag, Bell, Loader2 } from 'lucide-react'

export default function CustomersPage() {
  const { toast } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [abandonedCarts, setAbandonedCarts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<Customer | null>(null)

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await ClientService.getAll()
      if (res.success && res.data) {
        setCustomers(res.data)
      } else {
        setCustomers([])
        toast.error('فشل في تحميل العملاء', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setCustomers([])
      toast.error('خطأ أثناء تحميل العملاء', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  const fetchAbandonedCarts = useCallback(async () => {
    try {
      const res = await ClientService.getAbandonedCarts()
      if (res.success && res.data) {
        setAbandonedCarts(res.data)
      } else {
        setAbandonedCarts([])
      }
    } catch (err) {
      setAbandonedCarts([])
    }
  }, [])

  useEffect(() => {
    fetchCustomers()
    fetchAbandonedCarts()
  }, [fetchCustomers, fetchAbandonedCarts])

  const filtered = customers.filter((c) =>
    !search || c.name.includes(search) || c.email.includes(search)
  )

  const columns: ColumnDef<Customer>[] = [
    {
      accessorKey: 'name',
      header: 'الاسم',
      cell: ({ row }) => (
        <div className="flex flex-row items-center gap-[7px]">
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-[#1B2A8C] shrink-0">
            <span className="text-[11px] leading-[16px] text-white">{getInitials(row.original.name)}</span>
          </div>
          <span className="text-[12px] leading-[18px] text-[#000000]">{row.getValue('name')}</span>
      
        </div>
      ),
    },
    {
      accessorKey: 'phone',
      header: 'الهاتف',
      cell: ({ row }) => <span className="text-[12px] leading-[18px] text-[#000000] ltr">{row.getValue('phone')}</span>,
    },
    {
      accessorKey: 'email',
      header: 'البريد الإلكتروني',
      cell: ({ row }) => <span className="text-[11px] leading-[16px] text-[#1B2A8C] ltr">{row.getValue('email')}</span>,
    },
    {
      accessorKey: 'ordersCount',
      header: 'الطلبات',
      cell: ({ row }) => <span className="text-[12px] leading-[18px] text-[#000000] tabular-nums">{row.getValue('ordersCount')}</span>,
    },
    {
      accessorKey: 'totalSpent',
      header: 'القيمة',
      cell: ({ row }) => <span className="text-[12px] leading-[18px] text-[#000000] tabular-nums">{formatCurrency(row.getValue('totalSpent'))}</span>,
    },
    {
      accessorKey: 'createdAt',
      header: 'تاريخ التسجيل',
      cell: ({ row }) => <span className="text-[12px] leading-[18px] text-[#6A7282]">{formatDateMonthYear(row.getValue('createdAt'))}</span>,
    },
    {
      id: 'actions',
      header: 'إجراءات',
      cell: ({ row }) => (
        <div className="flex flex-row items-center gap-2">
          <button
            onClick={() => { setSelected(row.original); setDetailsOpen(true) }}
            className="px-2 py-[3px] bg-white border border-[#1B2A8C] rounded-lg text-[11px] leading-[16px] text-[#1B2A8C] cursor-pointer hover:bg-[#1B2A8C] hover:text-white transition-colors"
          >
            عرض
          </button>
          <button
            onClick={() => { setSelected(row.original); setModalOpen(true) }}
            className="px-2 py-[3px] bg-white border border-[#1B2A8C] rounded-lg text-[11px] leading-[16px] text-[#1B2A8C] cursor-pointer hover:bg-[#1B2A8C] hover:text-white transition-colors"
          >
            تعديل
          </button>
        </div>
      ),
    },
  ]

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="العملاء"
          breadcrumb="الرئيسية / العملاء"
          description="إدارة عملاء المتجر"
          action={
            <Button
              onClick={() => setModalOpen(true)}
              className="bg-[#1B2A8C] hover:bg-[#152270] px-4 py-2 rounded-lg text-[13px] leading-[20px] text-white h-auto"
            >
              + عميل جديد
            </Button>
          }
        />
        <FilterBar searchPlaceholder="بحث بالاسم أو البريد..." searchValue={search} onSearchChange={setSearch} onReset={() => setSearch('')} />
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : (
          <DataTable columns={columns} data={filtered} enableSelection tabLabel={`جميع العملاء (${formatNumber(filtered.length)})`} />
        )}

        {/* Abandoned Carts Section */}
        <div className="space-y-[10px]">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#6A7282]" />
            <span className="text-bold leading-[20px] text-[#000000] font-medium">السلات المتروكة</span>
          </div>
          <div className="flex flex-col gap-[10px]">
            {abandonedCarts.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm bg-white rounded-[10px] border border-[#E2E4E9]">
                لا توجد سلات متروكة حالياً
              </div>
            ) : (
              abandonedCarts.map((cart) => (
                <div
                  key={cart.id}
                  className="flex flex-row items-center gap-3 bg-white border border-[#E2E4E9] rounded-[10px] p-3"
                >
                  {/* Phone Icon Button */}
                  <a
                    href={`tel:${cart.customerPhone}`}
                    className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#EEF1FF] border border-[#E2E4E9] shrink-0 hover:bg-[#E0E5FF] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#6A7282]" />
                  </a>

                  {/* Customer Info */}
                  <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                    <span className="text-[12px] leading-[18px] text-[#000000] font-medium">{cart.customerName}</span>
                    <span className="text-[11px] leading-[16px] text-[#6A7282]">
                      {cart.productName} · {formatNumber(cart.productPrice)} ر.س
                    </span>
                    <span className="text-[10px] leading-[14px] text-[#6A7282]">{formatRelativeTime(cart.abandonedAt)}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-row items-center gap-[6px] shrink-0">
                    <button className="flex items-center gap-1 px-2 py-1 rounded-[7px] bg-[#DCFCE7] border border-[#BBF7D0] text-[#10B981] text-[11px] leading-[16px] cursor-pointer hover:bg-[#C8F5D5] transition-colors">
                      <Tag className="w-3 h-3" />
                      <span>كوبون</span>
                    </button>
                    <button className="flex items-center gap-1 px-2 py-1 rounded-[7px] bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] leading-[16px] cursor-pointer hover:bg-[#DBEAFE] transition-colors">
                      <Bell className="w-3 h-3" />
                      <span>إشعار</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <CustomerModal open={modalOpen} onOpenChange={(o: boolean) => { setModalOpen(o); if (!o) setSelected(null) }} initialData={selected ?? undefined} onSave={fetchCustomers} />
        <CustomerDetailsModal open={detailsOpen} onOpenChange={(o: boolean) => { setDetailsOpen(o); if (!o) setSelected(null) }} customer={selected} onSave={fetchCustomers} />
        <DeleteConfirmModal open={deleteOpen} onOpenChange={setDeleteOpen} title="تأكيد حذف العميل" itemName={selected?.name ?? ''} onConfirm={() => { setDeleteOpen(false); setSelected(null) }} />
      </div>
    </DashboardShell>
  )
}
