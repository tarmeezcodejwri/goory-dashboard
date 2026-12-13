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
  const [result, setResult] = useState<OrderPaymentSummary | 'failed' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    void apiRequest<OrderPaymentSummary>('/reports/orders/payment-summary', { signal: controller.signal })
      .then(({ success, data }) => {
        if (!success || !data || ![data.paidOrderValue, data.gatewayRefundsOnPaidOrders, data.netPaidOrderValue].every(Number.isFinite)) {
          throw new Error('Incomplete order payment summary')
        }
        if (!controller.signal.aborted) setResult(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult('failed')
      })

    return () => controller.abort()
  }, [attempt])

  const summary = result === 'failed' ? null : result

  return (
    <div className="space-y-6">
      <PageHeader
        title="المالية والفواتير"
        action={<Link href="/reports" className="text-sm font-medium text-[#1B2A8C] hover:underline">عرض تقرير الطلبات</Link>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <FinanceCard
          title="قيمة الطلبات المدفوعة"
          value={summary?.paidOrderValue ?? null}
          loading={result === null}
          subtitle="جميع الطلبات بحالة مدفوع، بما فيها مبالغ المحفظة. لا يشمل الطلبات المستردة بالكامل."
          type="revenue"
        />
        <FinanceCard
          title="استردادات بوابات الدفع"
          value={summary?.gatewayRefundsOnPaidOrders ?? null}
          loading={result === null}
          subtitle="المبالغ المستردة عبر البوابة للطلبات التي ما زالت بحالة مدفوع فقط."
          type="expenses"
        />
        <FinanceCard
          title="صافي قيمة الطلبات المدفوعة"
          value={summary?.netPaidOrderValue ?? null}
          loading={result === null}
          subtitle="القيمة بعد خصم الاستردادات أعلاه، قبل احتساب المصروفات أو رسوم التحصيل."
          type="profit"
        />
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
