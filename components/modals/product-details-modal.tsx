'use client'

import { X, Star } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/status-badge'
import { Separator } from '@/components/ui/separator'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Product } from '@/types'

interface ProductDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product | null
}

export function ProductDetailsModal({ open, onOpenChange, product }: ProductDetailsModalProps) {
  if (!product) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '760px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          <button
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            تفاصيل المنتج
          </span>
        </div>

        {/* Body */}
        <div className="flex flex-col md:flex-row overflow-y-auto flex-1">
          {/* Left: Image + basic info */}
          <div
            className="w-full md:w-64 px-5 py-5 border-b md:border-b-0 md:border-l flex-shrink-0"
            style={{ borderColor: '#E2E4E9' }}
          >
            <img
              src={product.image || 'https://placehold.co/300x300/EEF0F8/1B2A8C?text=P'}
              alt={product.name}
              className="w-full aspect-square rounded-xl object-cover"
              style={{ border: '1px solid #E2E4E9' }}
            />
            <div className="mt-4 space-y-3">
              <div className="text-right">
                <p className="text-[18px] font-bold" style={{ color: '#111827' }}>
                  {product.name}
                </p>
                <p className="text-[13px]" style={{ color: '#6A7282' }}>
                  {product.categoryName}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'السعر', value: formatCurrency(product.price), bold: true },
                  { label: 'المخزون', value: product.stock.toString(), bold: true },
                  { label: 'SKU', value: product.sku, mono: true },
                  { label: 'الحالة', isStatus: true },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg p-2.5"
                    style={{ backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6' }}
                  >
                    <p className="text-[10px] mb-0.5" style={{ color: '#9CA3AF' }}>{item.label}</p>
                    {item.isStatus ? (
                      <StatusBadge status={product.status} type="product" />
                    ) : (
                      <p
                        className={`text-[12px] font-medium ${item.mono ? 'font-mono' : ''}`}
                        style={{ color: '#111827' }}
                      >
                        {item.value}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: description, tags, dates */}
          <div className="flex-1 px-5 py-5 space-y-4">
            {/* Description */}
            <div>
              <h4 className="text-[13px] font-semibold text-right mb-2" style={{ color: '#374151' }}>
                وصف المنتج
              </h4>
              <p className="text-[13px] leading-relaxed text-right" style={{ color: '#6A7282' }}>
                {product.description || 'لا يوجد وصف للمنتج.'}
              </p>
            </div>

            <Separator style={{ borderColor: '#F3F4F6' }} />

            {/* Tags */}
            {product.tags?.length > 0 && (
              <div>
                <h4 className="text-[13px] font-semibold text-right mb-2" style={{ color: '#374151' }}>
                  الوسوم
                </h4>
                <div className="flex flex-wrap gap-1.5 justify-end">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 text-[11px] rounded-full"
                      style={{ backgroundColor: '#EEF0F8', color: '#1B2A8C' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Separator style={{ borderColor: '#F3F4F6' }} />

            {/* Dates */}
            <div className="flex justify-between text-[11px]" style={{ color: '#9CA3AF' }}>
              <span>آخر تحديث: {formatDate(product.updatedAt)}</span>
              <span>تاريخ الإضافة: {formatDate(product.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
          style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
        >
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-[38px] px-5 text-[13px] font-medium"
            style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '8px' }}
          >
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
