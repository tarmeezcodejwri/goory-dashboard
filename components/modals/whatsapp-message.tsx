'use client'

import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

function saudiMobile(value: string) {
  const digits = value
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/[\s()-]/g, '')
  const match = /^(?:(?:\+|00)?966|0)?(5\d{8})$/.exec(digits)
  return match ? '966' + match[1] : null
}

type Props = { phone?: string; link?: string; orderNumber?: string }

export function WhatsAppMessage({ phone, link, orderNumber }: Props) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const mobile = saudiMobile(phone ?? '')
  const intro = orderNumber
    ? 'مرحبًا، بخصوص طلبك رقم #' + orderNumber.replace(/^#/, '') + ' لدى الجوري.'
    : 'مرحبًا بك في متجر الجوري للاتصالات.'
  const draft = link ? intro + '\n' + (orderNumber ? 'لمتابعة الطلب، سجّل الدخول إلى حسابك عبر الرابط التالي' : 'تصفّح المتجر من هنا') + '\n' + link : intro

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        className="h-10 gap-1.5 bg-emerald-700 px-3 text-xs text-white hover:bg-emerald-800"
        onClick={() => { setMessage(draft); setOpen(true) }}
      >
        <MessageCircle aria-hidden className="size-4" /> واتساب
      </Button>
      <DialogContent dir="rtl" className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="text-goory-blue">رسالة واتساب</DialogTitle>
          <DialogDescription>راجع الرقم وعدّل الرسالة. الإرسال يتم يدويًا من واتساب.</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {mobile ? <p>إلى <bdi dir="ltr" className="font-semibold">+{mobile}</bdi></p>
            : <p role="alert" className="text-destructive">رقم الجوال السعودي مفقود أو غير صحيح. راجع الرقم قبل التواصل.</p>}
          {!link && <p role="status" className="text-amber-800">رابط المتجر غير متاح. راجع إعداد عنوان المتجر قبل مشاركة الرابط.</p>}
          <label className="block space-y-2 font-medium">
            <span>نص الرسالة</span>
            <textarea rows={6} maxLength={1500} className="w-full resize-y rounded-xl border border-goory-border p-3 text-base leading-7 font-normal focus-visible:outline-goory-blue"
              value={message} onChange={event => setMessage(event.target.value)} />
          </label>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
          {mobile && message.trim() ? (
            <a className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-700 px-3 text-sm font-medium text-white hover:bg-emerald-800"
              target="_blank" rel="noopener noreferrer" href={'https://wa.me/' + mobile + '?text=' + encodeURIComponent(message.trim())}>
              فتح واتساب
            </a>
          ) : <Button disabled type="button">فتح واتساب</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
