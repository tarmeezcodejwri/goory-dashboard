'use client'

import { useCallback, useState } from 'react'
import { ProductSearch, ProductSummary } from '@/components/shared/product-search'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAdminResource } from '@/hooks/use-admin-resource'
import type { ApiResponseEnvelope } from '@/lib/api-client'
import { CategoryService, ProductService } from '@/lib/api-services'
import { CollectionService } from '@/lib/storefront-service'
import type { Product } from '@/types'

interface TargetProps {
  value: string
  onChange: (id: string) => void
}

/** The product, category or collection a banner opens. */
export function BannerTargetField({ type, ...target }: TargetProps & { type: 'product' | 'category' | 'collection' }) {
  return type === 'product' ? <ProductTarget {...target} /> : <ListTarget type={type} {...target} />
}

type Options = Record<string, string>

async function loadCategories(): Promise<ApiResponseEnvelope<Options>> {
  const response = await CategoryService.getAll()
  return { ...response, data: response.data && Object.fromEntries(response.data.map(({ id, name }) => [id, name])) }
}

async function loadCollections(signal: AbortSignal): Promise<ApiResponseEnvelope<Options>> {
  const response = await CollectionService.list(signal)
  return { ...response, data: response.data && Object.fromEntries(response.data.map(({ id, titleAr }) => [id, titleAr])) }
}

function ListTarget({ type, value, onChange }: TargetProps & { type: 'category' | 'collection' }) {
  const options = useAdminResource(type === 'category' ? loadCategories : loadCollections)
  const label = type === 'category' ? 'الفئة' : 'المجموعة'

  return (
    <div>
      <div id="banner-target-label" className="mb-1.5 text-right text-[12px] font-medium" style={{ color: '#6A7282' }}>{label}</div>
      {options.error ? (
        <p role="alert" className="text-xs text-destructive">
          تعذّر تحميل القائمة. <button type="button" className="underline" onClick={options.reload}>إعادة المحاولة</button>
        </p>
      ) : (
        <Select items={options.data ?? {}} value={options.data && value ? value : null} disabled={!options.data} onValueChange={(id) => { if (id) onChange(id) }}>
          <SelectTrigger aria-labelledby="banner-target-label" className="w-full min-w-0 border-[#E2E4E9] text-[13px] data-[size=default]:h-10">
            <SelectValue placeholder={options.data ? `اختر ${label}` : 'جارٍ التحميل...'} />
          </SelectTrigger>
          <SelectContent dir="rtl">
            {Object.entries(options.data ?? {}).map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

function ProductTarget({ value, onChange }: TargetProps) {
  const [picked, setPicked] = useState<Product>()

  if (!value) {
    return <ProductSearch action={(product) => (
      <Button type="button" size="sm" variant="outline" aria-label={`اختيار ${product.name}`} onClick={() => { setPicked(product); onChange(product.id) }}>اختيار</Button>
    )} />
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-white p-2">
      {picked?.id === value ? <ProductSummary product={picked} /> : <SavedProduct id={value} />}
      <Button type="button" size="sm" variant="outline" onClick={() => onChange('')}>تغيير</Button>
    </div>
  )
}

function SavedProduct({ id }: { id: string }) {
  const product = useAdminResource(useCallback((signal: AbortSignal) => ProductService.getById(id, signal), [id]))
  if (product.data) return <ProductSummary product={product.data} />
  return <p className="flex-1 text-xs text-slate-500">{product.error ? `تعذّر تحميل المنتج رقم ${id}، وقد يكون محذوفاً` : 'جارٍ تحميل المنتج...'}</p>
}
