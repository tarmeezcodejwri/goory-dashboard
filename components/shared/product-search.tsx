'use client'

import { useCallback, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Thumbnail } from '@/components/shared/form-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePaginatedList } from '@/hooks/use-paginated-list'
import { ProductService } from '@/lib/api-services'
import type { Product } from '@/types'

/** Finds products by name or SKU; `action` renders the button of each result. */
export function ProductSearch({ action }: { action: (product: Product) => ReactNode }) {
  const request = useCallback((page: number, search: string, signal: AbortSignal) =>
    ProductService.getPage({ page, search }, signal), [])
  const { search, setSearch, setPage, reload, isLoading, data, meta, error } = usePaginatedList(request)

  return (
    <div className="space-y-3">
      <Input
        type="search"
        aria-label="بحث عن منتج"
        placeholder="ابحث بالاسم أو SKU..."
        className="h-11 border-goory-border bg-white"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        // Inside a form, Enter would submit it.
        onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault() }}
      />
      {isLoading ? (
        <div role="status" aria-label="جارٍ البحث" className="flex h-24 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-[#1B2A8C]" />
        </div>
      ) : error ? (
        <div role="alert" className="space-y-2 rounded-xl border bg-white p-3 text-sm">
          <p>تعذّر تحميل المنتجات. {error}</p>
          <Button type="button" variant="outline" onClick={reload}>إعادة المحاولة</Button>
        </div>
      ) : data.length === 0 ? (
        <p className="rounded-xl border bg-white p-3 text-sm">لا توجد منتجات مطابقة</p>
      ) : (
        <ul className="space-y-2">
          {data.map((product) => (
            <li key={product.id} className="flex items-center gap-3 rounded-xl border bg-white p-2">
              <ProductSummary product={product} />
              {action(product)}
            </li>
          ))}
        </ul>
      )}
      {meta && meta.lastPage > 1 && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <Button type="button" size="sm" variant="outline" disabled={meta.currentPage <= 1} onClick={() => setPage(meta.currentPage - 1)}>السابق</Button>
          <span>صفحة {meta.currentPage} من {meta.lastPage}</span>
          <Button type="button" size="sm" variant="outline" disabled={meta.currentPage >= meta.lastPage} onClick={() => setPage(meta.currentPage + 1)}>التالي</Button>
        </div>
      )}
    </div>
  )
}

export function ProductSummary({ product }: { product: Product }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Thumbnail src={product.image} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium" title={product.name}>{product.name}</p>
        <p className="truncate text-xs text-slate-500">
          <bdi>{product.sku || '—'}</bdi>{!product.appEnabled && ' · مخفي في التطبيق'}
        </p>
      </div>
    </div>
  )
}
