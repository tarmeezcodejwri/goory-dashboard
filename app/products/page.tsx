'use client'

import { useState, useRef, useCallback, useEffect, type DragEvent } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Upload, Download, Folder, Tag, GripVertical, Smartphone, FileText, ChevronLeft, ChevronRight, MoreVertical, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { DataTableRowActions } from '@/components/tables/data-table-row-actions'
import { StatusBadge } from '@/components/shared/status-badge'
import { FilterBar } from '@/components/shared/filter-bar'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ProductModal } from '@/components/modals/product-modal'
import { ProductDetailsModal } from '@/components/modals/product-details-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { CategoryModal } from '@/components/modals/category-modal'
import { BrandModal } from '@/components/modals/brand-modal'
import { formatCurrency } from '@/lib/utils'
import { ProductService, CategoryService, BrandService } from '@/lib/api-services'
import { ApiError } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import type { Product, Brand } from '@/types'

// ============ Types ============
interface Category {
  id: string
  name: string
  iconType: 'phone' | 'file'
  enabled: boolean
}

// ============ Components ============

// Toggle Switch
function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
      style={{ backgroundColor: checked ? '#1B2A8C' : '#CBD5E1' }}
    >
      <span
        className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
        style={{ transform: checked ? 'translateX(-18px)' : 'translateX(2px)' }}
      />
    </button>
  )
}

// Category Badge
function CategoryBadge({ label }: { label: string }) {
  return (
    <span
      className="inline-flex items-center rounded-md px-3 py-1 text-xs font-medium"
      style={{ backgroundColor: '#EEF1FF', color: '#1B2A8C' }}
    >
      {label}
    </span>
  )
}

// Icon Box
function IconBox({ type }: { type: 'phone' | 'file' }) {
  return (
    <div
      className="flex h-10 w-10 items-center justify-center rounded-lg"
      style={{ backgroundColor: '#EEF1FF' }}
    >
      {type === 'phone' ? (
        <Smartphone className="h-5 w-5" style={{ color: '#1B2A8C' }} />
      ) : (
        <FileText className="h-5 w-5" style={{ color: '#1B2A8C' }} />
      )}
    </div>
  )
}

// Pagination
function Pagination({
  current,
  total,
  onChange,
}: {
  current: number
  total: number
  onChange: (p: number) => void
}) {
  return (
    <div className="flex items-center gap-1" dir="ltr">
      <button
        onClick={() => onChange(Math.max(1, current - 1))}
        className="flex h-7 w-7 items-center justify-center rounded-md border text-sm"
        style={{ borderColor: '#E2E4E9', color: '#000' }}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {Array.from({ length: total }, (_, i) => i + 1).map((page) => (
        <button
          key={page}
          onClick={() => onChange(page)}
          className="flex h-7 w-7 items-center justify-center rounded-md border text-sm font-medium"
          style={{
            backgroundColor: page === current ? '#1B2A8C' : '#FFFFFF',
            color: page === current ? '#FFFFFF' : '#000000',
            borderColor: page === current ? '#1B2A8C' : '#E2E4E9',
          }}
        >
          {page}
        </button>
      ))}
      <button
        onClick={() => onChange(Math.min(total, current + 1))}
        className="flex h-7 w-7 items-center justify-center rounded-md border text-sm"
        style={{ borderColor: '#E2E4E9', color: '#000' }}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

export default function ProductsPage() {
  const { toast } = useToast()
  const canEditProducts = useAuthStore((state) => state.admin?.permissions.includes('catalog.write') ?? false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const dragItem = useRef<number | null>(null)
  const dragOverItem = useRef<number | null>(null)
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<any>(null)
  const [brands, setBrands] = useState<Brand[]>([])
  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null)
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const importFileRef = useRef<HTMLInputElement>(null)

  const fetchProducts = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await ProductService.getAll()
      if (res.success && res.data) {
        setProducts(res.data)
      } else {
        setProducts([])
        toast.error('فشل في تحميل المنتجات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setProducts([])
      toast.error('خطأ أثناء تحميل المنتجات', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  const fetchCategories = useCallback(async () => {
    try {
      const res = await CategoryService.getAll()
      if (res.success && res.data) {
        const mapped = res.data.map((c: any) => ({
          id: c.id,
          name: c.name,                      // already mapped to nameAr by mapCategory
          iconType: c.iconType ?? 'file',    // set by mapCategory based on productType
          enabled: c.isActive !== false,     // mapCategory sets isActive from API's is_active
        }))
        setCategories(mapped)
      } else {
        setCategories([])
        toast.error('فشل في تحميل الفئات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setCategories([])
      toast.error('خطأ أثناء تحميل الفئات', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    }
  }, [toast])

  const fetchBrands = useCallback(async () => {
    try {
      const res = await BrandService.getAll()
      setBrands(res.success && res.data ? res.data : [])
    } catch (err) {
      setBrands([])
      toast.error('خطأ أثناء تحميل العلامات التجارية', (err instanceof Error && err.message) || 'يرجى التحقق من اتصالك بالإنترنت')
    }
  }, [toast])


  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!importFileRef.current) return
    importFileRef.current.value = '' // reset so same file can be re-selected
    if (!file) return

    setIsImporting(true)
    try {
      let res: Awaited<ReturnType<typeof ProductService.importProducts>>
      try {
        res = await ProductService.importProducts(file)
      } catch (err) {
        // The generic importer rejects Salla exports (422) and points to the old-store importer.
        if (!(err instanceof ApiError && err.status === 422 && err.message.includes('old-store'))) throw err
        const oldStore = await ProductService.importOldStore(file)
        if (!oldStore.success || !oldStore.data) {
          toast.error('فشل الاستيراد', oldStore.message || 'حدث خطأ أثناء معالجة ملف سلة')
          return
        }
        const { products: p, categories: c, brands: b, options: o } = oldStore.data
        toast.success(
          `تم استيراد ملف سلة: ${p.created} منتج جديد، ${p.skipped} متجاهل، ${p.errors} خطأ — ${c.created} فئة، ${b.created} علامة تجارية، ${o.created} خيار`
        )
        fetchProducts()
        fetchCategories()
        fetchBrands()
        return
      }
      if (res.success && res.data) {
        const { created, updated, errors, skipped_rows } = res.data
        toast.success(
          `تم الاستيراد: ${created} منتج جديد، ${updated} محدّث، ${errors} خطأ، ${skipped_rows} صف متجاهل`
        )
        fetchProducts()
      } else {
        toast.error('فشل الاستيراد', res.message || 'حدث خطأ أثناء معالجة الملف')
      }
    } catch (err: any) {
      toast.error('خطأ أثناء الاستيراد', err.message || 'يرجى التحقق من الملف وإعادة المحاولة')
    } finally {
      setIsImporting(false)
    }
  }, [toast, fetchProducts, fetchCategories, fetchBrands])

  useEffect(() => {
    fetchProducts()
    fetchCategories()
    fetchBrands()
  }, [fetchProducts, fetchCategories, fetchBrands])

  const filteredProducts = products.filter((product) => {
    const matchesSearch = !search || product.name.includes(search)
    const matchesStatus = !statusFilter || product.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const toggleCategory = async (id: string) => {
    const cat = categories.find((c) => c.id === id)
    if (!cat) return
    const nextState = !cat.enabled

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, enabled: nextState } : c))
    )

    try {
      await CategoryService.update(id, { isActive: nextState } as any)
      toast.success('تم تحديث حالة الفئة بنجاح')
    } catch (err) {
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, enabled: !nextState } : c))
      )
      toast.error('فشل تحديث حالة الفئة')
    }
  }

  const handleDragStart = useCallback((index: number) => {
    dragItem.current = index
    setDraggingIndex(index)
  }, [])

  const handleDragEnter = useCallback((index: number) => {
    dragOverItem.current = index
    setDragOverIndex(index)
  }, [])

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const handleDrop = useCallback(() => {
    const from = dragItem.current
    const to = dragOverItem.current
    if (from === null || to === null || from === to) return

    const fromIdx = from
    const toIdx = to

    setCategories((prev) => {
      const updated = [...prev]
      const [draggedCategory] = updated.splice(fromIdx, 1)
      updated.splice(toIdx, 0, draggedCategory)

      // تحديث ترتيب العرض في الخادم لكل الفئات المتأثرة
      Promise.all(
        updated.map((c, idx) => 
          CategoryService.update(c.id, { displayOrder: idx } as any)
        )
      ).then(() => {
        toast.success('تم تحديث ترتيب الفئات بنجاح')
      }).catch(() => {
        toast.error('حدث خطأ أثناء حفظ الترتيب الجديد')
      })

      return updated
    })

    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
  }, [toast])

  const handleDragEnd = useCallback(() => {
    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
  }, [])

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: 'image',
      header: 'صورة',
      cell: ({ row }) => (
        <img
          src={row.original.image}
          alt={row.original.name}
          className="h-10 w-10 rounded-lg object-cover border border-slate-200"
        />
      ),
      enableSorting: false,
    },
    {
      accessorKey: 'name',
      header: 'الاسم',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-800">{row.getValue('name')}</p>
          <p className="text-xs text-slate-400">{row.original.categoryName}</p>
        </div>
      ),
    },
    {
      accessorKey: 'price',
      header: 'السعر',
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">{formatCurrency(row.getValue('price'))}</span>
      ),
    },
    {
      accessorKey: 'stock',
      header: 'المخزون',
      cell: ({ row }) => {
        const stock = row.getValue('stock') as number
        return (
          <span className={`tabular-nums ${stock < 10 ? 'text-red-600 font-semibold' : 'text-slate-700'}`}>
            {stock}
          </span>
        )
      },
    },
    {
      accessorKey: 'status',
      header: 'الحالة',
      cell: ({ row }) => (
        <Switch
          checked={row.original.status === 'active'}
          disabled={!canEditProducts}
          onCheckedChange={async (checked) => {
            const nextStatus = checked ? 'active' : 'inactive'
            setProducts((prev) =>
              prev.map((p) =>
                p.id === row.original.id ? { ...p, status: nextStatus } : p
              )
            )
            try {
              await ProductService.update(row.original.id, {
                activeOnApp: checked,
                activeOnWebsite: checked,
              } as any)
              toast.success('تم تحديث حالة المنتج بنجاح')
            } catch (err) {
              setProducts((prev) =>
                prev.map((p) =>
                  p.id === row.original.id ? { ...p, status: checked ? 'inactive' : 'active' } : p
                )
              )
              toast.error('فشل تحديث حالة المنتج')
            }
          }}
        />
      ),
    },
    {
      id: 'actions',
      header: 'الإجراءات',
      cell: ({ row }) => (
        <DataTableRowActions
          onView={() => {
            setSelectedProduct(row.original)
            setDetailsModalOpen(true)
          }}
          onEdit={canEditProducts ? () => {
            setSelectedProduct(row.original)
            setProductModalOpen(true)
          } : undefined}
          onDelete={canEditProducts ? () => {
            setSelectedProduct(row.original)
            setDeleteModalOpen(true)
          } : undefined}
        />
      ),
    },
  ]

  return (
    <DashboardShell>
      <div className="space-y-6">
          <PageHeader
            title="المنتجات"
            breadcrumb="الرئيسية / المنتجات"
            description={canEditProducts ? 'إدارة منتجات المتجر' : 'عرض منتجات المتجر'}
            action={canEditProducts && (
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => setProductModalOpen(true)} className="bg-[#1B2A8C] hover:bg-[#16237a] text-white text-[13px]">
                  <Plus className="w-4 h-4 ms-2" />
                  إضافة منتج
                </Button>
                {/* تصدير — غير مستخدم حالياً */}
                {/* <Button variant="outline" className="border-[#E2E4E9] text-[13px]">
                  <Download className="w-4 h-4 ms-2" />
                  تصدير
                </Button> */}
                <input
                  ref={importFileRef}
                  type="file"
                  accept=".csv,.xlsx,.xls,.txt"
                  className="hidden"
                  onChange={handleImport}
                />
                <Button
                  variant="outline"
                  className="border-[#E2E4E9] text-[13px]"
                  disabled={isImporting}
                  onClick={() => importFileRef.current?.click()}
                >
                  {isImporting ? (
                    <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4 ms-2" />
                  )}
                  {isImporting ? 'جاري الاستيراد...' : 'استيراد جماعي'}
                </Button>
              </div>
            )}
          />

          <FilterBar
            searchPlaceholder="بحث عن منتج..."
            searchValue={search}
            onSearchChange={setSearch}
            filters={[
              {
                key: 'status',
                label: 'الحالة',
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { label: 'نشط', value: 'active' },
                  { label: 'غير نشط', value: 'inactive' },
                ],
              },
            ]}
            onReset={() => { setSearch(''); setStatusFilter('') }}
          />

          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
            </div>
          ) : (
            <DataTable columns={columns} data={filteredProducts} enableSelection />
          )}

          {/* ===== CATEGORY MANAGEMENT SECTION ===== */}
          <div className="mt-4 sm:mt-6 px-0">
            <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Folder className="h-5 w-5" style={{ color: '#1B2A8C' }} />
                <h2 className="text-[14px] sm:text-[16px] font-medium" style={{ color: '#000000' }}>
                  إدارة الفئات
                </h2>
                {canEditProducts && <span className="text-[12px]" style={{ color: '#6A7282' }}>
                  (قابلة للسحب)
                </span>}
              </div>
              {canEditProducts && <div className="flex items-center gap-2">
                <Button
                  onClick={() => {
                    setSelectedCategory(null)
                    setCategoryModalOpen(true)
                  }}
                  className="bg-[#1B2A8C] hover:bg-[#16237a] text-white text-[11px] h-7 px-3"
                >
                  <Plus className="w-3.5 h-3.5 ms-1" />
                  إضافة فئة
                </Button>
              </div>}
            </div>

            <div className="space-y-3">
              {categories.map((category, index) => {
                const isDragging = draggingIndex === index
                const isDragOver = dragOverIndex === index && draggingIndex !== index
                return (
                  <div
                    key={category.id}
                    draggable={canEditProducts}
                    onDragStart={canEditProducts ? () => handleDragStart(index) : undefined}
                    onDragEnter={() => handleDragEnter(index)}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onDragEnd={handleDragEnd}
                    className={[
                      'flex items-center justify-between rounded-xl border px-4 py-3 transition-all duration-200',
                      isDragging ? 'opacity-40 border-[#1B2A8C] shadow-lg scale-[0.98]' : '',
                      isDragOver ? 'border-[#1B2A8C] border-2 shadow-md bg-blue-50/30' : '',
                      !isDragging && !isDragOver ? 'border-[#E2E4E9]' : '',
                    ].join(' ')}
                    style={{ backgroundColor: '#FFFFFF' }}
                  >
                    <div className="flex items-center gap-3">
                      {canEditProducts && <GripVertical className="h-5 w-5 cursor-grab" style={{ color: '#CBD5E1' }} />}
                      <IconBox type={category.iconType} />
                      <span className="text-[14px] font-medium" style={{ color: '#000000' }}>
                        {category.name}
                      </span>
                    </div>
                    {canEditProducts && <div className="flex items-center gap-3">
                      <button
                        onClick={async () => {
                          try {
                            const res = await CategoryService.getAll()
                            const fullCat = res.data?.find((c: any) => c.id === category.id)
                            setSelectedCategory(fullCat || category)
                            setCategoryModalOpen(true)
                          } catch {
                            setSelectedCategory(category)
                            setCategoryModalOpen(true)
                          }
                        }}
                        className="rounded-lg border px-3 py-1.5 text-[11px] font-normal"
                        style={{
                          borderColor: '#1B2A8C',
                          color: '#1B2A8C',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        تعديل
                      </button>
                      <ToggleSwitch
                        checked={category.enabled}
                        onChange={() => toggleCategory(category.id)}
                      />
                    </div>}
                  </div>
                )
              })}
            </div>
          </div>

          {/* ===== BRAND MANAGEMENT SECTION ===== */}
          <div className="mt-4 sm:mt-6 px-0">
            <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5" style={{ color: '#1B2A8C' }} />
                <h2 className="text-[14px] sm:text-[16px] font-medium" style={{ color: '#000000' }}>
                  إدارة العلامات التجارية
                </h2>
                <span className="text-[12px]" style={{ color: '#6A7282' }}>
                  ({brands.length})
                </span>
              </div>
              {canEditProducts && <Button
                onClick={() => {
                  setSelectedBrand(null)
                  setBrandModalOpen(true)
                }}
                className="bg-[#1B2A8C] hover:bg-[#16237a] text-white text-[11px] h-7 px-3"
              >
                <Plus className="w-3.5 h-3.5 ms-1" />
                إضافة علامة تجارية
              </Button>}
            </div>

            {brands.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-6 text-center text-[13px]" style={{ borderColor: '#E2E4E9', color: '#6A7282' }}>
                لا توجد علامات تجارية بعد.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {brands.map((brand) => (
                  <div
                    key={brand.id}
                    className="flex items-center justify-between rounded-xl border px-4 py-3"
                    style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E4E9' }}
                  >
                    <span className="text-[14px] font-medium truncate" style={{ color: '#000000' }}>
                      {brand.name}
                    </span>
                    {canEditProducts && <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => {
                          setSelectedBrand(brand)
                          setBrandModalOpen(true)
                        }}
                        className="rounded-lg border px-3 py-1.5 text-[11px]"
                        style={{ borderColor: '#1B2A8C', color: '#1B2A8C', backgroundColor: '#FFFFFF' }}
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => setBrandToDelete(brand)}
                        className="rounded-lg border px-3 py-1.5 text-[11px]"
                        style={{ borderColor: '#EF4444', color: '#EF4444', backgroundColor: '#FFFFFF' }}
                      >
                        حذف
                      </button>
                    </div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {productModalOpen && <ProductModal
            key={selectedProduct?.id ?? 'new'}
            open={productModalOpen}
            onOpenChange={(open: boolean) => { setProductModalOpen(open); if (!open) setSelectedProduct(null) }}
            initialData={selectedProduct ?? undefined}
            onSave={fetchProducts}
            externalCategories={categories.map((c) => ({ id: c.id, name: c.name }))}
          />}
          <ProductDetailsModal
            open={detailsModalOpen}
            onOpenChange={(open: boolean) => { setDetailsModalOpen(open); if (!open) setSelectedProduct(null) }}
            product={selectedProduct}
          />
          <DeleteConfirmModal
            open={deleteModalOpen}
            onOpenChange={setDeleteModalOpen}
            title="تأكيد حذف المنتج"
            itemName={selectedProduct?.name ?? ''}
            onConfirm={async () => {
              if (selectedProduct) {
                try {
                  await ProductService.delete(selectedProduct.id)
                  toast.success('تم حذف المنتج بنجاح')
                  fetchProducts()
                } catch (err) {
                  toast.error('فشل حذف المنتج')
                }
              }
              setDeleteModalOpen(false)
              setSelectedProduct(null)
            }}
          />
          <CategoryModal
            open={categoryModalOpen}
            onOpenChange={(open: boolean) => {
              setCategoryModalOpen(open)
              if (!open) setSelectedCategory(null)
            }}
            initialData={selectedCategory ?? undefined}
            onSave={fetchCategories}
          />
          {brandModalOpen && <BrandModal
            key={selectedBrand?.id ?? 'new'}
            open={brandModalOpen}
            onOpenChange={(open: boolean) => {
              setBrandModalOpen(open)
              if (!open) setSelectedBrand(null)
            }}
            initialData={selectedBrand ?? undefined}
            onSave={fetchBrands}
          />}
          <DeleteConfirmModal
            open={brandToDelete !== null}
            onOpenChange={(open: boolean) => { if (!open) setBrandToDelete(null) }}
            title="تأكيد حذف العلامة التجارية"
            itemName={brandToDelete?.name ?? ''}
            onConfirm={async () => {
              if (brandToDelete) {
                try {
                  await BrandService.delete(brandToDelete.id)
                  toast.success('تم حذف العلامة التجارية بنجاح')
                  fetchBrands()
                } catch {
                  toast.error('تعذّر حذف العلامة التجارية', 'قد تكون مرتبطة بمنتجات. انقل المنتجات لعلامة أخرى أولاً.')
                }
              }
              setBrandToDelete(null)
            }}
          />
        </div>
    </DashboardShell>
  )
}
