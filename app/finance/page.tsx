import Link from 'next/link'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { FinanceCard } from '@/components/shared/finance-card'

export default function FinancePage() {
  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader title="المالية والفواتير" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FinanceCard title="الإيرادات المحصّلة" value={null} type="revenue" />
          <FinanceCard title="المصروفات" value={null} type="expenses" />
          <FinanceCard title="صافي الربح" value={null} type="profit" />
        </div>
        <section className="space-y-3 rounded-xl border bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">سجل الفواتير</h2>
          <p className="text-sm text-slate-600">سجل الفواتير والبيانات المحاسبية غير متاحين من الخادم حاليًا.</p>
          <Link href="/orders" className="inline-block text-sm font-medium text-[#1B2A8C] hover:underline">عرض الطلبات</Link>
        </section>
      </div>
    </DashboardShell>
  )
}
