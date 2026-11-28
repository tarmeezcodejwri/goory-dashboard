import { cn, formatCurrencyNumber } from '@/lib/utils'
import RyalIcon from '@/components/shared/RyalIcon'

interface CurrencyAmountProps {
  value?: number | null
  className?: string
  iconClassName?: string
}

export function CurrencyAmount({ value, className, iconClassName }: CurrencyAmountProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap', className)} dir="ltr">
      {formatCurrencyNumber(value)}
      <RyalIcon className={cn('h-[1em] w-[0.8em] shrink-0', iconClassName)} />
    </span>
  )
}
