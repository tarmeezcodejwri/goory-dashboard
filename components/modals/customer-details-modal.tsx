'use client'

import { X, Phone, Mail, MapPin, Loader2 } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { WhatsAppMessage } from '@/components/modals/whatsapp-message'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StatusBadge } from '@/components/shared/status-badge'
import { CurrencyAmount } from '@/components/shared/currency-amount'
import RyalIcon from '@/components/shared/RyalIcon'
import { formatDate, getInitials } from '@/lib/utils'
import type { Customer, Order } from '@/types'
import { useState, useEffect } from 'react'
import { ClientService } from '@/lib/api-services'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface CustomerDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: Customer | null
  onSave?: () => void
}

export function CustomerDetailsModal(props: CustomerDetailsModalProps) {
  if (!props.open) return null
  return <CustomerDetailsModalContent key={props.customer?.id ?? 'new'} {...props} />
}

function CustomerDetailsModalContent({ open, onOpenChange, customer, onSave }: CustomerDetailsModalProps) {
  const { toast } = useToast()
  const canEditWallet = useAuthStore((state) => state.admin?.permissions.includes('finance') ?? false)
  const [amount, setAmount] = useState('')
  const [type, setType] = useState<'credit' | 'debit'>('credit')
  const [description, setDescription] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isToggling, setIsToggling] = useState(false)
  const [clientOrders, setClientOrders] = useState<Order[]>([])
  const [isFetchingOrders, setIsFetchingOrders] = useState(true)

  const customerId = customer?.id
  // Fetch customer orders when modal opens
  useEffect(() => {
    if (!open || !customerId) return
    let cancelled = false
    ClientService.getClientOrders(customerId)
      .then((res) => {
        if (cancelled) return
        if (res.success && Array.isArray(res.data)) {
          setClientOrders(res.data)
        } else {
          setClientOrders([])
        }
      })
      .catch(() => { if (!cancelled) setClientOrders([]) })
      .finally(() => { if (!cancelled) setIsFetchingOrders(false) })
    return () => { cancelled = true }
  }, [open, customerId])

  if (!customer) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '860px',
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
          {/* Customer name + avatar */}
          <div className="flex items-center gap-3">
            <div>
              <p className="text-[14px] sm:text-[16px] font-bold text-right" style={{ color: '#111827' }}>
                {customer.name}
              </p>
              <p className="text-[11px] sm:text-[12px] text-right" style={{ color: '#10B981' }}>
                عميل منذ {formatDate(customer.createdAt)} •{' '}
                <span style={{ color: '#10B981' }}>نشط</span>
              </p>
            </div>
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white text-[13px] sm:text-[14px] font-bold"
              style={{ backgroundColor: '#1B2A8C' }}
            >
              {getInitials(customer.name)}
            </div>
          </div>
        </div>

        {/* Body — two columns on sm+, stacked on mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse overflow-y-auto flex-1" style={{ borderColor: '#E2E4E9' }}>
          {/* Left: Orders history */}
          <div className="px-5 py-5 border-l" style={{ borderColor: '#E2E4E9' }}>
            <h3 className="text-[14px] font-bold text-right mb-3" style={{ color: '#1B2A8C' }}>
              سجل الطلبات
            </h3>
            {isFetchingOrders ? (
              <div className="flex items-center justify-center h-24">
                <Loader2 className="h-5 w-5 animate-spin" style={{ color: '#1B2A8C' }} />
              </div>
            ) : (
            <div className="overflow-hidden rounded-lg" style={{ border: '1px solid #E2E4E9' }}>
              <table className="w-full">
                <thead style={{ backgroundColor: '#F9FAFB' }}>
                  <tr>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>الحالة</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>المبلغ</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>التاريخ</th>
                    <th className="py-2.5 px-3 text-right text-[11px] font-medium" style={{ color: '#6A7282' }}>رقم الطلب</th>
                  </tr>
                </thead>
                <tbody>
                  {clientOrders.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-[12px]" style={{ color: '#9CA3AF' }}>
                        لا توجد طلبات لهذا العميل
                      </td>
                    </tr>
                  ) : (
                    clientOrders.slice(0, 5).map((order) => (
                      <tr key={order.id} style={{ borderTop: '1px solid #F3F4F6' }}>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={order.status} type="order" />
                        </td>
                        <td className="py-2.5 px-3 text-[12px] text-right font-medium" style={{ color: '#111827' }}>
                          <span className="inline-flex items-center gap-1 whitespace-nowrap" dir="ltr">
                            {order.total.toFixed(2)}
                            <RyalIcon className="h-[11px] w-[9px] shrink-0" />
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[12px] text-right" style={{ color: '#6A7282' }}>
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="py-2.5 px-3 text-[13px] text-right font-bold" style={{ color: '#1B2A8C' }}>
                          {order.orderNumber}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            )}

            {/* Admin note */}
            <div
              className="mt-4 p-3 rounded-lg text-right text-[12px]"
              style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E' }}
            >
              ملاحظة المدير: عميل عالي القيمة. غالباً ما يطلب التوصيل السريع لطلبات الرياض.
            </div>
          </div>

          {/* Right: Contact info + Wallet */}
          <div className="px-5 py-5 space-y-4">
            {/* Contact info */}
            <div
              className="rounded-lg p-4 space-y-3"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <h3 className="text-[14px] font-bold text-right" style={{ color: '#111827' }}>
                معلومات التواصل
              </h3>
              <p className="text-xs text-goory-muted">طريقة التسجيل · {customer.registrationMethod
                ? { phone: 'الجوال', email: 'البريد الإلكتروني', google: 'Google' }[customer.registrationMethod]
                : 'غير مسجلة'}</p>
              {customer.possibleDuplicate && <p className="text-xs text-amber-800">هذا الجوال مرتبط بأكثر من حساب.</p>}
              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-[13px]" style={{ color: '#374151' }}>
                    <bdi dir="ltr" className="break-all">{customer.phone || 'لا يوجد جوال'}</bdi>
                    {customer.phone && <span className={customer.phoneVerified ? 'ms-2 text-xs text-emerald-800' : 'ms-2 text-xs text-amber-800'}>
                      {customer.phoneVerified ? 'تم التحقق' : 'غير مؤكد'}
                    </span>}
                  </span>
                  <Phone className="h-4 w-4" style={{ color: '#6A7282' }} />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <span className="text-[13px]" style={{ color: '#374151' }}>
                    <bdi dir="ltr" className="break-all">{customer.email || 'لا يوجد بريد'}</bdi>
                    {customer.email && <span className={customer.emailVerified ? 'ms-2 text-xs text-emerald-800' : 'ms-2 text-xs text-amber-800'}>
                      {customer.emailVerified ? 'تم التحقق' : 'غير مؤكد'}
                    </span>}
                  </span>
                  <Mail className="h-4 w-4" style={{ color: '#6A7282' }} />
                </div>
                {customer.addresses?.[0] && (
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-[13px]" style={{ color: '#374151' }}>
                      {customer.addresses[0].street}، {customer.addresses[0].city}
                    </span>
                    <MapPin className="h-4 w-4" style={{ color: '#6A7282' }} />
                  </div>
                )}
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  className="h-[34px] px-4 text-[12px]"
                  style={{
                    borderColor: '#E2E4E9',
                    color: '#374151',
                    borderRadius: '8px',
                  }}
                >
                  تعديل الملف
                </Button>
                <WhatsAppMessage phone={customer.phone} link={customer.storefrontUrl} />
              </div>
            </div>

            {/* Wallet balance */}
            <div
              className="rounded-lg p-4 space-y-3"
              style={{ border: '1px solid #E2E4E9', backgroundColor: '#FAFAFA' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[20px] font-bold" style={{ color: '#111827' }}>
                  {customer.walletBalance == null ? 'غير متاح' : <CurrencyAmount value={customer.walletBalance} />}
                </span>
                <h3 className="text-[14px] font-bold" style={{ color: '#111827' }}>
                  رصيد المحفظة
                </h3>
              </div>
              {canEditWallet && <div className="space-y-2">
                <p className="text-[13px] font-medium text-right" style={{ color: '#374151' }}>
                  تعديل الرصيد
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={type} onValueChange={(v) => { if (v === 'credit' || v === 'debit') setType(v) }}>
                    <SelectTrigger className="h-9 text-[13px] text-right" style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}>
                      <SelectValue placeholder="نوع المعاملة" />
                    </SelectTrigger>
                    <SelectContent dir="rtl">
                      <SelectItem value="credit">إيداع (+)</SelectItem>
                      <SelectItem value="debit">سحب (-)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="المبلغ"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="h-9 text-[13px] text-right"
                    style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                  />
                </div>
                <Input
                  placeholder="سبب التعديل..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-9 text-[13px] text-right"
                  style={{ border: '1px solid #E2E4E9', borderRadius: '8px' }}
                />
                <Button
                  onClick={async () => {
                    const val = parseFloat(amount)
                    if (isNaN(val) || val <= 0) {
                      toast.error('الرجاء إدخال مبلغ صحيح')
                      return
                    }
                    setIsSaving(true)
                    try {
                      await ClientService.manualWalletTransaction(customer.id, {
                        amount: val,
                        type,
                        reason: description || 'تعديل يدوي من الإدارة',
                      })
                      toast.success('تم تعديل رصيد المحفظة بنجاح')
                      setAmount('')
                      setDescription('')
                      onSave?.()
                    } catch (err) {
                      toast.error((err instanceof Error && err.message) || 'فشل تعديل رصيد المحفظة')
                    } finally {
                      setIsSaving(false)
                    }
                  }}
                  disabled={isSaving}
                  className="w-full h-[38px] text-[13px] font-medium"
                  style={{
                    backgroundColor: '#1B2A8C',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                    border: 'none',
                  }}
                >
                  {isSaving ? 'جاري الحفظ...' : 'تطبيق التعديل'}
                </Button>
              </div>}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-0 justify-between px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
          style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
        >
          <Button
            variant="outline"
            onClick={async () => {
              setIsToggling(true)
              try {
                await ClientService.toggleActive(customer.id)
                toast.success('تم تغيير حالة العميل بنجاح')
                onSave?.()
              } catch (err) {
                toast.error((err instanceof Error && err.message) || 'فشل تغيير حالة العميل')
              } finally {
                setIsToggling(false)
              }
            }}
            disabled={isToggling}
            className="h-[38px] px-4 sm:px-5 text-[13px] w-full sm:w-auto"
            style={{
              borderColor: '#EF4444',
              color: '#EF4444',
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
            }}
          >
            {isToggling ? 'جاري...' : customer.status === 'blocked' ? 'إلغاء حظر العميل' : 'حظر العميل'}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-[38px] px-4 sm:px-5 text-[13px] w-full sm:w-auto"
            style={{
              borderColor: '#E2E4E9',
              color: '#374151',
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
            }}
          >
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
