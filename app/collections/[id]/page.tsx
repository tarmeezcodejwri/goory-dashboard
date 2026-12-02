'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { ProductSearch, ProductSummary } from '@/components/shared/product-search'
import { ResourceState } from '@/components/shared/resource-state'
import { SortableRow, moveItem } from '@/components/shared/sortable-row'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAdminResource } from '@/hooks/use-admin-resource'
import { useToast } from '@/hooks/use-toast'
import { CollectionService } from '@/lib/storefront-service'
import { useAuthStore } from '@/store/auth-store'
import type { Product } from '@/types'

const MAX_PRODUCTS = 1000

function CollectionProducts({ id }: { id: string }) {
  const { toast } = useToast()
  const canEdit = useAuthStore((state) => state.admin?.permissions.includes('catalog.write') ?? false)
  const collection = useAdminResource(useCallback((signal: AbortSignal) => CollectionService.get(id, signal), [id]))
  const [draft, setDraft] = useState<Product[]>()
  const [saving, setSaving] = useState(false)
  const saved = collection.data?.products ?? []
  const products = draft ?? saved
  const chosen = new Set(products.map((product) => product.id))

  function change(next: Product[]) {
    const same = next.length === saved.length && next.every((product, index) => product.id === saved[index].id)
    setDraft(same ? undefined : next)
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    try {
      const response = await CollectionService.setProducts(id, draft.map((product) => product.id))
      if (!response.success || !response.data) throw new Error(response.message)
      collection.setData(response.data)
      setDraft(undefined)
      toast.success('تم حفظ منتجات المجموعة')
    } catch (error) {
      toast.error('تعذّر حفظ منتجات المجموعة', error instanceof Error ? error.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={collection.data ? `منتجات ${collection.data.titleAr}` : 'منتجات المجموعة'}
        breadcrumb="الرئيسية / المجموعات / المنتجات"
        description="تظهر المنتجات في التطبيق بهذا الترتيب."
        action={<Link href="/collections" className={buttonVariants({ variant: 'outline' })}>كل المجموعات</Link>}
      />
      <ResourceState label="المجموعة" resource={collection}>
        {() => (
          <div className={canEdit ? 'grid items-start gap-5 lg:grid-cols-2' : undefined}>
            <section aria-labelledby="chosen-products" className="min-w-0 space-y-3">
              <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
                <h2 id="chosen-products" className="text-sm font-semibold">في المجموعة ({products.length})</h2>
                {draft && (
                  <div className="flex gap-2">
                    <Button size="sm" disabled={saving} onClick={save}>{saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</Button>
                    <Button size="sm" variant="outline" disabled={saving} onClick={() => setDraft(undefined)}>تراجع</Button>
                  </div>
                )}
              </div>
              {products.length === 0 ? (
                <p className="rounded-xl border border-dashed bg-white p-4 text-sm">لا توجد منتجات في المجموعة</p>
              ) : (
                <ol className="space-y-2">
                  {products.map((product, index) => canEdit ? (
                    <SortableRow
                      key={product.id}
                      index={index}
                      count={products.length}
                      label={product.name}
                      disabled={saving}
                      onMove={(from, to) => change(moveItem(products, from, to))}
                      actions={(
                        <Button size="icon-sm" variant="ghost" className="text-destructive" aria-label={`إزالة ${product.name}`} disabled={saving}
                          onClick={() => change(products.filter((entry) => entry.id !== product.id))}>
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    >
                      <ProductSummary product={product} />
                    </SortableRow>
                  ) : (
                    <li key={product.id} className="rounded-xl border bg-white p-3"><ProductSummary product={product} /></li>
                  ))}
                </ol>
              )}
            </section>
            {canEdit && (
              <section aria-labelledby="add-products" className="min-w-0 space-y-3">
                <h2 id="add-products" className="flex min-h-8 items-center text-sm font-semibold">إضافة منتجات</h2>
                <ProductSearch action={(product) => (
                  <Button size="sm" variant="outline" aria-label={`إضافة ${product.name}`}
                    disabled={saving || chosen.has(product.id) || products.length >= MAX_PRODUCTS}
                    onClick={() => change([...products, product])}>
                    {chosen.has(product.id) ? 'مضاف' : 'إضافة'}
                  </Button>
                )} />
              </section>
            )}
          </div>
        )}
      </ResourceState>
    </div>
  )
}

export default function CollectionProductsPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <DashboardShell>
      <CollectionProducts key={id} id={id} />
    </DashboardShell>
  )
}
