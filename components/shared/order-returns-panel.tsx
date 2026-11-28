'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ReturnRequestCard } from '@/components/shared/return-request-card'
import { ReturnsService, type ReturnRequest } from '@/lib/returns-service'

/** Return requests for one order, shown inside the order details modal. Renders nothing when there are none. */
export function OrderReturnsPanel({ orderId }: { orderId: string | number }) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; requests?: ReturnRequest[]; error?: string }>()
  const key = `${orderId}:${revision}`
  const current = result?.key === key ? result : undefined

  useEffect(() => {
    const controller = new AbortController()
    ReturnsService.forOrder(orderId, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        if (!response.success) throw new Error(response.message)
        setResult({ key, requests: response.data ?? [] })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ key, error: error instanceof Error && error.message ? error.message : 'تعذّر تحميل طلبات الإرجاع' })
        }
      })
    return () => controller.abort()
  }, [orderId, key])

  if (!current) {
    return (
      <div role="status" aria-label="جارٍ تحميل طلبات الإرجاع" className="flex h-12 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#1B2A8C]" />
      </div>
    )
  }

  if (current.error) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3 text-sm">
        <span className="flex-1">تعذّر تحميل طلبات الإرجاع. {current.error}</span>
        <Button size="sm" variant="outline" onClick={() => setRevision((n) => n + 1)}>إعادة المحاولة</Button>
      </div>
    )
  }

  if (!current.requests?.length) return null

  return (
    <section aria-labelledby={`order-returns-${orderId}`} className="space-y-3">
      <h3 id={`order-returns-${orderId}`} className="text-sm font-semibold">طلبات الإرجاع</h3>
      {current.requests.map((request) => (
        <ReturnRequestCard key={request.id} request={request} onChanged={() => setRevision((n) => n + 1)} />
      ))}
    </section>
  )
}
