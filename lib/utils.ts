import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/** Convert Western Arabic digits (0-9) to Eastern Arabic-Indic digits (٠-٩) */
function toArabicDigits(str: string): string {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  return str.replace(/[0-9]/g, d => arabicDigits[parseInt(d, 10)])
}

export function formatCurrency(value?: number | null): string {
  const num = typeof value === 'number' ? value : Number(value)
  const safeNum = isNaN(num) ? 0 : num
  const formatted = safeNum.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return toArabicDigits(formatted) + ' ر.س'
}

export function formatDate(date?: Date | string | null): string {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  const months = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ]
  const day = toArabicDigits(String(d.getDate()))
  const month = months[d.getMonth()]
  const year = toArabicDigits(String(d.getFullYear()))
  return `${day} ${month} ${year}`
}

export function formatDateShort(date?: Date | string | null): string {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  const day = toArabicDigits(String(d.getDate()).padStart(2, '0'))
  const month = toArabicDigits(String(d.getMonth() + 1).padStart(2, '0'))
  const year = toArabicDigits(String(d.getFullYear()))
  return `${year}/${month}/${day}`
}

export function formatDateMonthYear(date?: Date | string | null): string {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  const months = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ]
  const month = months[d.getMonth()]
  const year = toArabicDigits(String(d.getFullYear()))
  return `${month} ${year}`
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
}

export function formatNumber(value?: number | null): string {
  const num = typeof value === 'number' ? value : Number(value)
  const safeNum = isNaN(num) ? 0 : num
  return toArabicDigits(safeNum.toLocaleString('en-US'))
}

export function formatRelativeTime(date?: Date | string | null): string {
  if (!date) return '-'
  const now = new Date()
  const then = new Date(date)
  if (isNaN(then.getTime())) return '-'
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / (60 * 60 * 1000))
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000))

  if (diffMins < 1) return 'الآن'
  if (diffMins < 60) return `تُركت قبل ${toArabicDigits(String(diffMins))} دقيقة`
  if (diffHours < 24) return `تُركت قبل ${toArabicDigits(String(diffHours))} ${diffHours === 1 ? 'ساعة' : diffHours === 2 ? 'ساعتين' : 'ساعات'}`
  return `تُركت قبل ${toArabicDigits(String(diffDays))} ${diffDays === 1 ? 'يوم' : diffDays === 2 ? 'يومين' : 'أيام'}`
}

/** Deterministic pseudo-random value for mock data (SSR-safe, replaces Math.random) */
export function seededValue(seed: number, min: number, max: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  const frac = x - Math.floor(x)
  return Math.round((frac * (max - min) + min) * 100) / 100
}

/** Deterministic integer version for counts */
export function seededInt(seed: number, min: number, max: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  const frac = x - Math.floor(x)
  return Math.floor(frac * (max - min + 1)) + min
}
