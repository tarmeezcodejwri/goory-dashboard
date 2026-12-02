'use client'

import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'

export type FieldErrors = Record<string, string>

/**
 * A dialog with a form. `validate` returns messages by field name; `save` sends the form
 * and returns the API's answer. Field errors from the API reach `children` the same way.
 */
export function FormDialog({ title, description, successMessage, validate, save, onClose, onSaved, children }: {
  title: string
  description: string
  successMessage: string
  validate: () => FieldErrors
  save: () => Promise<{ success: boolean; message?: string }>
  onClose: () => void
  onSaved: () => void
  children: (errors: FieldErrors, saving: boolean) => ReactNode
}) {
  const { toast } = useToast()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const local = validate()
    setErrors(local)
    const firstInvalid = Object.keys(local)[0]
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`#field-${firstInvalid}`)?.focus()
      return
    }

    setSaving(true)
    try {
      const response = await save()
      if (!response.success) throw new Error(response.message)
      toast.success(successMessage)
      onSaved()
    } catch (failure) {
      const fieldErrors = failure instanceof ApiError && failure.errors
      if (fieldErrors) setErrors(Object.fromEntries(Object.entries(fieldErrors).map(([key, messages]) => [key, messages[0]])))
      toast.error('تعذّر الحفظ', fieldErrors ? 'راجع الحقول المحددة' : failure instanceof Error ? failure.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogContent dir="rtl" closeDisabled={saving} className="max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="text-lg leading-snug font-semibold text-goory-blue">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-5">{children(errors, saving)}</DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 border-goory-border bg-white px-5 text-goory-blue" disabled={saving} onClick={onClose}>إلغاء</Button>
            <Button type="submit" className="h-11 bg-goory-blue px-5 text-white hover:bg-goory-blue/90" disabled={saving}>{saving ? 'جارٍ الحفظ...' : 'حفظ'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function TextField({ name, label, hint, error, onValueChange, ...input }: {
  name: string
  label: string
  hint?: string
  error?: string
  onValueChange: (value: string) => void
} & Omit<ComponentProps<typeof Input>, 'name' | 'id' | 'className' | 'onChange' | 'onValueChange'>) {
  const id = `field-${name}`
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-[13px] leading-5 text-goory-ink">
        {label}{input.required && <span aria-hidden="true" className="text-destructive">*</span>}
      </Label>
      <Input
        {...input}
        id={id}
        className="h-11 border-goory-border bg-white"
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined}
        onChange={(event) => onValueChange(event.target.value)}
      />
      {hint && <p id={`${id}-hint`} className="text-xs text-goory-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function SwitchField({ name, label, checked, disabled, onCheckedChange }: {
  name: string
  label: string
  checked: boolean
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-goory-border bg-goory-canvas px-3.5 py-3">
      <Label htmlFor={`field-${name}`} className="block leading-5 text-goory-ink">{label}</Label>
      <Switch id={`field-${name}`} className="shrink-0" checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
    </div>
  )
}

/** Start and end of a schedule; the values are datetime-local strings in store time. */
export function ScheduleFields({ startsAt, endsAt, errors, disabled, onChange }: {
  startsAt: string
  endsAt: string
  errors: FieldErrors
  disabled?: boolean
  onChange: (fields: { startsAt?: string; endsAt?: string }) => void
}) {
  return (
    <>
      <TextField name="startsAt" type="datetime-local" dir="ltr" label="يبدأ في" hint="بتوقيت الرياض. اتركه فارغاً ليبدأ فوراً" value={startsAt}
        error={errors.startsAt} disabled={disabled} onValueChange={(value) => onChange({ startsAt: value })} />
      <TextField name="endsAt" type="datetime-local" dir="ltr" label="ينتهي في" hint="بتوقيت الرياض. اتركه فارغاً ليستمر" min={startsAt || undefined} value={endsAt}
        error={errors.endsAt} disabled={disabled} onValueChange={(value) => onChange({ endsAt: value })} />
    </>
  )
}

export function scheduleErrors({ startsAt, endsAt }: { startsAt: string; endsAt: string }): FieldErrors {
  return startsAt && endsAt && endsAt <= startsAt ? { endsAt: 'وقت الانتهاء يجب أن يكون بعد وقت البدء' } : {}
}

export function Thumbnail({ src }: { src: string | null | undefined }) {
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt="" className="size-12 shrink-0 rounded-lg border bg-white object-contain" />
    : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#F4F5F7]"><ImageIcon className="size-5 text-slate-500" aria-hidden /></span>
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** A logo or icon. The API can replace it but not remove it. */
export function ImageField({ name, label, currentUrl, maxMegabytes, error, disabled, onPick }: {
  name: string
  label: string
  currentUrl: string | null | undefined
  maxMegabytes: number
  error?: string
  disabled?: boolean
  onPick: (file: File) => void
}) {
  const id = `field-${name}`
  const [preview, setPreview] = useState('')
  const [problem, setProblem] = useState('')
  const objectUrl = useRef('')
  const shown = preview || currentUrl
  const message = problem || error

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
  }, [])

  function pick(file?: File) {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return setProblem('الصيغ المسموحة: JPG, PNG, WEBP')
    if (file.size > maxMegabytes * 1024 * 1024) return setProblem(`الحد الأقصى ${maxMegabytes} ميجابايت`)
    setProblem('')
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = URL.createObjectURL(file)
    setPreview(objectUrl.current)
    onPick(file)
  }

  return (
    <div className="space-y-1.5">
      <span id={`${id}-label`} className="block text-[13px] leading-5 font-medium text-goory-ink">{label}</span>
      <input
        id={id}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="peer sr-only"
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        aria-describedby={message ? `${id}-hint ${id}-error` : `${id}-hint`}
        onChange={(event) => {
          pick(event.currentTarget.files?.[0])
          event.currentTarget.value = ''
        }}
      />
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-goory-border bg-goory-canvas p-3 text-sm text-goory-blue transition-colors hover:border-goory-blue/50 hover:bg-goory-blue-soft peer-focus-visible:ring-2 peer-focus-visible:ring-goory-blue/70 peer-disabled:cursor-not-allowed peer-disabled:opacity-60"
      >
        <Thumbnail src={shown} />
        <span>
          <span className="block font-medium">{shown ? 'تغيير الصورة' : 'اختر صورة'}</span>
          <span id={`${id}-hint`} className="text-xs text-goory-muted">JPG أو PNG أو WebP حتى {maxMegabytes} ميجابايت</span>
        </span>
      </label>
      {message && <p id={`${id}-error`} className="text-xs text-destructive">{message}</p>}
    </div>
  )
}
