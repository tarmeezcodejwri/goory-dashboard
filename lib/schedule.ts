// Start/end times of collections and home sections. The API stores UTC; staff read and
// type store time (Riyadh, UTC+3 all year) whatever their browser's time zone is.

const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000

export interface Schedule {
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
}

/** API time → value of a datetime-local input. */
export function toStoreInput(value: string | null | undefined): string {
  return value ? new Date(Date.parse(value) + RIYADH_OFFSET_MS).toISOString().slice(0, 16) : ''
}

/** Value of a datetime-local input → API time. */
export function fromStoreInput(value: string): string | null {
  return value ? new Date(`${value}+03:00`).toISOString() : null
}

const formatter = new Intl.DateTimeFormat('ar-SA', {
  calendar: 'gregory',
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Riyadh',
})

export function scheduleText({ startsAt, endsAt }: Schedule): string {
  const from = startsAt && `من ${formatter.format(new Date(startsAt))}`
  const to = endsAt && `حتى ${formatter.format(new Date(endsAt))}`
  return [from, to].filter(Boolean).join(' ') || 'بدون فترة محددة'
}

/** The same rule the API uses to decide what the app shows. */
export function scheduleStatus({ isActive, startsAt, endsAt }: Schedule): { live: boolean; label: string } {
  const now = Date.now()
  if (!isActive) return { live: false, label: 'غير مفعّل' }
  if (endsAt && Date.parse(endsAt) <= now) return { live: false, label: 'انتهت الفترة' }
  if (startsAt && Date.parse(startsAt) > now) return { live: false, label: 'لم تبدأ الفترة' }
  return { live: true, label: 'مفعّل الآن' }
}
