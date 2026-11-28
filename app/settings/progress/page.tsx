import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'

export default function ProgressPage() {
  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="أشرطة التقدم" />
        <p className="rounded-xl border bg-white p-4 text-sm text-slate-600">إعدادات أشرطة التقدم غير متاحة في الخادم حاليًا.</p>
      </div>
    </DashboardShell>
  )
}
