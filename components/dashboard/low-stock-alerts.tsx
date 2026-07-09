import type { Product } from '@/types'
import { Badge } from '@/components/ui/badge'

interface LowStockAlertsProps {
  products: Product[]
}

export function LowStockAlerts({ products }: LowStockAlertsProps) {
  const lowStockProducts = products
    .filter((product) => product.stock <= product.lowStockThreshold)
    .slice(0, 5)

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">تنبيهات المخزون المنخفض</h3>
          <p className="text-sm text-slate-500">المنتجات التي تحتاج إعادة طلب قريباً</p>
        </div>
        <Badge variant="secondary" className="bg-slate-100 text-slate-700">
          {lowStockProducts.length} عنصر
        </Badge>
      </div>
      <div className="space-y-3">
        {lowStockProducts.length ? (
          lowStockProducts.map((product) => (
            <div
              key={product.id}
              className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <div className="space-y-1">
                <p className="font-medium text-slate-900">{product.name}</p>
                <p className="text-sm text-slate-500">{product.categoryName}</p>
              </div>
              <span className="rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-red-600">
                {product.stock} متبقي
              </span>
            </div>
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            لا توجد منتجات بمخزون منخفض حالياً.
          </div>
        )}
      </div>
    </div>
  )
}
