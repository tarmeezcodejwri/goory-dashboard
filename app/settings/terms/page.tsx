'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { TermModal, type TermFormData } from '@/components/modals/term-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { GripVertical, Code2, Loader2 } from 'lucide-react'
import type { Term } from '@/types'
import { TermService } from '@/lib/api-services'

export default function TermsSettingsPage() {
  const { toast } = useToast()
  const [terms, setTerms] = useState<Term[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // ── Modal state ──────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selectedTerm, setSelectedTerm] = useState<Term | null>(null)

  const categories = [...new Set(terms.map((t) => t.category))]

  const fetchTerms = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await TermService.getAll()
      if (res.success && res.data) {
        setTerms(res.data)
      } else {
        setTerms([])
        toast.error('فشل تحميل المصطلحات الثابتة', res.message || 'حدث خطأ في الخادم')
      }
    } catch (err: any) {
      setTerms([])
      toast.error('خطأ أثناء تحميل المصطلحات الثابتة', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchTerms()
  }, [fetchTerms])

  const openAddModal = () => {
    setSelectedTerm(null)
    setModalOpen(true)
  }

  const openEditModal = (term: Term) => {
    setSelectedTerm(term)
    setModalOpen(true)
  }

  const handleDelete = (term: Term) => {
    setSelectedTerm(term)
    setDeleteOpen(true)
  }

  const confirmDelete = async () => {
    if (selectedTerm) {
      try {
        await TermService.delete(selectedTerm.id)
        toast.success('تم حذف المصطلح بنجاح')
        fetchTerms()
      } catch (err: any) {
        toast.error('فشل حذف المصطلح', err.message || 'يرجى المحاولة مرة أخرى')
      } finally {
        setDeleteOpen(false)
        setSelectedTerm(null)
      }
    }
  }

  const handleSave = async (data: TermFormData) => {
    try {
      if (selectedTerm) {
        await TermService.update(selectedTerm.id, data)
        toast.success('تم تحديث المصطلح بنجاح')
      } else {
        await TermService.create(data)
        toast.success('تم إضافة المصطلح بنجاح')
      }
      fetchTerms()
    } catch (err: any) {
      toast.error('فشل حفظ المصطلح', err.message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setModalOpen(false)
      setSelectedTerm(null)
    }
  }

  const toggleItem = async (id: string) => {
    const term = terms.find((t) => t.id === id)
    if (!term) return
    const nextVisible = !term.visible

    setTerms((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: nextVisible } : t))
    )

    try {
      await TermService.update(id, { visible: nextVisible })
      toast.success('تم تحديث حالة المصطلح')
    } catch (err: any) {
      setTerms((prev) =>
        prev.map((t) => (t.id === id ? { ...t, visible: term.visible } : t))
      )
      toast.error('فشل تحديث حالة المصطلح', err.message || 'يرجى المحاولة مرة أخرى')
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

    setTerms((prev) => {
      const updated = [...prev]
      const [draggedItem] = updated.splice(from, 1)
      updated.splice(to, 0, draggedItem)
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

  // Flatten terms for drag/drop indexing (preserving category grouping visually)
  const flatIndex = (catIndex: number, termIndex: number): number => {
    let offset = 0
    for (let c = 0; c < catIndex; c++) {
      offset += terms.filter((t) => t.category === categories[c]).length
    }
    return offset + termIndex
  }

  return (
    <DashboardShell>
      <div className="space-y-5">
        {/* Header Section */}
        <div className="flex flex-row flex-wrap justify-between items-center gap-3">
          <div className="flex flex-col items-start gap-0.5">
            <h1 className="text-[22px] sm:text-[28px] leading-[42px] font-normal text-[#000000]">
              المصطلحات الثابتة
            </h1>
            <p className="text-[12px] leading-[18px] text-[#6A7282]">
              إدارة المصطلحات والمتغيرات الثابتة في النظام
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center justify-center h-8 gap-1.5 px-2.5 rounded-lg bg-[#1B2A8C] text-white text-sm font-medium hover:bg-[#1B2A8C]/80 transition-colors cursor-pointer"
          >
            <span>إضافة مصطلح</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ms-1">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
          </button>
        </div>

        {/* Categories & Cards */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm bg-white rounded-lg border border-[#E2E4E9]">
            لا توجد مصطلحات حالياً
          </div>
        ) : (
          categories.map((cat, catIdx) => {
            const catTerms = terms.filter((t) => t.category === cat)
            if (catTerms.length === 0) return null
            return (
              <div key={cat} className="space-y-3">
              {/* Category Header */}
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
                  {cat}
                </span>
              </div>

              {/* Cards */}
              <div className="flex flex-col gap-5">
                {catTerms.map((term, termIdx) => {
                  const idx = flatIndex(catIdx, termIdx)
                  const isDragging = draggingIndex === idx
                  const isDragOver = dragOverIndex === idx && draggingIndex !== idx
                  return (
                    <div
                      key={term.id}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragEnter={() => handleDragEnter(idx)}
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

                        {/* Code Icon in gray container */}
                        <div className="flex items-center justify-center w-8 h-8 bg-[#F4F5F7] rounded-lg shrink-0">
                          <Code2 className="w-[14px] h-[14px] text-black" />
                        </div>

                        {/* Text Content */}
                        <div className="flex flex-col gap-0">
                          <span className="text-[12px] leading-[18px] text-[#000000] font-medium">
                            {term.value}
                          </span>
                          <span className="text-[10px] leading-[15px] text-[#6A7282] font-mono" dir="ltr">
                            {term.key}
                          </span>
                        </div>
                      </div>

                      {/* Left Side (Actions Group) */}
                      <div className="flex items-center gap-2.5">
                        {/* Toggle Switch */}
                        <Switch
                          checked={term.visible}
                          onCheckedChange={() => toggleItem(term.id)}
                          className="data-checked:bg-[#1B2A8C]"
                        />

                        {/* Edit Button */}
                        <button
                          onClick={() => openEditModal(term)}
                          className="flex items-center justify-center w-[39px] h-[31px] rounded-lg border border-[#1B2A8C] bg-white text-[10px] leading-[15px] text-[#1B2A8C] font-medium cursor-pointer hover:bg-[#1B2A8C] hover:text-white transition-colors"
                        >
                          تعديل
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDelete(term)}
                          className="flex items-center justify-center w-[37px] h-[31px] rounded-lg border border-[#962616] bg-white text-[10px] leading-[15px] text-[#962616] font-medium cursor-pointer hover:bg-[#962616] hover:text-white transition-colors"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        }))}
      </div>

      {/* Edit/Add Modal */}
      <TermModal
        open={modalOpen}
        onOpenChange={(o) => { setModalOpen(o); if (!o) setSelectedTerm(null) }}
        initialData={selectedTerm ?? undefined}
        onSave={handleSave}
      />

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="حذف المصطلح"
        itemName={selectedTerm?.value ?? ''}
        onConfirm={confirmDelete}
      />
    </DashboardShell>
  )
}
