'use client'

import { useState, useRef, useCallback, useEffect, type DragEvent } from 'react'
import { type ColumnDef, type OnChangeFn, type SortingState } from '@tanstack/react-table'
import { Plus, Upload, Folder, Tag, GripVertical, Trash2, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { DataTable } from '@/components/tables/data-table'
import { DataTableRowActions } from '@/components/tables/data-table-row-actions'
import { FilterBar } from '@/components/shared/filter-bar'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ProductModal } from '@/components/modals/product-modal'
import { ProductDetailsModal } from '@/components/modals/product-details-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { CategoryModal } from '@/components/modals/category-modal'
import { BrandModal } from '@/components/modals/brand-modal'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import { ProductService, CategoryService, BrandService } from '@/lib/api-services'
import { ApiError } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import { useAuthStore } from '@/store/auth-store'
import type { Product, Brand } from '@/types'

import { categoryRows, productCategories, type CategoryRow } from '@/lib/category-tree'

export default function ProductsPage() {
  const { toast } = useToast()
  const canEditProducts = useAuthStore((state) => state.admin?.permissions.includes('catalog.write') ?? false)
  const [statusFilter, setStatusFilter] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [savingProductChannels, setSavingProductChannels] = useState<string[]>([])
  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [savingCategory, setSavingCategory] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryRow | null>(null)
  const dragItem = useRef<number | null>(null)
  const dragOverItem = useRef<number | null>(null)
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<React.ComponentProps<typeof CategoryModal>['initialData']>(undefined)
  const [brands, setBrands] = useState<Brand[]>([])
  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null)
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const importFileRef = useRef<HTMLInputElement>(null)

  const sort = sorting[0]
  const fetchPage = useCallback((page: number, search: string, signal: AbortSignal) =>
    ProductService.getPage({
      page, search, status: statusFilter, sort: sort?.id, direction: sort?.desc ? 'desc' : 'asc',
    }, signal), [sort, statusFilter])
  const { search, setSearch, setPage, reload: fetchProducts, isLoading, data: products, meta, error } = usePaginatedList(fetchPage)

  const changeSorting: OnChangeFn<SortingState> = (updater) => {
    setSorting((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater
      return next.slice(-1)
    })
    setPage(1)
  }

  const fetchCategories = useCallback(async () => {
    try {
      const res = await CategoryService.getAll()
      if (res.success && res.data) {
        setCategories(categoryRows(res.data))
      } else {
        setCategories([])
        toast.error('فشل في تحميل الفئات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err) {
      setCategories([])
      toast.error('خطأ أثناء تحميل الفئات', (err instanceof Error && err.message) || 'يرجى التحقق من اتصالك بالإنترنت')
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
    } catch (err) {
      toast.error('خطأ أثناء الاستيراد', (err instanceof Error && err.message) || 'يرجى التحقق من الملف وإعادة المحاولة')
    } finally {
      setIsImporting(false)
    }
  }, [toast, fetchProducts, fetchCategories, fetchBrands])

  useEffect(() => {
    // Skip the first mount if React immediately discards it.
    let active = true
    queueMicrotask(() => {
      if (!active) return
      void fetchCategories()
      void fetchBrands()
    })
    return () => { active = false }
  }, [fetchCategories, fetchBrands])

  const saveCategory = async (write: () => Promise<unknown>, message: string) => {
    if (!canEditProducts || savingCategory) return
    setSavingCategory(true)
    try {
      await write()
      toast.success(message)
    } catch (error) {
      toast.error(categoryToDelete ? 'تعذر حذف التصنيف' : 'تعذر حفظ الفئات', error instanceof ApiError ? error.message : 'حاول مرة أخرى')
    } finally {
      setCategoryToDelete(null)
      await fetchCategories()
      setSavingCategory(false)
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

  const handleDrop = () => {
    const from = dragItem.current
    const to = dragOverItem.current
    if (from === null || to === null || from === to) return
    const source = categories[from]
    const target = categories[to]
    if (source.parentId !== target.parentId) {
      toast.error('رتّب الفئات داخل الأب نفسه، أو غيّر التصنيف الأب من التعديل')
      return
    }
    const ids = categories.filter(row => row.parentId === source.parentId).map(row => row.id)
    const destination = ids.indexOf(target.id)
    ids.splice(ids.indexOf(source.id), 1)
    ids.splice(destination, 0, source.id)
    void saveCategory(() => CategoryService.reorder(ids), 'تم تحديث ترتيب الفئات')
  }

  const handleDragEnd = useCallback(() => {
    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    setDragOverIndex(null)
  }, [])

  async function saveProductChannel(product: Product, channel: 'siteEnabled' | 'appEnabled', checked: boolean) {
    if (savingProductChannels.includes(product.id)) return
    setSavingProductChannels((ids) => [...ids, product.id])
    try {
      const response = await ProductService.update(product.id, channel === 'siteEnabled'
        ? { activeOnWebsite: checked }
        : { activeOnApp: checked })
      if (!response.success || !response.data) throw new Error(response.message || 'تعذّر تأكيد حفظ حالة المنتج')
      fetchProducts()
      toast.success('تم تحديث ظهور المنتج')
    } catch (error) {
      toast.error('فشل تحديث ظهور المنتج', error instanceof Error ? error.message : undefined)
    } finally {
      setSavingProductChannels((ids) => ids.filter((id) => id !== product.id))
    }
  }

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
        <span className="block max-w-72 truncate font-medium text-goory-ink" title={row.original.name}>{row.original.name}</span>
      ),
    },
    {
      accessorKey: 'sku',
      header: 'SKU',
      cell: ({ row }) => <bdi className="font-mono text-goory-muted">{row.original.sku || '—'}</bdi>,
    },
    {
      accessorKey: 'categoryName',
      header: 'الفئة',
      cell: ({ row }) => row.original.categoryName
        ? <span className="rounded-full bg-goory-blue-soft px-2 py-0.5 text-[11px] text-goory-blue">{row.original.categoryName}</span>
        : '—',
    },
    {
      accessorKey: 'price',
      header: 'السعر',
      cell: ({ row }) => (
        <CurrencyAmount className="font-medium tabular-nums" value={row.getValue('price')} />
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
    ...([
      { key: 'siteEnabled', label: 'الموقع' },
      { key: 'appEnabled', label: 'التطبيق' },
    ] as const).map(({ key, label }): ColumnDef<Product> => ({
      accessorKey: key,
      header: label,
      enableSorting: false,
      cell: ({ row: { original } }) => (
        <Switch
          aria-label={`ظهور ${original.name} على ${label}`}
          checked={original[key] ?? false}
          disabled={!canEditProducts || savingProductChannels.includes(original.id)}
          onCheckedChange={(checked) => void saveProductChannel(original, key, checked)}
        />
      ),
    })),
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
                onChange: (value) => { setStatusFilter(value); setPage(1) },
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
          ) : error ? (
            <div role="alert" className="space-y-2 rounded-xl border bg-white p-4">
              <p>تعذّر تحميل المنتجات.</p>
              <Button variant="outline" onClick={fetchProducts}>إعادة المحاولة</Button>
            </div>
          ) : meta && (
            <DataTable
              columns={columns}
              data={products}
              enableSelection
              serverPagination={{ ...meta, onPageChange: setPage }}
              serverSorting={{ state: sorting, onChange: changeSorting }}
            />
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
                  (اسحب للترتيب داخل نفس المستوى)
                </span>}
              </div>
              {canEditProducts && <div className="flex items-center gap-2">
                <Button
                  onClick={() => {
                    setSelectedCategory(undefined)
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
                    draggable={canEditProducts && !savingCategory}
                    onDragStart={canEditProducts ? () => handleDragStart(index) : undefined}
                    onDragEnter={() => handleDragEnter(index)}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onDragEnd={handleDragEnd}
                    className={[
                      'flex items-center justify-between gap-2 rounded-xl border px-2 py-3 sm:px-4 transition-colors',
                      isDragging ? 'opacity-40 border-[#1B2A8C] shadow-lg scale-[0.98]' : '',
                      isDragOver ? 'border-[#1B2A8C] border-2 shadow-md bg-blue-50/30' : '',
                      !isDragging && !isDragOver ? 'border-[#E2E4E9]' : '',
                    ].join(' ')}
                    style={{ marginInlineStart: `calc(${category.ancestors.length} * clamp(10px, 3vw, 32px))` }}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {canEditProducts && <GripVertical className="hidden h-5 w-5 shrink-0 cursor-grab text-slate-400 sm:block" />}
                      {category.ancestors.length > 0
                        ? <span aria-hidden className="h-3 w-3 shrink-0 rounded-br-md border-b-2 border-r-2 border-[#aab5ec]" />
                        : <Folder className="hidden h-5 w-5 shrink-0 text-[#1B2A8C] sm:block" />}
                      <div className="min-w-0">
                        <span className="block break-words text-[13px] font-medium sm:text-sm">{category.name}</span>
                        {!category.visible && (
                          <span className="text-[11px] text-slate-500">{category.isActive ? 'الأب مخفي' : 'مخفي'}</span>
                        )}
                      </div>
                    </div>
                    {canEditProducts && <div className="flex shrink-0 items-center gap-1 sm:gap-3">
                      <button
                        disabled={savingCategory}
                        aria-label={`تعديل ${category.path}`}
                        onClick={() => {
                          setSelectedCategory(category)
                          setCategoryModalOpen(true)
                        }}
                        className="min-h-9 rounded-lg border border-[#1B2A8C] px-2 text-xs text-[#1B2A8C] hover:bg-indigo-50 sm:px-3"
                      >
                        تعديل
                      </button>
                      <button aria-label={`حذف ${category.path}`} disabled={savingCategory}
                        onClick={() => setCategoryToDelete(category)}
                        className="grid h-9 w-8 place-items-center rounded-lg text-red-600 hover:bg-red-50">
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Switch
                        aria-label={`تفعيل ${category.path}`}
                        checked={category.isActive}
                        disabled={savingCategory}
                        onCheckedChange={(isActive) => void saveCategory(
                          () => CategoryService.update(category.id, { isActive }), 'تم تحديث حالة الفئة'
                        )}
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
            externalCategories={productCategories(categories)}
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
                } catch {
                  toast.error('فشل حذف المنتج')
                }
              }
              setDeleteModalOpen(false)
              setSelectedProduct(null)
            }}
          />
          <DeleteConfirmModal
            open={!!categoryToDelete}
            onOpenChange={open => { if (!open) setCategoryToDelete(null) }}
            title="حذف التصنيف"
            itemName={categoryToDelete?.path ?? ''}
            isLoading={savingCategory}
            onConfirm={() => {
              if (categoryToDelete) void saveCategory(() => CategoryService.delete(categoryToDelete.id), 'تم حذف التصنيف')
            }}
          />
          <CategoryModal
            rows={categories}
            open={categoryModalOpen}
            onOpenChange={(open: boolean) => {
              setCategoryModalOpen(open)
              if (!open) setSelectedCategory(undefined)
            }}
            initialData={selectedCategory ?? undefined}
            onSave={async () => { await fetchCategories(); fetchProducts() }}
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
