import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { StatusBadge } from '@/components/shared/status-badge'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import type { Order } from '@/types'

interface RecentOrdersProps {
  orders: Order[]
  onView?: (order: Order) => void
  showAll?: boolean
}

export function RecentOrders({ orders, onView, showAll }: RecentOrdersProps) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-goory-border bg-white">
      <div className="flex min-h-11 items-center justify-between gap-2 border-b border-goory-border px-4">
        <h2 className="text-sm font-medium text-black">أحدث الطلبات</h2>
        {showAll && (
          <Link href="/orders" className="inline-flex items-center gap-1 text-xs text-goory-blue hover:underline">
            عرض الكل <ArrowLeft aria-hidden="true" className="size-3" />
          </Link>
        )}
      </div>
      <table className="w-full table-fixed text-xs">
        <thead className="border-b border-goory-border text-goory-muted">
          <tr>
            <th scope="col" className="w-2/5 px-3 py-2.5 text-start font-normal">العميل</th>
            <th scope="col" className="px-2 py-2.5 text-start font-normal">المبلغ</th>
            <th scope="col" className="px-2 py-2.5 text-start font-normal">الحالة</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-goory-border">
          {orders.slice(0, 5).map((order) => (
            <tr key={order.id} className="hover:bg-goory-canvas/50">
              <td className="px-3 py-2.5">
                {onView ? (
                  <button type="button" className="block max-w-full cursor-pointer truncate text-start hover:text-goory-blue hover:underline" title={order.customerName} onClick={() => onView(order)} aria-label={`عرض الطلب ${order.orderNumber}، ${order.customerName}`}>
                    {order.customerName || order.orderNumber}
                  </button>
                ) : <span className="block truncate" title={order.customerName}>{order.customerName || '—'}</span>}
              </td>
              <td className="px-2 py-2.5"><CurrencyAmount value={order.total} /></td>
              <td className="px-2 py-2.5"><StatusBadge status={order.status} type="order" /></td>
            </tr>
          ))}
          {orders.length === 0 && <tr><td colSpan={3} className="px-4 py-5 text-goory-muted">لا توجد طلبات حديثة.</td></tr>}
        </tbody>
      </table>
    </section>
  )
}
