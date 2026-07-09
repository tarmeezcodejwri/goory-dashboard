'use client'

import { useState, useEffect, useCallback } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Tag, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { DataTableRowActions } from '@/components/tables/data-table-row-actions'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { CouponModal } from '@/components/modals/coupon-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { CouponService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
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
      ر.س
    </span>
  )
}

// ============ Page Component ============

export default function CouponsPage() {
  const { toast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<Coupon | null>(null)
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchCoupons = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await CouponService.getAll()
      if (res.success && res.data) {
        setCoupons(res.data)
      } else {
        setCoupons([])
        toast.error('فشل في تحميل كوبونات الخصم', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setCoupons([])
      toast.error('خطأ أثناء تحميل كوبونات الخصم', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchCoupons()
  }, [fetchCoupons])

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
            {type === 'percentage' ? `${value}%` : `${value} ر.س`}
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
      cell: ({ row }) => {
        const date = new Date(row.getValue('validUntil'))
        const day = date.getDate()
        const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
        const monthShort = months[date.getMonth()].substring(0, 3)
        return (
          <span className="text-[12px]" style={{ color: '#6A7282' }}>
            {day} {monthShort}
          </span>
        )
      },
    },
    {
      id: 'status',
      header: 'الحالة',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={row.original.status === 'active'}
            onCheckedChange={async (checked) => {
              const nextStatus = checked ? 'active' : 'inactive'
              setCoupons((prev) =>
                prev.map((c) =>
                  c.id === row.original.id ? { ...c, status: nextStatus } : c
                )
              )
              try {
                await CouponService.update(row.original.id, { status: nextStatus })
                toast.success('تم تحديث حالة الكوبون بنجاح')
              } catch (err) {
                setCoupons((prev) =>
                  prev.map((c) =>
                    c.id === row.original.id ? { ...c, status: checked ? 'inactive' : 'active' } : c
                  )
                )
                toast.error('فشل تحديث حالة الكوبون')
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
        ) : (
          <DataTable columns={columns} data={coupons} />
        )}

        <CouponModal
          open={modalOpen}
          onOpenChange={(o: boolean) => {
            setModalOpen(o)
            if (!o) setSelected(null)
          }}
          initialData={selected ?? undefined}
          onSave={fetchCoupons}
        />
        <DeleteConfirmModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="تأكيد حذف الكوبون"
          itemName={selected?.code ?? ''}
          onConfirm={async () => {
            if (selected) {
              try {
                await CouponService.delete(selected.id)
                toast.success('تم حذف الكوبون بنجاح')
                fetchCoupons()
              } catch (err) {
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
