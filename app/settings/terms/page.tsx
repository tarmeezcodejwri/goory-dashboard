import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'

export default function TermsPage() {
  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="المصطلحات الثابتة" />
        <p className="rounded-xl border bg-white p-4 text-sm text-slate-600">إدارة المصطلحات غير متاحة في الخادم حاليًا.</p>
      </div>
    </DashboardShell>
  )
}
