'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Loader2, Sparkles } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { SidebarCategoryModal, ICON_REGISTRY } from '@/components/modals/sidebar-category-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { ApiError } from '@/lib/api-client'
import { SidebarService, type SidebarItem } from '@/lib/api-services'
import { useAuthStore } from '@/store/auth-store'

export default function SidebarSettingsPage() {
  const { toast } = useToast()
  const authenticated = useAuthStore((state) => state.isAuthenticated)
  const [items, setItems] = useState<SidebarItem[]>()
  const [draft, setDraft] = useState<SidebarItem[]>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<SidebarItem>()
  const [deleting, setDeleting] = useState<SidebarItem>()
  const orderedItems = draft ?? items ?? []

  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    void SidebarService.getAll(controller.signal).then((response) => {
      if (controller.signal.aborted) return
      if (!response.success || !response.data) throw new Error(response.message)
      setItems(response.data)
    }).catch((loadError: unknown) => {
      if (!controller.signal.aborted) setError(loadError instanceof Error ? loadError.message || 'أعد المحاولة.' : 'أعد المحاولة.')
    })
    return () => controller.abort()
  }, [authenticated, revision])

  function move(from: number, to: number) {
    const source = orderedItems[from]
    const target = orderedItems[to]
    if (saving || !source || !target || from === to || source.parentId !== target.parentId) return
    const next = [...orderedItems]
    next.splice(from, 1)
    next.splice(to, 0, source)
    setDraft(next.every((item, index) => item.id === items?.[index].id) ? undefined : next)
  }

  async function saveOrder() {
    if (!draft) return
    setSaving(true)
    try {
      const response = await SidebarService.reorder(draft.map(({ id }) => id))
      if (!response.success || !response.data) throw new Error(response.message)
      setItems(response.data)
      setDraft(undefined)
      toast.success('تم حفظ ترتيب القائمة')
    } catch (saveError) {
      const message = saveError instanceof ApiError
        ? Object.values(saveError.errors ?? {})[0]?.[0] || saveError.message
        : undefined
      toast.error('تعذّر حفظ الترتيب', message || 'يمكنك إعادة المحاولة أو تحميل أحدث ترتيب من الخادم.')
    } finally {
      setSaving(false)
    }
  }

  function reload() {
    setItems(undefined)
    setDraft(undefined)
    setError(undefined)
    setRevision((value) => value + 1)
  }

  function replaceItem(item: SidebarItem) {
    setItems((previous) => previous?.map((entry) => entry.id === item.id ? item : entry))
  }

  async function toggle(item: SidebarItem) {
    setSaving(true)
    try {
      const response = await SidebarService.update(item.id, { isActive: !item.isActive })
      if (!response.success || response.data?.isActive !== !item.isActive) throw new Error(response.message)
      replaceItem(response.data)
    } catch {
      toast.error('تعذّر تحديث ظهور العنصر')
    } finally {
      setSaving(false)
    }
  }

  async function removeItem() {
    if (!deleting) return
    setSaving(true)
    try {
      const response = await SidebarService.delete(deleting.id)
      if (!response.success) throw new Error(response.message)
      toast.success('تم حذف العنصر')
      setDeleting(undefined)
      reload()
    } catch {
      toast.error('تعذّر حذف عنصر القائمة')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        <PageHeader title="قائمة المتجر الجانبية" breadcrumb="الرئيسية / قائمة المتجر" />
        {draft && (
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={saveOrder} disabled={saving}>{saving ? 'جارٍ الحفظ...' : 'حفظ الترتيب'}</Button>
            <Button variant="outline" disabled={saving} onClick={() => setDraft(undefined)}>إلغاء الترتيب</Button>
            <Button variant="outline" disabled={saving} onClick={reload}>إعادة التحميل</Button>
          </div>
        )}
        {error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل القائمة. {error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : !items ? (
          <div role="status" aria-label="جارٍ تحميل قائمة المتجر" className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : orderedItems.length === 0 ? (
          <p className="rounded-xl border bg-white p-4 text-sm">لا توجد عناصر في القائمة الجانبية</p>
        ) : (
          <ul className="space-y-3">
            {orderedItems.map((item, index) => {
              const Icon = (item.icon && ICON_REGISTRY[item.icon]?.icon) || Sparkles
              const siblings = orderedItems.filter((entry) => entry.parentId === item.parentId)
              const siblingIndex = siblings.indexOf(item)
              const parent = item.parentId == null ? undefined : items.find((entry) => entry.id === item.parentId)
              return (
                <li key={item.id} draggable={!saving} onDragStart={(event) => event.dataTransfer.setData('text/plain', String(item.id))}
                  onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
                    event.preventDefault()
                    const sourceId = Number(event.dataTransfer.getData('text/plain'))
                    move(orderedItems.findIndex((entry) => entry.id === sourceId), index)
                  }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3">
                  <div className="flex items-center gap-3">
                    <GripVertical className="size-4 cursor-grab text-slate-500" aria-hidden />
                    <Icon className="size-4 text-[#1B2A8C]" aria-hidden />
                    <div>
                      <p className="text-sm font-medium">{item.titleAr}</p>
                      <p className="text-xs text-slate-500"><bdi>{item.titleEn}</bdi>{parent && ' · ' + parent.titleAr}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label={'رفع ' + item.titleAr}
                      disabled={saving || siblingIndex === 0} onClick={() => move(index, orderedItems.indexOf(siblings[siblingIndex - 1]))}>
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={'خفض ' + item.titleAr}
                      disabled={saving || siblingIndex === siblings.length - 1} onClick={() => move(index, orderedItems.indexOf(siblings[siblingIndex + 1]))}>
                      <ArrowDown className="size-4" />
                    </Button>
                    <Switch checked={item.isActive} aria-label={'إظهار ' + item.titleAr} disabled={saving || !!draft} onCheckedChange={() => toggle(item)} />
                    <Button size="sm" variant="outline" disabled={saving || !!draft} onClick={() => setEditing(item)}>تعديل</Button>
                    <Button size="sm" variant="outline" disabled={saving || !!draft} onClick={() => setDeleting(item)}>حذف</Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {editing && <SidebarCategoryModal key={editing.id} item={editing} onClose={() => setEditing(undefined)}
        onSaved={(item) => { replaceItem(item); setEditing(undefined) }} />}
      <DeleteConfirmModal open={!!deleting} onOpenChange={(open) => { if (!open && !saving) setDeleting(undefined) }}
        title="حذف عنصر القائمة" itemName={deleting?.titleAr ?? ''} onConfirm={removeItem} isLoading={saving} />
    </DashboardShell>
  )
}
