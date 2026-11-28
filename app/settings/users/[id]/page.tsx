'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { Button, buttonVariants } from '@/components/ui/button'
import type { AdminUser } from '@/lib/admin-access'
import { ApiError } from '@/lib/api-client'
import { StaffService } from '@/lib/staff-service'
import { StaffForm } from '../staff-form'

export default function EditStaffPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <DashboardShell>
      <EditStaff key={id} id={id} />
    </DashboardShell>
  )
}

function EditStaff({ id }: { id: string }) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [status, setStatus] = useState<number | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    StaffService.get(id, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        if (!response.success || !response.data) throw new Error()
        setUser(response.data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setStatus(error instanceof ApiError ? error.status : 500)
      })
    return () => controller.abort()
  }, [id, attempt])

  if (user) return <StaffForm user={user} />

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
      {status ? (
        <>
          <p role="alert">{status === 404 ? 'حساب المستخدم غير موجود.' : 'تعذّر تحميل حساب المستخدم.'}</p>
          {status !== 404 && (
            <Button variant="outline" onClick={() => { setStatus(null); setAttempt((current) => current + 1) }}>
              إعادة المحاولة
            </Button>
          )}
          <Link href="/settings/users" className={buttonVariants({ variant: 'outline' })}>العودة إلى المستخدمين</Link>
        </>
      ) : (
        <p role="status">جارٍ تحميل حساب المستخدم…</p>
      )}
    </div>
  )
}
