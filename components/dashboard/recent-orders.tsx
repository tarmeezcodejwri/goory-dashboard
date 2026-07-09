import { StatusBadge } from '@/components/shared/status-badge'
import { formatCurrency } from '@/lib/utils'
import { formatDateShort } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import type { Order } from '@/types'

interface RecentOrdersProps {
  orders: Order[]
  onView?: (order: Order) => void
}

export function RecentOrders({ orders, onView }: RecentOrdersProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-900">آخر الطلبات</h3>
        <Link href="/orders" className="text-sm text-primary-800 hover:underline">
          عرض الكل
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="pb-3 text-right text-xs font-semibold text-slate-500">رقم الطلب</th>
              <th className="pb-3 text-right text-xs font-semibold text-slate-500">العميل</th>
              <th className="pb-3 text-right text-xs font-semibold text-slate-500">التاريخ</th>
              <th className="pb-3 text-right text-xs font-semibold text-slate-500">المبلغ</th>
              <th className="pb-3 text-right text-xs font-semibold text-slate-500">الحالة</th>
              {onView ? (
                <th className="pb-3 text-right text-xs font-semibold text-slate-500">الإجراءات</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {orders.slice(0, 7).map((order) => (
              <tr key={order.id} className="border-b border-slate-50 last:border-0">
                <td className="py-3 text-sm font-mono ltr">{order.orderNumber}</td>
                <td className="py-3 text-sm text-slate-700">{order.customerName}</td>
                <td className="py-3 text-sm text-slate-500">{formatDateShort(order.date)}</td>
                <td className="py-3 text-sm font-medium tabular-nums">{formatCurrency(order.total)}</td>
                <td className="py-3">
                  <StatusBadge status={order.status} type="order" />
                </td>
                {onView ? (
                  <td className="py-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onView(order)}
                    >
                      عرض
                    </Button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
