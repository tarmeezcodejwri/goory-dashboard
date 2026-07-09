'use client'

import { useState, useRef, useCallback } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import {
  Link2, GripVertical, Sparkles, Globe, Car, Trophy,
  Smartphone, Sticker, PlugZap, Headphones, Watch, Gamepad2,
} from 'lucide-react'
import {
  SidebarCategoryModal,
  ICON_REGISTRY,
  type SidebarCategoryFormData,
  type SidebarCategoryEditData,
} from '@/components/modals/sidebar-category-modal'



import { useEffect } from 'react'
import { SidebarService } from '@/lib/api-services'
import { Loader2 } from 'lucide-react'

interface StoreCategory {
  id: string
  label: string
  subtitle: string
  iconKey: string
  visible: boolean
}

export default function SidebarSettingsPage() {
  const { toast } = useToast()
  const [menuItems, setMenuItems] = useState<StoreCategory[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // ── Modal state ──────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<SidebarCategoryEditData | null>(null)

  const fetchMenuItems = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await SidebarService.getAll()
      if (res.success && res.data) {
        setMenuItems(res.data)
      } else {
        setMenuItems([])
        toast.error('فشل تحميل القائمة الجانبية', res.message || 'حدث خطأ في الخادم')
      }
    } catch (err: any) {
      setMenuItems([])
      toast.error('خطأ أثناء تحميل القائمة الجانبية', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchMenuItems()
  }, [fetchMenuItems])

  const openEditModal = (item: StoreCategory) => {
    setEditingItem({
      id: item.id,
      label: item.label,
      subtitle: item.subtitle,
      iconKey: item.iconKey,
      visible: item.visible,
    })
    setModalOpen(true)
  }

  const handleModalSave = async (data: SidebarCategoryFormData) => {
    if (!editingItem) return
    try {
      await SidebarService.update(editingItem.id, data)
      toast.success('تم تعديل العنصر بنجاح')
      fetchMenuItems()
    } catch (err: any) {
      toast.error('فشل تعديل العنصر', err.message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setModalOpen(false)
      setEditingItem(null)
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

  const handleDrop = useCallback(() => {
    const from = dragItem.current
    const to = dragOverItem.current
    if (from === null || to === null || from === to) return

    const fromIdx: number = from
    const toIdx: number = to

    setMenuItems((prev) => {
      const updated = [...prev]
      const [draggedItem] = updated.splice(fromIdx, 1)
      updated.splice(toIdx, 0, draggedItem)
      return updated
    })

    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
    toast.success('تم تحديث ترتيب العناصر')
  }, [toast])

  const handleDragEnd = useCallback(() => {
    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
  }, [])

  // ── Actions ──────────────────────────────────────────────
  const toggleItem = async (id: string) => {
    const item = menuItems.find((m) => m.id === id)
    if (!item) return
    const nextVisible = !item.visible

    setMenuItems((prev) =>
      prev.map((m) => (m.id === id ? { ...m, visible: nextVisible } : m))
    )

    try {
      await SidebarService.update(id, { visible: nextVisible })
      toast.success('تم تحديث الحالة بنجاح')
    } catch (err: any) {
      setMenuItems((prev) =>
        prev.map((m) => (m.id === id ? { ...m, visible: item.visible } : m))
      )
      toast.error('فشل تحديث الحالة', err.message || 'يرجى المحاولة مرة أخرى')
    }
  }

  const deleteItem = async (id: string) => {
    try {
      await SidebarService.delete(id)
      toast.success('تم حذف العنصر')
      fetchMenuItems()
    } catch (err: any) {
      toast.error('فشل حذف العنصر', err.message || 'يرجى المحاولة مرة أخرى')
    }
  }

  const handleSave = () => {
    toast.success('تم حفظ إعدادات القائمة الجانبية للمتجر')
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        {/* Header Section */}
        <div className="flex flex-col items-start gap-0.5">
          <h1 className="text-[22px] sm:text-[28px] leading-[42px] font-bold text-[#000000]">
            التحكم بالقائمة الجانبية
          </h1>
          <p className="text-[12px] leading-[18px] text-[#6A7282]">
            الرئيسية / التحكم بالقائمة الجانبية
          </p>
        </div>

        {/* Action Link */}
        <div className="flex items-center justify-start">
          <button
            onClick={handleSave}
            className="flex items-center gap-3 text-[13px] text-[#1B2A8C] hover:underline cursor-pointer"
          >
            <span>إدارة القائمة الجانبية</span>
            <Link2 className="w-[14px] h-[14px] text-[#1B2A8C]" />
          </button>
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
            عناصر القائمة
          </span>
        </div>

        {/* Menu Items List */}
        <div className="flex flex-col gap-5">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
            </div>
          ) : menuItems.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm bg-white rounded-lg border border-[#E2E4E9]">
              لا توجد عناصر في القائمة الجانبية حالياً
            </div>
          ) : (
            menuItems.map((item, index) => {
              const Icon = ICON_REGISTRY[item.iconKey]?.icon || Sparkles
              const isDragging = draggingIndex === index
              const isDragOver = dragOverIndex === index && draggingIndex !== index
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragEnter={() => handleDragEnter(index)}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  className={[
                    'flex flex-wrap sm:flex-nowrap items-center justify-between w-full min-h-[55px] px-3 sm:px-[13px] py-3 sm:py-[11px] bg-white rounded-lg border transition-all duration-200 gap-2',
                    isDragging ? 'opacity-40 border-[#1B2A8C] shadow-lg scale-[0.98]' : '',
                    isDragOver ? 'border-[#1B2A8C] border-2 shadow-md bg-blue-50/30' : '',
                    !isDragging && !isDragOver ? 'border-[#E2E4E9]' : '',
                  ].join(' ')}
                >
                  {/* Right Side (Info Group) */}
                  <div className="flex items-center gap-2.5">
                    {/* Drag Handle */}
                    <GripVertical className="w-[14px] h-[14px] text-[#6A7282] cursor-grab active:cursor-grabbing shrink-0" />

                    {/* Category Icon in gray container */}
                    <div className="flex items-center justify-center w-8 h-8 bg-[#F4F5F7] rounded-lg shrink-0">
                      <Icon className="w-[14px] h-[14px] text-black" />
                    </div>

                    {/* Text Content */}
                    <div className="flex flex-col gap-0">
                      <span className="text-[12px] leading-[18px] text-[#000000] font-medium">
                        {item.label}
                      </span>
                      <span className="text-[10px] leading-[15px] text-[#6A7282]">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>

                  {/* Left Side (Actions Group) */}
                  <div className="flex items-center gap-2.5">
                    {/* Toggle Switch */}
                    <Switch
                      checked={item.visible}
                      onCheckedChange={() => toggleItem(item.id)}
                      className="data-checked:bg-[#1B2A8C]"
                    />

                    {/* Edit Button */}
                    <button
                      onClick={() => openEditModal(item)}
                      className="flex items-center justify-center w-[39px] h-[31px] rounded-lg border border-[#1B2A8C] bg-white text-[10px] leading-[15px] text-[#1B2A8C] font-medium cursor-pointer hover:bg-[#1B2A8C] hover:text-white transition-colors"
                    >
                      تعديل
                    </button>

                    {/* Delete Button */}
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="flex items-center justify-center w-[37px] h-[31px] rounded-lg border border-[#962616] bg-white text-[10px] leading-[15px] text-[#962616] font-medium cursor-pointer hover:bg-[#962616] hover:text-white transition-colors"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <SidebarCategoryModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialData={editingItem}
        onSave={handleModalSave}
      />
    </DashboardShell>
  )
}
