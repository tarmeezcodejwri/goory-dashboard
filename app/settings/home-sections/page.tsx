'use client'

import { useState } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { FormDialog, ScheduleFields, SwitchField, TextField, scheduleErrors, type FieldErrors } from '@/components/shared/form-dialog'
import { LiveBadge, ResourceState } from '@/components/shared/resource-state'
import { SortableRow, moveItem } from '@/components/shared/sortable-row'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useAdminResource } from '@/hooks/use-admin-resource'
import { useToast } from '@/hooks/use-toast'
import { BANNER_PLACEMENTS } from '@/lib/constants'
import { fromStoreInput, scheduleStatus, scheduleText, toStoreInput } from '@/lib/schedule'
import { HomeSectionService, type HomeSection } from '@/lib/storefront-service'

const TYPE_LABELS: Record<HomeSection['type'], string> = {
  banners: 'بنرات',
  categories: 'الفئات',
  carriers: 'شركات الاتصالات',
  brands: 'العلامات التجارية',
  products: 'منتجات',
}

const SOURCE_LABELS: Record<string, string> = {
  collection: 'مجموعة',
  categoryId: 'فئة رقم',
  brandId: 'علامة تجارية رقم',
  carrierId: 'شركة اتصالات رقم',
  minPrice: 'السعر من',
  maxPrice: 'السعر إلى',
  minRating: 'التقييم من',
}

const SOURCE_VALUES: Record<string, Record<string, string>> = {
  placement: BANNER_PLACEMENTS,
  productType: { sim: 'الشرائح', mobile: 'الهواتف', other: 'منتجات أخرى' },
  planType: { data: 'باقات بيانات', data_voice: 'باقات بيانات ومكالمات' },
  sort: {
    newest: 'الأحدث', price_asc: 'الأقل سعراً', price_desc: 'الأعلى سعراً',
    savings: 'الأكثر توفيراً', best_selling: 'الأكثر مبيعاً', rating: 'الأعلى تقييماً',
  },
  inStock: { true: 'المتوفر فقط' },
}

/** What the section shows, e.g. "منتجات · مجموعة flash-sale". */
function describe(section: HomeSection): string {
  const source = Object.entries(section.source ?? {}).map(([key, value]) =>
    SOURCE_VALUES[key]?.[String(value)] ?? [SOURCE_LABELS[key], value].filter(Boolean).join(' '))
  return [TYPE_LABELS[section.type], ...source].join(' · ')
}

const sectionName = (section: HomeSection) => section.titleAr || describe(section)

function SectionDialog({ section, onClose, onSaved }: { section: HomeSection; onClose: () => void; onSaved: () => void }) {
  const [fields, setFields] = useState({
    titleAr: section.titleAr ?? '',
    titleEn: section.titleEn ?? '',
    itemLimit: String(section.itemLimit),
    startsAt: toStoreInput(section.startsAt),
    endsAt: toStoreInput(section.endsAt),
    isActive: section.isActive,
  })
  const set = (changes: Partial<typeof fields>) => setFields((current) => ({ ...current, ...changes }))

  function validate() {
    const errors: FieldErrors = {}
    const limit = Number(fields.itemLimit)
    if (!Number.isInteger(limit) || limit < 1 || limit > 30) errors.itemLimit = 'أدخل رقماً من 1 إلى 30'
    return { ...errors, ...scheduleErrors(fields) }
  }

  return (
    <FormDialog
      title="تعديل القسم"
      description={describe(section)}
      successMessage="تم تحديث القسم"
      validate={validate}
      save={() => HomeSectionService.update(section.id, {
        titleAr: fields.titleAr.trim() || null,
        titleEn: fields.titleEn.trim() || null,
        itemLimit: Number(fields.itemLimit),
        startsAt: fromStoreInput(fields.startsAt),
        endsAt: fromStoreInput(fields.endsAt),
        isActive: fields.isActive,
      })}
      onClose={onClose}
      onSaved={onSaved}
    >
      {(errors, saving) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="titleAr" label="العنوان بالعربي" maxLength={255} value={fields.titleAr} error={errors.titleAr} disabled={saving}
              onValueChange={(titleAr) => set({ titleAr })} />
            <TextField name="titleEn" label="العنوان بالإنجليزي" dir="ltr" maxLength={255} value={fields.titleEn} error={errors.titleEn} disabled={saving}
              onValueChange={(titleEn) => set({ titleEn })} />
            <ScheduleFields startsAt={fields.startsAt} endsAt={fields.endsAt} errors={errors} disabled={saving} onChange={set} />
            <TextField name="itemLimit" type="number" min={1} max={30} label="أقصى عدد للعناصر" value={fields.itemLimit} error={errors.itemLimit} disabled={saving}
              onValueChange={(itemLimit) => set({ itemLimit })} />
          </div>
          <SwitchField name="isActive" label="مفعّل" checked={fields.isActive} disabled={saving} onCheckedChange={(isActive) => set({ isActive })} />
        </>
      )}
    </FormDialog>
  )
}

export default function HomeSectionsPage() {
  const { toast } = useToast()
  const sections = useAdminResource(HomeSectionService.list)
  const [draft, setDraft] = useState<HomeSection[]>()
  const [editing, setEditing] = useState<HomeSection>()
  const [saving, setSaving] = useState(false)

  function move(from: number, to: number) {
    const next = moveItem(draft ?? sections.data ?? [], from, to)
    setDraft(next.every((section, index) => section.id === sections.data?.[index]?.id) ? undefined : next)
  }

  async function saveOrder() {
    if (!draft) return
    setSaving(true)
    try {
      const response = await HomeSectionService.reorder(draft.map(({ id }) => id))
      if (!response.success || !response.data) throw new Error(response.message)
      sections.setData(response.data)
      setDraft(undefined)
      toast.success('تم حفظ ترتيب الأقسام')
    } catch (error) {
      toast.error('تعذّر حفظ الترتيب', error instanceof Error ? error.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  async function toggle(section: HomeSection) {
    setSaving(true)
    try {
      const response = await HomeSectionService.update(section.id, { isActive: !section.isActive })
      if (!response.success) throw new Error(response.message)
      sections.reload()
    } catch {
      toast.error('تعذّر تحديث حالة القسم')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader
          title="أقسام الصفحة الرئيسية"
          breadcrumb="الرئيسية / أقسام الصفحة الرئيسية"
          description="أقسام الصفحة الرئيسية في التطبيق من الأعلى إلى الأسفل. القسم الذي لا يحتوي على عناصر لا يظهر."
        />
        {draft && (
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={saveOrder} disabled={saving}>{saving ? 'جارٍ الحفظ...' : 'حفظ الترتيب'}</Button>
            <Button variant="outline" disabled={saving} onClick={() => setDraft(undefined)}>إلغاء الترتيب</Button>
          </div>
        )}
        <ResourceState label="الأقسام" resource={sections}>
          {(items) => items.length === 0 ? (
            <p className="rounded-xl border bg-white p-4 text-sm">لا توجد أقسام</p>
          ) : (
            <ol className="space-y-3">
              {(draft ?? items).map((section, index) => (
                <SortableRow
                  key={section.id}
                  index={index}
                  count={items.length}
                  label={sectionName(section)}
                  disabled={saving}
                  onMove={move}
                  actions={(
                    <>
                      <Switch checked={section.isActive} aria-label={`تفعيل ${sectionName(section)}`} disabled={saving || !!draft} onCheckedChange={() => void toggle(section)} />
                      <Button size="sm" variant="outline" disabled={saving || !!draft} onClick={() => setEditing(section)}>تعديل</Button>
                    </>
                  )}
                >
                  <div className="min-w-0 space-y-1 text-xs">
                    <p className="text-sm font-medium">{sectionName(section)}</p>
                    <p className="text-slate-500">
                      {section.titleAr && `${describe(section)} · `}{scheduleText(section)}
                    </p>
                    <LiveBadge {...scheduleStatus(section)} />
                  </div>
                </SortableRow>
              ))}
            </ol>
          )}
        </ResourceState>
      </div>
      {editing && (
        <SectionDialog
          key={editing.id}
          section={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); sections.reload() }}
        />
      )}
    </DashboardShell>
  )
}
