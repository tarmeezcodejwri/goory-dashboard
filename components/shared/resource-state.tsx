'use client'

import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** The loading and error states of a page that shows one resource. */
export function ResourceState<T>({ label, resource, children }: {
  /** With the definite article: "المجموعات". */
  label: string
  resource: { data?: T; error?: string; reload: () => void }
  children: (data: T) => ReactNode
}) {
  if (resource.error) {
    return (
      <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
        <p>تعذّر تحميل {label}. {resource.error}</p>
        <Button variant="outline" onClick={resource.reload}>إعادة المحاولة</Button>
      </div>
    )
  }
  if (resource.data === undefined) {
    return (
      <div role="status" aria-label={`جارٍ تحميل ${label}`} className="flex h-40 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
      </div>
    )
  }
  return children(resource.data)
}

export function LiveBadge({ live, label }: { live: boolean; label: string }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${live ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
      {label}
    </span>
  )
}
