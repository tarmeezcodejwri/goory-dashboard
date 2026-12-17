'use client'

import { useState } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { FilterBar } from '@/components/shared/filter-bar'
import { Button } from '@/components/ui/button'
import { CustomerModal } from '@/components/modals/customer-modal'
import { CustomerDetailsModal } from '@/components/modals/customer-details-modal'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { formatDateMonthYear, getInitials, formatNumber } from '@/lib/utils'
import { ClientService } from '@/lib/api-services'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import type { Customer } from '@/types'
import { Loader2 } from 'lucide-react'

const fetchCustomers = (page: number, search: string, signal: AbortSignal) =>
  ClientService.getAll({ page, search, perPage: 10 }, signal)

const fetchDuplicates = (page: number, search: string, signal: AbortSignal) =>
  ClientService.getAll({ page, search, perPage: 10, duplicates: true }, signal)

export default function CustomersPage() {
  const [duplicates, setDuplicates] = useState(false)
  const { search, setSearch, setPage, reload, isLoading, data, meta, error } = usePaginatedList(duplicates ? fetchDuplicates : fetchCustomers)
  const [modalOpen, setModalOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selected, setSelected] = useState<Customer | null>(null)

  const columns: ColumnDef<Customer>[] = [
    {
      accessorKey: 'name',
      header: 'الاسم',
      cell: ({ row }) => (
        <div className="flex flex-row items-center gap-[7px]">
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-[#1B2A8C] shrink-0">
            <span className="text-[11px] leading-[16px] text-white">{getInitials(row.original.name)}</span>
          </div>
          <span className="text-[12px] leading-[18px] text-[#000000]">{row.original.name || 'بدون اسم'}</span>
          {row.original.possibleDuplicate && <span className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900">تكرار محتمل</span>}
      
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
      header: 'إجمالي الإنفاق',
      cell: ({ row: { original: { totalSpent } } }) => (
        <span className="text-[12px] leading-[18px] text-[#000000] tabular-nums">
          {totalSpent == null ? 'غير متاح' : <CurrencyAmount value={totalSpent} />}
        </span>
      ),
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
        />
        <div className="space-y-2">
          <button type="button" aria-pressed={duplicates} onClick={() => { setDuplicates(!duplicates); setPage(1) }}
            className="min-h-10 rounded-lg border border-goory-blue px-4 text-sm text-goory-blue aria-pressed:bg-goory-blue aria-pressed:text-white">
            {duplicates ? 'عرض كل العملاء' : 'مراجعة الحسابات المتكررة'}
          </button>
          {duplicates && <p className="text-sm text-goory-muted">هذه الحسابات تشترك في رقم جوال بعد توحيد صيغته. راجع بياناتها قبل اتخاذ أي إجراء.</p>}
        </div>
        <FilterBar searchPlaceholder="الاسم / البريد / الهاتف" searchValue={search} onSearchChange={setSearch} onReset={() => setSearch('')} />
        {isLoading ? (
          <div role="status" aria-label="جارٍ تحميل العملاء" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل العملاء. {error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : meta && (
          <DataTable columns={columns} data={data} tabLabel={"العملاء (" + formatNumber(meta.total) + ")"}
            serverPagination={{ ...meta, onPageChange: setPage }} />
        )}

        <CustomerModal open={modalOpen} onOpenChange={(o: boolean) => { setModalOpen(o); if (!o) setSelected(null) }} initialData={selected ?? undefined} onSave={reload} />
        <CustomerDetailsModal open={detailsOpen} onOpenChange={(o: boolean) => { setDetailsOpen(o); if (!o) setSelected(null) }} customer={selected} onSave={reload} />
      </div>
    </DashboardShell>
  )
}
