import { cn } from '@/lib/utils'
import {
  ORDER_STATUS_MAP,
  PAYMENT_STATUS_MAP,
  CUSTOMER_STATUS_MAP,
  COUPON_STATUS_MAP,
  PRODUCT_STATUS_MAP,
  INVOICE_STATUS_MAP,
} from '@/lib/constants'

interface StatusBadgeProps {
  label?: string
  status: string
  type?: 'order' | 'payment' | 'customer' | 'coupon' | 'product' | 'invoice'
  className?: string
}

const STATUS_MAPS: Record<string, Record<string, { label: string; className: string }>> = {
  order: ORDER_STATUS_MAP,
  payment: PAYMENT_STATUS_MAP,
  customer: CUSTOMER_STATUS_MAP,
  coupon: COUPON_STATUS_MAP,
  product: PRODUCT_STATUS_MAP,
  invoice: INVOICE_STATUS_MAP,
}

export function StatusBadge({ label, status, type = 'order', className }: StatusBadgeProps) {
  const map = STATUS_MAPS[type] || ORDER_STATUS_MAP
  const config = map[status] || { label: status, className: 'bg-slate-100 text-slate-600' }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        config.className,
        className
      )}
    >
      {label ?? config.label}
    </span>
  )
}
