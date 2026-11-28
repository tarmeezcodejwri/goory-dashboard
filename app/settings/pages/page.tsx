'use client'

import { useState, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { PageContentModal } from '@/components/modals/page-content-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { FileText, Loader2 } from 'lucide-react'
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
      <div className="space-y-5">
        {/* Header Section */}
        <div className="flex flex-col items-start gap-0.5">
          <h1 className="text-[22px] sm:text-[28px] leading-[42px] font-bold text-[#000000]">
            التحكم بالصفحات الثابته
          </h1>
          <p className="text-[12px] leading-[18px] text-[#6A7282]">
            الرئيسية / التحكم بالصفحات الثابته
          </p>
        </div>

        {/* Section Header */}
        <div className="flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[#6A7282]"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
          <span className="text-[13px] text-[#6A7282] font-medium">
            عناصر الصفحات
          </span>
        </div>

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
          <div className="flex flex-col gap-5">
            {current.pages?.length === 0 && <p className="rounded-xl border bg-white p-4 text-sm">لا توجد صفحات ثابتة</p>}
            {current.pages?.map((page) => (
              <div
                key={page.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between w-full min-h-[55px] px-3 sm:px-[13px] py-3 sm:py-[11px] bg-white rounded-[10px] border border-[#E2E4E9] transition-all duration-200 gap-2"
              >
                {/* Right Side (Info Group) */}
                <div className="flex items-center gap-2.5">
                  {/* Page/Document Icon in gray container */}
                  <div className="flex items-center justify-center w-8 h-8 bg-[#F4F5F7] rounded-lg shrink-0">
                    <FileText className="w-[14px] h-[14px] text-black" />
                  </div>

                  {/* Text Content */}
                  <div className="flex flex-col gap-0">
                    <span className="text-[12px] leading-[18px] text-[#000000] font-medium">
                      {page.title}
                    </span>
                    <span className="text-[10px] leading-[15px] text-[#6A7282]">
                      <bdi>{page.slug}</bdi>
                    </span>
                  </div>
                </div>

                {/* Left Side (Actions Group) */}
                <div className="flex items-center gap-2.5">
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
        <button
          onClick={openAddModal}
          className="w-full h-[48px] bg-[#1B2A8C] text-white text-[13px] font-medium rounded-[10px] px-6 flex items-center justify-end gap-2 cursor-pointer hover:bg-[#1B2A8C]/90 transition-colors"
        >
          <span>+ إضافة صفحة جديده</span>
        </button>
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
