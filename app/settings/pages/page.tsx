'use client'

import { useState, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { PageContentModal } from '@/components/modals/page-content-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { FileText, Link2, Loader2, Plus } from 'lucide-react'
import type { PageContent } from '@/types'
import { PageService } from '@/lib/api-services'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/auth-store'

export default function StaticPagesSettingsPage() {
  const { toast } = useToast()
  const authenticated = useAuthStore((state) => state.isAuthenticated)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ revision: number; pages?: PageContent[]; error?: string }>()
  const [saving, setSaving] = useState(false)
  const current = result?.revision === revision ? result : undefined
  const reload = () => setRevision((value) => value + 1)

  // ── Modal state ──────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selectedPage, setSelectedPage] = useState<PageContent | null>(null)

  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    void PageService.getAll(controller.signal).then((response) => {
      if (controller.signal.aborted) return
      if (!response.success || !response.data) throw new Error(response.message)
      setResult({ revision, pages: response.data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setResult({ revision, error: (error instanceof Error && error.message) || 'أعد المحاولة.' })
      }
    })
    return () => controller.abort()
  }, [authenticated, revision])

  const openAddModal = () => {
    setSelectedPage(null)
    setModalOpen(true)
  }

  const openEditModal = (page: PageContent) => {
    setSelectedPage(page)
    setModalOpen(true)
  }

  const handleDelete = (page: PageContent) => {
    setSelectedPage(page)
    setDeleteOpen(true)
  }

  const confirmDelete = async () => {
    if (selectedPage) {
      setSaving(true)
      try {
        const response = await PageService.delete(selectedPage.id)
        if (!response.success) throw new Error(response.message)
        toast.success('تم حذف الصفحة بنجاح')
        setDeleteOpen(false)
        setSelectedPage(null)
        reload()
      } catch {
        toast.error('فشل حذف الصفحة')
      } finally {
        setSaving(false)
      }
    }
  }

  const handleSave = () => {
    setModalOpen(false)
    setSelectedPage(null)
    reload()
  }

  const toggleItem = async (id: string) => {
    const page = current?.pages?.find((p) => p.id === id)
    if (!page) return
    const nextVisible = !page.visible

    setSaving(true)
    try {
      const response = await PageService.update(id, { visible: nextVisible })
      if (!response.success || response.data?.visible !== nextVisible) throw new Error(response.message)
      reload()
    } catch {
      toast.error('فشل تحديث حالة الصفحة')
    } finally {
      setSaving(false)
    }
  }


  return (
    <DashboardShell>
      <div className="space-y-4">
        <PageHeader title="التحكم بالصفحات الثابتة" breadcrumb="الرئيسية / الصفحات الثابتة" />
        <h2 className="flex items-center gap-2 text-[13px] font-medium text-goory-ink">
          <Link2 aria-hidden="true" className="size-4" />
          إدارة الصفحات الثابتة
        </h2>

        {/* Page Cards */}
        {!current ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : current.error ? (
          <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
            <p>تعذّر تحميل الصفحات. {current.error}</p>
            <Button variant="outline" onClick={reload}>إعادة المحاولة</Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {current.pages?.length === 0 && <p className="rounded-xl border bg-white p-4 text-sm">لا توجد صفحات ثابتة</p>}
            {current.pages?.map((page) => (
              <div
                key={page.id}
                id={page.slug}
                className="flex min-h-[55px] flex-wrap items-center justify-between gap-3 rounded-xl border border-goory-border bg-white px-3 py-2.5 sm:flex-nowrap"
              >
                {/* Right Side (Info Group) */}
                <div className="flex min-w-0 items-center gap-2.5">
                  {/* Page/Document Icon in gray container */}
                  <div className="flex items-center justify-center w-8 h-8 bg-[#F4F5F7] rounded-lg shrink-0">
                    <FileText className="w-[14px] h-[14px] text-black" />
                  </div>

                  {/* Text Content */}
                  <div className="min-w-0 space-y-0.5 break-words">
                    <span className="block text-xs leading-[18px] font-medium text-goory-ink">
                      {page.title}
                    </span>
                    <span className="block text-[10px] leading-[15px] text-goory-muted">
                      <bdi>{page.slug}</bdi>
                      <span className={page.visible ? 'ms-2 text-emerald-700' : 'ms-2 text-amber-700'}>
                        {page.visible ? 'منشورة' : 'مسودة غير منشورة'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Left Side (Actions Group) */}
                <div className="flex shrink-0 items-center gap-2.5">
                  {/* Toggle Switch */}
                  <Switch
                    checked={page.visible}
                    disabled={saving}
                    aria-label={`عرض ${page.title} في المتجر`}
                    onCheckedChange={() => toggleItem(page.id)}
                    className="data-checked:bg-[#1B2A8C]"
                  />

                  {/* Edit Button */}
                  <button
                    onClick={() => openEditModal(page)}
                    className="flex items-center justify-center w-[39px] h-[31px] rounded-lg border border-[#1B2A8C] bg-white text-[10px] leading-[15px] text-[#1B2A8C] font-medium cursor-pointer hover:bg-[#1B2A8C] hover:text-white transition-colors"
                  >
                    تعديل
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDelete(page)}
                    className="flex items-center justify-center w-[37px] h-[31px] rounded-lg border border-[#962616] bg-white text-[10px] leading-[15px] text-[#962616] font-medium cursor-pointer hover:bg-[#962616] hover:text-white transition-colors"
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}


        {/* Add New Page Button (full-width, navy) */}
        <Button
          onClick={openAddModal}
          className="min-h-11 w-full justify-start rounded-lg bg-goory-blue px-3 text-xs text-white hover:bg-goory-blue/90 sm:min-h-8"
        >
          <Plus aria-hidden="true" className="size-4" />
          إضافة صفحة جديدة
        </Button>
      </div>

      {/* Edit/Add Modal */}
      {modalOpen && <PageContentModal
        key={selectedPage?.id ?? 'new'}
        open={modalOpen}
        onOpenChange={(o) => { setModalOpen(o); if (!o) setSelectedPage(null) }}
        initialData={selectedPage ?? undefined}
        onSave={handleSave}
      />}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="حذف الصفحة"
        itemName={selectedPage?.title ?? ''}
        isLoading={saving}
        onConfirm={confirmDelete}
      />
    </DashboardShell>
  )
}
