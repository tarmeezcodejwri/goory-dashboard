import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'
import type { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: ReactNode
  change?: number
  changeLabel?: string
  icon?: React.ElementType
  iconColor?: string
  iconBg?: string
}

export function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  iconColor = 'text-blue-600',
  iconBg = 'bg-blue-50',
}: StatCardProps) {
  return (
    <div className="min-h-[108px] min-w-0 rounded-2xl border border-goory-border border-t-[3px] bg-white px-3 py-3 sm:min-h-[148px] sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-2">
          <p className="text-xs text-goory-muted">{title}</p>
          <div className="break-words text-[clamp(1.35rem,3vw,2.25rem)] leading-tight font-bold text-black tabular-nums">{value}</div>
          {change !== undefined && (
            <div className="flex items-center gap-1">
              {change >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span
                className={cn(
                  "text-xs font-medium",
                  change >= 0 ? "text-emerald-600" : "text-red-600"
                )}
              >
                {change >= 0 ? '+' : ''}{change}%
              </span>
              {changeLabel && (
                <span className="text-xs text-slate-400">{changeLabel}</span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <div className={cn("hidden size-10 shrink-0 items-center justify-center rounded-full sm:flex", iconBg)}>
            <Icon className={cn("size-5", iconColor)} />
          </div>
        )}
      </div>
    </div>
  )
}
