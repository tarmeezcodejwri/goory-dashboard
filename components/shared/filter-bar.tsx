'use client'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Search } from 'lucide-react'

interface FilterOption {
  label: string
  value: string
}

interface FilterBarProps {
  searchPlaceholder?: string
  searchValue: string
  onSearchChange: (value: string) => void
  filters?: {
    key: string
    label: string
    options: FilterOption[]
    value: string
    onChange: (value: string) => void
  }[]
  actions?: React.ReactNode
  onReset?: () => void
}

export function FilterBar({
  searchPlaceholder = 'بحث...',
  searchValue,
  onSearchChange,
  filters = [],
  actions,
  onReset,
}: FilterBarProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {/* Dropdown Filters */}
      {filters.map((filter) => (
        <Select
          key={filter.key}
          items={filter.options}
          value={filter.value}
          onValueChange={(val) => filter.onChange(val ?? '')}
        >
          <SelectTrigger
            aria-label={filter.label}
            className="h-10 w-auto min-w-[83px] max-w-full rounded-lg border-goory-border bg-white px-3 text-xs text-goory-muted shadow-none hover:bg-goory-canvas sm:h-8 [&_svg]:size-3"
          >
            <SelectValue placeholder={filter.label} />
          </SelectTrigger>
          <SelectContent dir="rtl">
            <SelectItem value="">الكل</SelectItem>
            {filter.options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}

      {/* Search Input */}
      <div className="relative -order-1 w-full sm:order-0 sm:w-[220px]">
        <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-goory-muted" />
        <Input
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-10 w-full rounded-lg border-goory-border bg-white ps-9 text-xs text-goory-ink shadow-none placeholder:text-goory-muted sm:h-8"
        />
      </div>

      {/* Spacer pushes action buttons to the opposite side in RTL */}
      <div className="flex-1 min-w-0" />

      {/* Action Buttons */}
      {actions}

      {/* Reset */}
      {onReset && (
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="h-10 rounded-lg border-goory-border bg-white px-3 text-xs text-goory-muted hover:bg-goory-canvas sm:h-8"
        >
          إعادة تعيين
        </Button>
      )}
    </div>
  )
}
