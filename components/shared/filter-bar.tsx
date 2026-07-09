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
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {/* Dropdown Filters */}
      {filters.map((filter) => (
        <Select
          key={filter.key}
          value={filter.value}
          onValueChange={(val) => filter.onChange(val ?? '')}
        >
          <SelectTrigger
            className="!h-[30px] shrink-0 w-auto min-w-[83px] rounded-lg border border-[#E2E4E9] bg-white px-3 text-xs text-[#757575] shadow-none hover:bg-slate-50 focus:ring-0 [&_svg]:!size-2.5"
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
      <div className="relative shrink-0">
        <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#757575]" />
        <Input
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-[30px] w-full sm:w-[180px] md:w-[220px] rounded-lg border border-[#E2E4E9] bg-white pr-9 text-xs text-[#757575] shadow-none placeholder:text-[#757575] focus-visible:ring-0"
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
          className="h-[30px] rounded-lg border border-[#E2E4E9] bg-white px-3 text-xs text-[#757575] hover:bg-slate-50"
        >
          إعادة تعيين
        </Button>
      )}
    </div>
  )
}
