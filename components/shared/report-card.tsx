import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, BarChart3, Package } from 'lucide-react'
import { CurrencyAmount } from '@/components/shared/currency-amount'

interface ReportCardProps {
  title: string
  value: number
  change: number
  type: 'revenue' | 'expenses' | 'profit' | 'orders'
}

const typeConfig = {
  revenue: {
    icon: DollarSign,
    iconColor: 'text-blue-600',
    iconBg: 'bg-blue-50',
  },
  expenses: {
    icon: BarChart3,
    iconColor: 'text-red-600',
    iconBg: 'bg-red-50',
  },
  profit: {
    icon: TrendingUp,
    iconColor: 'text-emerald-600',
    iconBg: 'bg-emerald-50',
  },
  orders: {
    icon: ShoppingCart,
    iconColor: 'text-amber-600',
    iconBg: 'bg-amber-50',
  },
}

export function ReportCard({ title, value, change, type }: ReportCardProps) {
  const config = typeConfig[type]
  const Icon = config.icon
  const isPositive = change >= 0

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm text-slate-500">{title}</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums ltr">
            {type === 'orders' ? value.toLocaleString('ar-SA') : <CurrencyAmount value={value} />}
          </p>
          <div className="flex items-center gap-1">
            {isPositive ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
            <span
              className={cn(
                'text-xs font-medium',
                isPositive ? 'text-emerald-600' : 'text-red-600'
              )}
            >
              {isPositive ? '+' : ''}{change}%
            </span>
            <span className="text-xs text-slate-400 ms-1">مقارنة بالشهر الماضي</span>
          </div>
        </div>
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', config.iconBg)}>
          <Icon className={cn('h-6 w-6', config.iconColor)} />
        </div>
      </div>
    </div>
  )
}
