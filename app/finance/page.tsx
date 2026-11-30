'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { FinanceCard } from '@/components/shared/finance-card'
import { Button } from '@/components/ui/button'
import { apiRequest } from '@/lib/api-client'
import type { OrderPaymentSummary } from '@/types'

function FinanceContent() {
  const [result, setResult] = useState<number | 'failed' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    void apiRequest<OrderPaymentSummary>('/reports/orders/payment-summary', { signal: controller.signal })
      .then(({ success, data }) => {
        if (!success || !data || !Number.isFinite(data.netPaidOrderValue)) {
          throw new Error('Incomplete order payment summary')
        }
        if (!controller.signal.aborted) setResult(data.netPaidOrderValue)
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult('failed')
      })

    return () => controller.abort()
  }, [attempt])

  return (
    <div className="space-y-6">
      <PageHeader
        title="المالية والفواتير"
        action={<Link href="/reports" className="text-sm font-medium text-[#1B2A8C] hover:underline">عرض تقرير الطلبات</Link>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <FinanceCard
          title="صافي قيمة الطلبات المدفوعة"
          value={typeof result === 'number' ? result : null}
          loading={result === null}
          subtitle="إجمالي سجل الطلبات المدفوعة بعد خصم مبالغ الاسترداد المسجّلة عليها"
          type="revenue"
        />
        <FinanceCard title="المصروفات" value={null} type="expenses" />
        <FinanceCard title="صافي الربح" value={null} type="profit" />
      </div>
      {result === 'failed' && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-600">تعذّر تحميل ملخص الطلبات المدفوعة.</p>
          <Button variant="outline" onClick={() => { setResult(null); setAttempt((current) => current + 1) }}>إعادة المحاولة</Button>
        </div>
      )}
      <section className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">سجل الفواتير</h2>
        <p className="text-sm text-slate-600">سجل الفواتير والبيانات المحاسبية غير متاحين من الخادم حاليًا.</p>
        <Link href="/orders" className="inline-block text-sm font-medium text-[#1B2A8C] hover:underline">عرض الطلبات</Link>
      </section>
    </div>
  )
}

export default function FinancePage() {
  return <DashboardShell><FinanceContent /></DashboardShell>
}
