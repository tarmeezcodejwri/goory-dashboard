'use client'

import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import RyalIcon from '@/components/shared/RyalIcon'
import { X } from 'lucide-react'
import type { Order } from '@/types'

function InvoiceAmount({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap" dir="ltr">
      {value.toFixed(2)}
      <RyalIcon className="h-[11px] w-[9px] shrink-0" />
    </span>
  )
}

interface InvoiceModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: Order | null
}

export function InvoiceModal({ open, onOpenChange, order }: InvoiceModalProps) {
  if (!order) return null

  const invoiceNumber = `INV-${order.orderNumber.replace('#', '')}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden flex flex-col"
        style={{
          maxWidth: '560px',
          width: '95vw',
          borderRadius: '16px',
          boxShadow: '0px 12px 48px rgba(0, 0, 0, 0.2)',
        }}
        dir="rtl"
      >
        {/* ===== MODAL HEADER ===== */}
        <div
          className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b flex-shrink-0"
          style={{ borderColor: '#E2E4E9' }}
        >
          {/* Title */}
          <span
            className="text-[16px] font-bold m-0"
            style={{ color: '#1B2A8C', lineHeight: '24px' }}
          >
            فاتورة ضريبية — #{order.orderNumber.replace('#', '')}
          </span>

          {/* Close Button */}
          <button
            onClick={() => onOpenChange(false)}
            className="flex items-center justify-center rounded-md hover:bg-slate-100"
            style={{ width: '18px', height: '18px' }}
          >
            <X className="h-3 w-3" style={{ color: '#9CA3AF' }} />
          </button>
        </div>

        {/* ===== INVOICE CONTENT ===== */}
        <div className="px-4 sm:px-5 py-4 sm:py-5 overflow-y-auto flex-1">
          {/* Invoice Border Container */}
          <div
            className="rounded-lg p-5"
            style={{ border: '2px solid #1B2A8C' }}
          >
            {/* Logo & Title Section */}
            <div className="flex items-start justify-between mb-5">
              {/* Right: Brand */}
              <div className="flex flex-col">
                <span
                  className="text-[20px] font-normal"
                  style={{ color: '#1B2A8C', lineHeight: '30px' }}
                >
                  الجوري
                </span>
                <span
                  className="text-[11px]"
                  style={{ color: '#6A7282', lineHeight: '13px' }}
                >
                  Al-Jouri E-Commerce
                </span>
              </div>

              {/* Left: Invoice Type */}
              <div className="flex flex-col items-end">
                <span
                  className="text-[16px] font-bold"
                  style={{ color: '#000000', lineHeight: '24px' }}
                >
                  فاتورة ضريبية
                </span>
                <span
                  className="text-[12px]"
                  style={{ color: '#6A7282', lineHeight: '18px' }}
                >
                  TAX INVOICE
                </span>
              </div>
            </div>

            {/* Info Section (Gray Background) */}
            <div
              className="rounded-lg p-3 mb-5 grid grid-cols-2 gap-y-4"
              style={{ backgroundColor: '#F9FAFB' }}
            >
              {/* Invoice Number */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px]" style={{ color: '#6A7282', lineHeight: '15px' }}>
                  رقم الفاتورة
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  #{invoiceNumber}
                </span>
              </div>

              {/* Date */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px]" style={{ color: '#6A7282', lineHeight: '15px' }}>
                  التاريخ
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  ٢٠ أبريل ٠٢٦
                </span>
              </div>

              {/* Bill To */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px]" style={{ color: '#6A7282', lineHeight: '15px' }}>
                  فاتورة إلى
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  {order.customerName}
                </span>
              </div>

              {/* Tax Number */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px]" style={{ color: '#6A7282', lineHeight: '15px' }}>
                  الرقم الضريبي
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  310123456789
                </span>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-5">
              <table className="w-full">
                <thead>
                  <tr>
                    <th
                      className="text-right text-[11px] font-normal py-2.5 px-3"
                      style={{ color: '#6A7282', borderBottom: '2px solid #E5E7EB' }}
                    >
                      المنتج
                    </th>
                    <th
                      className="text-right text-[11px] font-normal py-2.5 px-3"
                      style={{ color: '#6A7282', borderBottom: '2px solid #E5E7EB' }}
                    >
                      الكمية
                    </th>
                    <th
                      className="text-right text-[11px] font-normal py-2.5 px-3"
                      style={{ color: '#6A7282', borderBottom: '2px solid #E5E7EB' }}
                    >
                      سعر الوحدة
                    </th>
                    <th
                      className="text-right text-[11px] font-normal py-2.5 px-3"
                      style={{ color: '#6A7282', borderBottom: '2px solid #E5E7EB' }}
                    >
                      الإجمالي
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 text-[12px]" style={{ color: '#000000' }}>
                        {item.productName}
                      </td>
                      <td className="py-2.5 px-3 text-[12px]" style={{ color: '#000000' }}>
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-[12px]" style={{ color: '#000000' }}>
                        <InvoiceAmount value={item.price} />
                      </td>
                      <td className="py-2.5 px-3 text-[12px]" style={{ color: '#000000' }}>
                        <InvoiceAmount value={item.total} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Section (Gray Background) */}
            <div
              className="rounded-lg p-3"
              style={{ backgroundColor: '#F9FAFB' }}
            >
              {/* Subtotal */}
              <div className="flex items-center justify-between py-1">
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  <InvoiceAmount value={order.subtotal} />
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  المجموع الفرعي
                </span>
              </div>

              {/* Shipping */}
              <div className="flex items-center justify-between py-1">
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  <InvoiceAmount value={order.shippingCost} />
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  الشحن
                </span>
              </div>

              {/* Tax */}
              <div className="flex items-center justify-between py-1">
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  <InvoiceAmount value={order.tax} />
                </span>
                <span className="text-[12px]" style={{ color: '#000000', lineHeight: '18px' }}>
                  ضريبة 15%
                </span>
              </div>

              {/* Total (with border-top) */}
              <div
                className="flex items-center justify-between pt-2 pb-1"
                style={{ borderTop: '1px solid #E2E4E9' }}
              >
                <span
                  className="text-[13px]"
                  style={{ color: '#1B2A8C', lineHeight: '20px' }}
                >
                  <InvoiceAmount value={order.total} />
                </span>
                <span
                  className="text-[13px]"
                  style={{ color: '#000000', lineHeight: '20px' }}
                >
                  الإجمالي
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ===== FOOTER ACTIONS ===== */}
        <div
          className="flex items-center justify-end gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
          style={{ backgroundColor: '#F9FAFB', borderColor: '#E2E4E9' }}
        >
          {/* Print Button */}
          <Button
            className="h-[34px] px-4 text-[13px] font-normal"
            style={{ backgroundColor: '#1B2A8C', borderRadius: '8px' }}
            onClick={() => window.print()}
          >
            طباعة
          </Button>

          {/* Close Button */}
          <Button
            variant="outline"
            className="h-[34px] px-3 text-[12px] font-normal"
            style={{
              borderColor: '#1B2A8C',
              color: '#1B2A8C',
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
            }}
            onClick={() => onOpenChange(false)}
          >
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
