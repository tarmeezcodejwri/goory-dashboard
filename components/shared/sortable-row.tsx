'use client'

import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || !(from in items) || !(to in items)) return items
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** A list row ordered by dragging or with its up/down buttons. */
export function SortableRow({ index, count, label, disabled = false, onMove, actions, children }: {
  index: number
  count: number
  label: string
  disabled?: boolean
  onMove: (from: number, to: number) => void
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <li
      draggable={!disabled}
      onDragStart={(event) => event.dataTransfer.setData('text/plain', String(index))}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        const from = event.dataTransfer.getData('text/plain')
        if (!disabled && /^\d+$/.test(from)) onMove(Number(from), index)
      }}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <GripVertical className={`size-4 shrink-0 text-slate-500 ${disabled ? 'opacity-40' : 'cursor-grab'}`} aria-hidden />
        {children}
      </div>
      <div className="flex items-center gap-1">
        <Button size="icon-sm" variant="ghost" aria-label={`رفع ${label}`} disabled={disabled || index === 0} onClick={() => onMove(index, index - 1)}>
          <ArrowUp className="size-4" />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label={`خفض ${label}`} disabled={disabled || index === count - 1} onClick={() => onMove(index, index + 1)}>
          <ArrowDown className="size-4" />
        </Button>
        {actions}
      </div>
    </li>
  )
}
