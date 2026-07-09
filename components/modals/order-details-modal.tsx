'use client'

import { X, Printer } from 'lucide-react'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDate } from '@/lib/utils'
import type { Order } from '@/types'
import { useState, useEffect } from 'react'
import { OrderService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'

interface OrderDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: Order | null
  onSave?: () => void
}

export function OrderDetailsModal({ open, onOpenChange, order, onSave }: OrderDetailsModalProps) {
  const { toast } = useToast()
  const [status, setStatus] = useState<string>('pending')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (order) {
      setStatus(order.status)
    }
  }, [order])

  if (!order) return null

  const timelineSteps = [
    { label: 'تم إنشاء الطلب', date: formatDate(order.createdAt), done: true },
    { label: 'تم تأكيد الدفع', date: order.paymentStatus === 'paid' ? formatDate(order.updatedAt) : 'معلق', done: order.paymentStatus === 'paid' },
    { label: 'خارج للتوصيل', date: order.status === 'delivered' ? formatDate(order.updatedAt) : 'خلال ٣-٥ أيام', done: order.status === 'delivered' || order.status === 'shipped' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0"
        style={{
          maxWidth: '800px',
          borderRadius: '16px',
          boxShadow: '0px 8px 40px rgba(0,0,0,0.12)',
        }}
        dir="rtl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: '#E2E4E9' }}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-slate-100 transition-colors"
            >
              <X className="h-4 w-4" style={{ color: '#9CA3AF' }} />
            </button>
            <Select value={status} onValueChange={(value) => setStatus(value ?? '')}>
              <SelectTrigger
                className="h-[32px] px-3 text-[12px] w-auto gap-1"
                style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
              >
                <SelectValue placeholder="اختر الحاله" />
              </SelectTrigger>
              <SelectContent dir="rtl">
                <SelectItem value="pending">معلق</SelectItem>
                <SelectItem value="processing">قيد المعالجة</SelectItem>
                <SelectItem value="shipped">مشحون</SelectItem>
                <SelectItem value="delivered">تم التوصيل</SelectItem>
                <SelectItem value="cancelled">ملغي</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-bold" style={{ color: '#1B2A8C' }}>
              طلب #{order.orderNumber.replace('#', '')}
            </span>
            <Printer className="h-4 w-4" style={{ color: '#1B2A8C' }} />
          </div>
        </div>

        {/* Two column body */}
        <div className="grid grid-cols-2 divide-x divide-x-reverse max-h-[70vh] overflow-y-auto" style={{ borderColor: '#E2E4E9' }}>
          {/* Left: order items + totals */}
          <div className="px-5 py-5 space-y-4">
            <h3 className="text-[14px] font-bold text-right" style={{ color: '#1B2A8C' }}>
              عناصر الطلب
            </h3>

            {/* Items table */}
            <div className="overflow-hidden rounded-lg" style={{ border: '1px solid #E2E4E9' }}>
              <table className="w-full">
                <thead style={{ backgroundColor: '#F9FAFB' }}>
                  <tr>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>الإجمالي</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>الكمية</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>المنتج</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} style={{ borderTop: '1px solid #F3F4F6' }}>
                      <td className="py-2.5 px-3 text-[12px] font-medium text-right" style={{ color: '#111827' }}>
                        {item.total.toFixed(0)} رس
                      </td>
                      <td className="py-2.5 px-3 text-[12px] text-right" style={{ color: '#374151' }}>
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 justify-end">
                          <div className="text-right">
                            <p className="text-[12px] font-medium" style={{ color: '#111827' }}>{item.productName}</p>
                            <p className="text-[11px]" style={{ color: '#6A7282' }}>أسود / 8-256</p>
                          </div>
                          <div
                            className="w-8 h-8 rounded-lg flex-shrink-0"
                            style={{ backgroundColor: '#F3F4F6', border: '1px solid #E2E4E9' }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              {[
                { label: 'المجموع الفرعي', value: `${order.subtotal.toFixed(2)} رس` },
                { label: 'الشحن', value: `${order.shippingCost.toFixed(2)} رس` },
                { label: 'الضريبة (%١٥)', value: `${order.tax.toFixed(2)} رس` },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-[12px]" style={{ color: '#374151' }}>{row.value}</span>
                  <span className="text-[12px]" style={{ color: '#6A7282' }}>{row.label}</span>
                </div>
              ))}
              <div
                className="flex items-center justify-between pt-2"
                style={{ borderTop: '1px solid #E2E4E9' }}
              >
                <span className="text-[14px] font-bold" style={{ color: '#1B2A8C' }}>
                  {order.total.toFixed(2)} رس
                </span>
                <span className="text-[13px] font-bold" style={{ color: '#111827' }}>
                  الإجمالي النهائي
                </span>
              </div>
            </div>

            {/* Actions row */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 h-[38px] text-[12px]"
                style={{ borderColor: '#EF4444', color: '#EF4444', borderRadius: '8px' }}
              >
                إلغاء الطلب
              </Button>
              <Button
                className="flex-1 h-[38px] text-[12px]"
                style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
                onClick={() => window.print()}
              >
                طباعة الفاتورة
              </Button>
            </div>
          </div>

          {/* Right: Customer + Shipping + Timeline */}
          <div className="px-5 py-5 space-y-4">
            {/* Customer info */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[14px] font-bold text-right" style={{ color: '#111827' }}>
                {order.customerName}
              </h3>
              <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                +966 55 000 0000📞
              </p>
              <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                haitham@email.com✉
              </p>
              <Button
                className="h-[32px] px-4 text-[12px] gap-1"
                style={{ backgroundColor: '#25D366', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
              >
                واتساب ✓
              </Button>
            </div>

            {/* Shipping & Tracking */}
            <div
              className="rounded-lg p-4 space-y-2"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[13px] font-bold text-right" style={{ color: '#111827' }}>
                الشحن والتتبع
              </h3>
              <p className="text-[12px] text-right" style={{ color: '#374151' }}>
                {order.shippingAddress}
              </p>
              <p className="text-[12px] text-right" style={{ color: '#6A7282' }}>
                الناقل: OTO Express
              </p>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="OTO-4456923"
                  className="h-8 text-[12px] flex-1"
                  style={{ border: '1px solid #E2E4E9', borderRadius: '6px' }}
                />
                <span className="text-[12px]" style={{ color: '#6A7282' }}>تتبع الشحنة</span>
              </div>
            </div>

            {/* Order timeline */}
            <div
              className="rounded-lg p-4 space-y-3"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[13px] font-bold text-right" style={{ color: '#111827' }}>
                مسار الطلب
              </h3>
              <div className="space-y-3">
                {timelineSteps.map((step, i) => (
                  <div key={i} className="flex items-start gap-3 justify-end">
                    <div className="text-right flex-1">
                      <p className="text-[12px] font-medium" style={{ color: '#111827' }}>{step.label}</p>
                      <p className="text-[11px]" style={{ color: '#9CA3AF' }}>{step.date}</p>
                    </div>
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0 mt-0.5"
                      style={{ backgroundColor: step.done ? '#10B981' : '#D1D5DB' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-2.5 px-5 py-4 border-t"
          style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
        >
          <Button
            onClick={async () => {
              setIsSaving(true)
              try {
                await OrderService.updateStatus(order.id, status)
                toast.success('تم تحديث حالة الطلب بنجاح')
                onSave?.()
                onOpenChange(false)
              } catch (err: any) {
                toast.error(err.message || 'فشل تحديث حالة الطلب')
              } finally {
                setIsSaving(false)
              }
            }}
            disabled={isSaving}
            className="h-[38px] px-5 text-[13px] font-medium"
            style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
          >
            {isSaving ? 'جاري الحفظ...' : 'حفظ'}
          </Button>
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
