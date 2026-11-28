'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button, buttonVariants } from '@/components/ui/button'
import { ADMIN_ROLES, type AdminUser } from '@/lib/admin-access'
import { StaffService } from '@/lib/staff-service'

export default function StaffPage() {
  return (
    <DashboardShell>
      <StaffList />
    </DashboardShell>
  )
}

function StaffList() {
  const [staff, setStaff] = useState<AdminUser[] | null>(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [attempt, setAttempt] = useState(0)

  function loadPage(nextPage: number) {
    setStaff(null)
    setError('')
    setPage(nextPage)
    setAttempt((current) => current + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    StaffService.list(page, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        if (!response.success || !response.data) throw new Error('تعذّر تحميل المستخدمين.')
        setStaff(response.data)
        setLastPage(response.meta?.lastPage ?? 1)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('تعذّر تحميل المستخدمين.')
      })
    return () => controller.abort()
  }, [page, attempt])

  return (
    <div className="space-y-4 py-4">
      <PageHeader title="مستخدمو لوحة التحكم" breadcrumb="الرئيسية / الإعدادات / المستخدمون" />

      <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-6">
        <div className="flex justify-end">
          <Link href="/settings/users/new" className={buttonVariants()}>إضافة مستخدم</Link>
        </div>

        {error ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p>{error}</p>
            <Button variant="outline" onClick={() => loadPage(page)}>إعادة المحاولة</Button>
          </div>
        ) : staff === null ? (
          <p role="status" className="text-sm text-slate-500">جارٍ تحميل المستخدمين…</p>
        ) : staff.length === 0 ? (
          <p className="text-sm text-slate-500">لا يوجد مستخدمون.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-128 text-right text-sm">
              <thead className="border-b text-slate-500">
                <tr>
                  {['الاسم', 'البريد الإلكتروني', 'الدور', 'الحالة', 'الإجراء'].map((label) => (
                    <th key={label} scope="col" className="px-2 py-3 font-medium">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((user) => (
                  <tr key={user.id}>
                    <td className="px-2 py-3 font-medium">{user.name}</td>
                    <td className="px-2 py-3"><bdi>{user.email}</bdi></td>
                    <td className="px-2 py-3">{ADMIN_ROLES[user.role]}</td>
                    <td className={`px-2 py-3 ${user.isActive ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {user.isActive ? 'نشط' : 'معطّل'}
                    </td>
                    <td className="px-2 py-3">
                      <Link href={`/settings/users/${user.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })} aria-label={`تعديل حساب ${user.name}`}>
                        تعديل
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {lastPage > 1 && (
          <nav className="flex flex-wrap items-center gap-3 text-sm" aria-label="صفحات المستخدمين">
            <Button variant="outline" disabled={page === 1} onClick={() => loadPage(page - 1)}>السابق</Button>
            <span>صفحة {page} من {lastPage}</span>
            <Button variant="outline" disabled={page >= lastPage} onClick={() => loadPage(page + 1)}>التالي</Button>
          </nav>
        )}
      </section>
    </div>
  )
}
