'use client'

import { useState } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Tag, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { CouponModal } from '@/components/modals/coupon-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { CouponService } from '@/lib/api-services'
import RyalIcon from '@/components/shared/RyalIcon'
import { useToast } from '@/hooks/use-toast'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import { formatDate } from '@/lib/utils'
import type { Coupon } from '@/types'

// ============ Custom Components ============

function TypeBadge({ type }: { type: 'percentage' | 'fixed' }) {
  if (type === 'percentage') {
    return (
      <span
        className="inline-flex h-6 w-8 items-center justify-center rounded-full text-xs font-medium"
        style={{ backgroundColor: '#EDE9FE', color: '#7C3AED' }}
      >
        %
      </span>
    )
  }
  return (
    <span
      className="inline-flex h-6 items-center justify-center rounded-full px-3 text-xs font-medium"
      style={{ backgroundColor: '#DCFCE7', color: '#10B981' }}
    >
      <RyalIcon className="h-3 w-[10px]" />
    </span>
  )
}

// ============ Page Component ============

const fetchCoupons = (page: number, _search: string, signal: AbortSignal) => CouponService.getAll(page, signal)

export default function CouponsPage() {
  const { toast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<Coupon | null>(null)
  const { data, meta, error, reload, setPage, isLoading } = usePaginatedList(fetchCoupons)
  const [updating, setUpdating] = useState<string>()

  const columns: ColumnDef<Coupon>[] = [
    {
      accessorKey: 'code',
      header: 'الكود',
      cell: ({ row }) => (
        <span className="font-bold text-[13px]" style={{ color: '#1B2A8C' }}>
          {row.getValue('code')}
        </span>
      ),
    },
    {
      accessorKey: 'discountType',
      header: 'النوع',
      cell: ({ row }) => (
        <TypeBadge type={row.getValue('discountType')} />
      ),
    },
    {
      accessorKey: 'discountValue',
      header: 'القيمة',
      cell: ({ row }) => {
        const value = row.getValue('discountValue') as number
        const type = row.original.discountType
        return (
          <span className="font-normal text-[12px]" style={{ color: '#000000' }}>
            {type === 'percentage' ? `${value}%` : (
              <span className="inline-flex items-center gap-1 whitespace-nowrap" dir="ltr">
                {value}
                <RyalIcon className="h-3 w-[10px] shrink-0" />
              </span>
            )}
          </span>
        )
      },
    },
    {
      id: 'usage',
      header: 'الاستخدام',
      cell: ({ row }) => {
        const used = row.original.usageCount
        const max = row.original.usageLimit
        return (
          <span className="text-[12px]" style={{ color: '#6A7282' }}>
            {used}/{max ?? '∞'}
          </span>
        )
      },
    },
    {
      accessorKey: 'validUntil',
      header: 'الانتهاء',
      cell: ({ row }) => (
        <span className="text-[12px] text-slate-500">
          {row.original.validUntil ? formatDate(row.original.validUntil) : "بلا تاريخ انتهاء"}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'الحالة',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={row.original.status === 'active'}
            disabled={!!updating}
            onCheckedChange={async (checked) => {
              const status = checked ? "active" : "inactive"
              setUpdating(row.original.id)
              try {
                const response = await CouponService.update(row.original.id, { status })
                if (!response.success || response.data?.status !== status) throw new Error(response.message)
                reload()
                toast.success("تم تحديث حالة الكوبون")
              } catch {
                toast.error("فشل تحديث حالة الكوبون")
              } finally {
                setUpdating(undefined)
              }
            }}
          />
          <button
            className="text-[12px]"
            style={{ color: '#1B2A8C' }}
            onClick={() => {
              setSelected(row.original)
              setModalOpen(true)
            }}
          >
            تعديل
          </button>
          <button className="text-[12px] text-red-700" onClick={() => { setSelected(row.original); setDeleteOpen(true) }}>
            حذف
          </button>
        </div>
      ),
    },
  ]

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="كوبونات الخصم"
          breadcrumb="الرئيسية / كوبونات الخصم"
          action={
            <Button onClick={() => setModalOpen(true)} className="bg-[#1B2A8C] hover:bg-[#16237a] text-white">
              <Plus className="w-4 h-4 ms-2" />
              كوبون جديد
            </Button>
          }
        />

        {/* Action Link */}
        <div className="flex items-center justify-end gap-2">
          <span className="text-[13px]" style={{ color: '#000000' }}>
            كوبونات الخصم
          </span>
          <Tag className="h-4 w-4" style={{ color: '#000000' }} />
        </div>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل الكوبونات. {error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : meta && (
          <DataTable columns={columns} data={data} serverPagination={{ ...meta, onPageChange: setPage }} />
        )}

        <CouponModal
          open={modalOpen}
          onOpenChange={(o: boolean) => {
            setModalOpen(o)
            if (!o) setSelected(null)
          }}
          initialData={selected ?? undefined}
          onSave={reload}
        />
        <DeleteConfirmModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="تأكيد حذف الكوبون"
          itemName={selected?.code ?? ''}
          onConfirm={async () => {
            if (selected) {
              try {
                const response = await CouponService.delete(selected.id)
                if (!response.success) throw new Error(response.message)
                toast.success('تم حذف الكوبون بنجاح')
                reload()
              } catch {
                toast.error('فشل حذف الكوبون')
              }
            }
            setDeleteOpen(false)
            setSelected(null)
          }}
        />
      </div>
    </DashboardShell>
  )
}
