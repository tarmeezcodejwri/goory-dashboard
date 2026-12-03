'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import type { Brand } from '@/types'
import { BrandService } from '@/lib/api-services'
import { withoutFallback } from '@/lib/storefront-service'

interface BrandModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Pick<Brand, 'id' | 'name' | 'nameAr' | 'nameEn' | 'displayOrder'>
  onSave?: () => void | Promise<void>
}

export function BrandModal({ open, onOpenChange, initialData, onSave }: BrandModalProps) {
  const { toast } = useToast()
  // Mounted fresh per open (parent renders it conditionally with a key), so props seed the state.
  const [name, setName] = useState(initialData?.name ?? '')
  const [nameAr, setNameAr] = useState(withoutFallback(initialData?.nameAr, initialData?.name))
  const [nameEn, setNameEn] = useState(withoutFallback(initialData?.nameEn, initialData?.name))
  const [displayOrder, setDisplayOrder] = useState(String(initialData?.displayOrder ?? 0))
  const [error, setError] = useState('')
  const [orderError, setOrderError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      setError('اسم العلامة التجارية مطلوب')
      return
    }
    if (!/^\d+$/.test(displayOrder)) {
      setOrderError('أدخل رقماً صحيحاً، 0 أو أكثر')
      return
    }
    const payload = {
      name: trimmed,
      nameAr: nameAr.trim() || null,
      nameEn: nameEn.trim() || null,
      displayOrder: Number(displayOrder),
    }

    setIsLoading(true)
    try {
      if (initialData?.id) {
        await BrandService.update(initialData.id, payload)
        toast.success('تم تحديث العلامة التجارية بنجاح')
      } else {
        await BrandService.create(payload)
        toast.success('تمت إضافة العلامة التجارية بنجاح')
      }
      await onSave?.()
      onOpenChange(false)
    } catch (err) {
      toast.error('فشل حفظ العلامة التجارية', err instanceof Error ? err.message : undefined)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '420px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        <div
          className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
          </button>
          <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
            {initialData?.id ? 'تعديل العلامة التجارية' : 'إضافة علامة تجارية'}
          </span>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col">
          <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-2">
            <label
              htmlFor="brand-name"
              className="block text-right"
              style={{ color: '#6A7282', fontSize: '12px' }}
            >
              اسم العلامة التجارية
            </label>
            <Input
              id="brand-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError('')
              }}
              placeholder="مثال: سامسونج"
              className="h-[38px] text-[13px]"
              style={{ borderColor: '#E2E4E9', borderRadius: '8px' }}
            />
            {error && <p className="text-[12px] text-red-500 text-right">{error}</p>}
            {([
              { id: 'brand-name-ar', label: 'الاسم بالعربي', value: nameAr, set: setNameAr, dir: 'rtl' },
              { id: 'brand-name-en', label: 'الاسم بالإنجليزي', value: nameEn, set: setNameEn, dir: 'ltr' },
            ]).map(({ id, label, value, set, dir }) => (
              <div key={id} className="space-y-2 pt-2">
                <label htmlFor={id} className="block text-right" style={{ color: '#6A7282', fontSize: '12px' }}>
                  {label} <span style={{ color: '#9CA3AF' }}>(اختياري)</span>
                </label>
                <Input
                  id={id}
                  dir={dir}
                  maxLength={255}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  placeholder={name}
                  className="h-[38px] text-[13px]"
                  style={{ borderColor: '#E2E4E9', borderRadius: '8px' }}
                />
              </div>
            ))}
            <p className="text-[11px] text-right" style={{ color: '#6A7282' }}>
              إذا تُرك أحد الاسمين فارغاً يظهر اسم العلامة التجارية.
            </p>
            <div className="space-y-2 pt-2">
              <label htmlFor="brand-order" className="block text-right" style={{ color: '#6A7282', fontSize: '12px' }}>
                ترتيب العرض (الأصغر يظهر أولاً)
              </label>
              <Input
                id="brand-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => {
                  setDisplayOrder(e.target.value)
                  setOrderError('')
                }}
                className="h-[38px] text-[13px]"
                style={{ borderColor: '#E2E4E9', borderRadius: '8px' }}
              />
              {orderError && <p className="text-[12px] text-red-500 text-right">{orderError}</p>}
            </div>
          </div>

          <div
            className="flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t"
            style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
          >
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1 h-[38px] text-[13px] font-medium"
              style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
            >
              {isLoading ? 'جارٍ الحفظ...' : 'حفظ'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 h-[38px] text-[13px] font-medium"
              style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '8px' }}
            >
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
