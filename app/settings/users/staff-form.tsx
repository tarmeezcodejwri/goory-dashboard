'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PageHeader } from '@/components/layout/page-header'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { ADMIN_ROLES, type AdminRole, type AdminUser } from '@/lib/admin-access'
import { ApiError } from '@/lib/api-client'
import { StaffService } from '@/lib/staff-service'
import { useAuthStore } from '@/store/auth-store'

const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  manager: 'يدير جميع الأقسام، بما فيها الإعدادات والمالية وحسابات المستخدمين.',
  editor: 'يدير الطلبات والمنتجات والعملاء والتسويق.',
  support: 'يتابع الطلبات والعملاء ورسائل التواصل ويعرض المنتجات.',
}

const SELECT_CLASS = 'h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'

export function StaffForm({ user }: { user?: AdminUser }) {
  const router = useRouter()
  const { toast } = useToast()
  const ownAccount = useAuthStore((state) => user !== undefined && state.admin?.id === user.id)
  const [role, setRole] = useState<AdminRole>(user?.role ?? 'support')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const title = user ? 'تعديل مستخدم' : 'إضافة مستخدم'

  function errorProps(field: string, hint?: string) {
    return {
      'aria-invalid': Boolean(fieldErrors[field]?.length),
      'aria-describedby': fieldErrors[field]?.length ? `${field}-error` : hint,
    }
  }

  function fieldError(field: string) {
    const message = fieldErrors[field]?.[0]
    return message && <p id={`${field}-error`} className="text-sm text-red-700">{message}</p>
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving) return

    const values = new FormData(event.currentTarget)
    const password = String(values.get('password') ?? '')
    const passwordConfirmation = String(values.get('passwordConfirmation') ?? '')
    setError('')
    setFieldErrors({})

    if (password !== passwordConfirmation) {
      setFieldErrors({ passwordConfirmation: ['كلمتا المرور غير متطابقتين.'] })
      return
    }
    if (new TextEncoder().encode(password).length > 72 || password.includes('\0')) {
      setFieldErrors({ password: ['اختر كلمة مرور لا تتجاوز 72 بايت وتخلو من المحارف غير الصالحة.'] })
      return
    }

    const fields = {
      name: String(values.get('name') ?? '').trim(),
      email: String(values.get('email') ?? '').trim(),
      role,
      ...(user && !ownAccount ? { isActive: values.get('isActive') === '1' } : {}),
      ...(!user || password ? { password, passwordConfirmation } : {}),
    }

    setIsSaving(true)
    try {
      const response = user ? await StaffService.update(user.id, fields) : await StaffService.create(fields)
      if (!response.success || !response.data) throw new Error()

      toast.success(user ? 'تم حفظ بيانات المستخدم' : 'تمت إضافة المستخدم')
      if (ownAccount && password) {
        useAuthStore.getState().clearAuth()
        router.replace('/login')
        return
      }
      if (ownAccount && useAuthStore.getState().admin?.id === response.data.id) {
        useAuthStore.setState({ admin: response.data })
      }
      router.replace('/settings/users')
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        setFieldErrors(error.errors)
        setError('راجع الحقول المحددة وحاول مرة أخرى.')
      } else if (error instanceof ApiError && error.status === 409) {
        setFieldErrors({ email: ['البريد الإلكتروني مستخدم بالفعل.'] })
        setError('راجع الحقول المحددة وحاول مرة أخرى.')
      } else if (error instanceof ApiError && error.status === 403) {
        setError('ليس لديك صلاحية لحفظ هذا الحساب.')
      } else {
        setError('تعذّر حفظ المستخدم. حاول مرة أخرى.')
      }
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-4 py-4">
      <PageHeader title={title} breadcrumb={`الرئيسية / الإعدادات / المستخدمون / ${title}`} />

      <form onSubmit={save} className="max-w-2xl space-y-5 rounded-xl bg-white p-4 shadow-sm sm:p-6">
        <fieldset disabled={isSaving} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="staff-name">الاسم</Label>
            <Input id="staff-name" name="name" defaultValue={user?.name} maxLength={255} autoComplete="off" required {...errorProps('name')} />
            {fieldError('name')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-email">البريد الإلكتروني</Label>
            <Input id="staff-email" name="email" type="email" dir="ltr" defaultValue={user?.email} maxLength={254} autoComplete="off" required {...errorProps('email')} />
            {fieldError('email')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-role">الدور</Label>
            <select id="staff-role" className={SELECT_CLASS} disabled={ownAccount} value={role} onChange={(event) => setRole(event.target.value as AdminRole)} {...errorProps('role', 'role-help')}>
              {Object.entries(ADMIN_ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <p id="role-help" className="text-xs text-slate-500">
              {ownAccount ? 'يمكن لمدير آخر تغيير دور هذا الحساب أو تعطيله.' : ROLE_DESCRIPTIONS[role]}
            </p>
            {user && !ownAccount && role !== user.role && (
              <p className="text-xs text-slate-500">سيحتاج المستخدم إلى تسجيل الدخول مجددًا بعد تغيير دوره.</p>
            )}
            {fieldError('role')}
          </div>
          {user && !ownAccount && (
            <div className="space-y-1.5">
              <Label htmlFor="staff-active">حالة الحساب</Label>
              <select id="staff-active" name="isActive" className={SELECT_CLASS} defaultValue={user.isActive ? '1' : '0'} {...errorProps('isActive', 'active-help')}>
                <option value="1">نشط</option>
                <option value="0">معطّل</option>
              </select>
              <p id="active-help" className="text-xs text-slate-500">يؤدي التعطيل إلى إنهاء جلسات المستخدم ومنع تسجيل دخوله.</p>
              {fieldError('isActive')}
            </div>
          )}
          <div className="space-y-1.5 sm:col-start-1">
            <Label htmlFor="staff-password">{user ? 'كلمة مرور جديدة' : 'كلمة المرور'}</Label>
            <Input id="staff-password" name="password" type="password" dir="ltr" autoComplete="new-password" minLength={12} required={!user} {...errorProps('password', 'password-help')} />
            <p id="password-help" className="text-xs text-slate-500">
              {user ? 'اترك الحقل فارغًا للاحتفاظ بكلمة المرور الحالية. الحد الأدنى لكلمة المرور الجديدة 12 حرفًا.' : 'استخدم 12 حرفًا على الأقل.'}
            </p>
            {fieldError('password')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-password-confirmation">تأكيد كلمة المرور</Label>
            <Input id="staff-password-confirmation" name="passwordConfirmation" type="password" dir="ltr" autoComplete="new-password" required={!user} {...errorProps('passwordConfirmation')} />
            {fieldError('passwordConfirmation')}
          </div>
        </fieldset>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isSaving}>{isSaving ? 'جارٍ الحفظ…' : user ? 'حفظ التعديلات' : 'إضافة المستخدم'}</Button>
          <Link href="/settings/users" className={buttonVariants({ variant: 'outline' })}>العودة إلى المستخدمين</Link>
        </div>
      </form>
    </div>
  )
}
