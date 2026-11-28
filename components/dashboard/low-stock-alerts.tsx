import { TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import type { LowStockItem } from '@/lib/api-mappers'
import { formatNumber } from '@/lib/utils'

export function LowStockAlerts({ products }: { products?: LowStockItem[] }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-goory-border bg-white">
      <h2 className="flex min-h-11 items-center gap-2.5 border-b border-goory-border px-4 text-sm font-medium text-black">
        <TriangleAlert aria-hidden="true" className="size-4" />
        تنبيهات المخزون المنخفض
      </h2>
      {products?.length ? (
        <ul className="divide-y divide-goory-border px-4 py-1.5">
          {products.map((product) => (
            <li key={product.id} className="flex min-h-9 items-center justify-between gap-3 py-2 text-xs">
              <Link
                href={`/products/${product.id}/stock`}
                className="min-w-0 break-words text-goory-ink underline-offset-4 hover:underline focus-visible:underline"
                aria-label={`سجل مخزون ${product.name}`}
              >
                {product.name}
              </Link>
              <span className="shrink-0 text-red-600"><bdi>{formatNumber(product.remaining)}</bdi> متبقي</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-5 text-sm text-goory-muted">
          {products ? 'لا توجد منتجات بمخزون منخفض حاليًا.' : 'بيانات المخزون المنخفض غير متاحة حاليًا.'}
        </p>
      )}
    </section>
  )
}
