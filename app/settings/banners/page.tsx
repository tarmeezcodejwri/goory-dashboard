'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { Plus, Link, GripVertical, Smartphone, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { BannerModal } from '@/components/modals/banner-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { useToast } from '@/hooks/use-toast'
import { BannerService } from '@/lib/api-services'
import { BANNER_PLACEMENTS } from '@/lib/constants'
import type { Banner } from '@/types'

// ============ Banner Card Component ============

function BannerCard({
  banner,
  onToggle,
  onEdit,
  onDelete,
  isDragging,
  isDragOver,
  dragHandlers,
}: {
  banner: Banner
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  isDragging: boolean
  isDragOver: boolean
  dragHandlers: {
    onDragStart: () => void
    onDragEnter: () => void
    onDragOver: (e: React.DragEvent) => void
    onDrop: () => void
    onDragEnd: () => void
  }
}) {
  return (
    <div
      draggable
      {...dragHandlers}
      className={[
        'flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border px-3 sm:px-4 py-3 transition-all duration-200',
        isDragging ? 'opacity-40 border-[#1B2A8C] shadow-lg scale-[0.98]' : '',
        isDragOver ? 'border-[#1B2A8C] border-2 shadow-md bg-blue-50/30' : '',
        !isDragging && !isDragOver ? 'border-[#E2E4E9]' : '',
      ].join(' ')}
      style={{
        backgroundColor: '#FFFFFF',
        minHeight: '55px',
      }}
    >
      {/* Right: Banner Info */}
      <div className="flex items-center gap-2.5">
        {/* Drag Handle */}
        <GripVertical className="h-4 w-4 cursor-grab active:cursor-grabbing shrink-0" style={{ color: '#6A7282' }} />

        {/* Banner Icon */}
        <div
          className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
          style={{ backgroundColor: '#F4F5F7' }}
        >
          <Smartphone className="h-4 w-4" style={{ color: '#000000' }} />
        </div>

        {/* Banner Name & Type */}
        <div className="flex flex-col text-right">
          <span className="text-[12px] font-medium" style={{ color: '#000000' }}>
            {banner.title || 'بانر رقم ' + banner.id}
          </span>
          <span className="text-[10px]" style={{ color: '#6A7282' }}>
            {BANNER_PLACEMENTS[banner.placement] ?? banner.placement}
          </span>
        </div>
      </div>

      {/* Left: Actions */}
      <div className="flex items-center gap-2.5">
        {/* Toggle */}
        <Switch
          checked={banner.status === 'active'}
          onCheckedChange={onToggle}
          className="data-checked:bg-[#1B2A8C]"
        />

        {/* Edit Button */}
        <button
          className="rounded-lg border px-3 py-1.5 text-[10px] font-normal hover:bg-[#1B2A8C] hover:text-white transition-colors"
          style={{
            borderColor: '#1B2A8C',
            color: '#1B2A8C',
            backgroundColor: '#FFFFFF',
          }}
          onClick={onEdit}
        >
          تعديل
        </button>

        {/* Delete Button */}
        <button
          className="rounded-lg border px-3 py-1.5 text-[10px] font-normal hover:bg-[#962616] hover:text-white transition-colors"
          style={{
            borderColor: '#962616',
            color: '#962616',
            backgroundColor: '#FFFFFF',
          }}
          onClick={onDelete}
        >
          حذف
        </button>
      </div>
    </div>
  )
}

// ============ Main Page ============

export default function BannersPage() {
  const { toast } = useToast()
  const [banners, setBanners] = useState<Banner[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // ── Modal state ──────────────────────────────────────────
  const [bannerModalOpen, setBannerModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [selectedBanner, setSelectedBanner] = useState<Banner | null>(null)

  const fetchBanners = useCallback(async () => {
    try {
      const res = await BannerService.getAll()
      if (res.success && res.data) {
        setBanners(res.data)
      } else {
        setBanners([])
        toast.error('فشل تحميل البنرات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err) {
      setBanners([])
      toast.error('خطأ أثناء تحميل البنرات', (err instanceof Error && err.message) || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    // Skip the first mount if React immediately discards it.
    let active = true
    queueMicrotask(() => {
      if (!active) return
      void fetchBanners()
    })
    return () => { active = false }
  }, [fetchBanners])

  const openAddModal = () => {
    setSelectedBanner(null)
    setBannerModalOpen(true)
  }

  const openEditModal = (banner: Banner) => {
    setSelectedBanner(banner)
    setBannerModalOpen(true)
  }

  const openDeleteModal = (banner: Banner) => {
    setSelectedBanner(banner)
    setDeleteModalOpen(true)
  }

  const handleBannerSave = () => {
    setBannerModalOpen(false)
    setSelectedBanner(null)
    fetchBanners()
  }

  const handleDeleteConfirm = async () => {
    if (selectedBanner) {
      try {
        await BannerService.delete(selectedBanner.id)
        toast.success('تم حذف البانر بنجاح')
        fetchBanners()
      } catch {
        toast.error('فشل حذف البانر')
      }
    }
    setDeleteModalOpen(false)
    setSelectedBanner(null)
  }

  const toggleBanner = async (id: string) => {
    const banner = banners.find((b) => b.id === id)
    if (!banner) return
    const nextStatus = banner.status === 'active' ? 'inactive' : 'active'

    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: nextStatus } : b))
    )

    try {
      await BannerService.update(id, { isActive: nextStatus === 'active' })
      toast.success('تم تحديث حالة البانر بنجاح')
    } catch {
      setBanners((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: banner.status } : b))
      )
      toast.error('فشل تحديث حالة البانر')
    }
  }

  // ── Drag and drop ────────────────────────────────────────
  const dragItem = useRef<number | null>(null)
  const dragOverItem = useRef<number | null>(null)
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const handleDragStart = useCallback((index: number) => {
    dragItem.current = index
    setDraggingIndex(index)
  }, [])

  const handleDragEnter = useCallback((index: number) => {
    dragOverItem.current = index
    setDragOverIndex(index)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const handleDrop = useCallback(async () => {
    const from = dragItem.current
    const to = dragOverItem.current
    if (from === null || to === null || from === to) return

    const updated = [...banners]
    const [draggedItem] = updated.splice(from, 1)
    updated.splice(to, 0, draggedItem)
    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
    setIsLoading(true)
    try {
      const result = await BannerService.reorder(
        updated.map((banner) => Number(banner.id)),
        banners.map((banner) => Number(banner.id)),
      )
      if (!result.success || !result.data) throw new Error('لم يؤكد الخادم حفظ ترتيب البنرات')
      setBanners(result.data)
      toast.success('تم تحديث ترتيب البنرات')
    } catch {
      toast.error('تعذّر حفظ ترتيب البنرات. راجع الترتيب الحالي وأعد المحاولة.')
      await fetchBanners()
    } finally {
      setIsLoading(false)
    }
  }, [banners, fetchBanners, toast])

  const handleDragEnd = useCallback(() => {
    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
  }, [])

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* ===== HEADER ===== */}
        <PageHeader
          title="التحكم بالبنرات"
          breadcrumb="الرئيسية / التحكم بالبنرات"
        />

        {/* ===== ACTION LINK ===== */}
        <div className="flex items-center justify-start gap-2">
          <Link className="h-4 w-4" style={{ color: '#000000' }} />
          <span className="text-[13px]" style={{ color: '#000000' }}>
            التحكم بالبنرات
          </span>
        </div>

        {/* ===== BANNERS LIST ===== */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {banners.map((banner, index) => (
              <BannerCard
                key={banner.id}
                banner={banner}
                onToggle={() => toggleBanner(banner.id)}
                onEdit={() => openEditModal(banner)}
                onDelete={() => openDeleteModal(banner)}
                isDragging={draggingIndex === index}
                isDragOver={dragOverIndex === index && draggingIndex !== index}
                dragHandlers={{
                  onDragStart: () => handleDragStart(index),
                  onDragEnter: () => handleDragEnter(index),
                  onDragOver: handleDragOver,
                  onDrop: handleDrop,
                  onDragEnd: handleDragEnd,
                }}
              />
            ))}
          </div>
        )}

        {/* ===== ADD BANNER BUTTON ===== */}
        <Button
          className="w-full h-[38px] text-[11px] font-medium justify-end"
          style={{ backgroundColor: '#1B2A8C' }}
          onClick={openAddModal}
        >
          <Plus className="w-3 h-3 ms-2" />
          إضافة بانر
        </Button>
      </div>

      {/* ===== ADD/EDIT MODAL ===== */}
      <BannerModal
        open={bannerModalOpen}
        onOpenChange={(open: boolean) => {
          setBannerModalOpen(open)
          if (!open) setSelectedBanner(null)
        }}
        initialData={selectedBanner ?? undefined}
        onSave={handleBannerSave}
      />

      {/* ===== DELETE MODAL ===== */}
      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        title="تأكيد حذف البانر"
        itemName={selectedBanner?.title ?? ''}
        onConfirm={handleDeleteConfirm}
      />
    </DashboardShell>
  )
}
