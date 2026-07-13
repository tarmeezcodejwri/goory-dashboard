'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface DeleteConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName: string
  onConfirm: () => void
  isLoading?: boolean
}

export function DeleteConfirmModal({
  open,
  onOpenChange,
  title = 'تأكيد الإلغاء',
  itemName,
  onConfirm,
  isLoading = false,
}: DeleteConfirmModalProps) {
  const [reason, setReason] = useState('')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '480px',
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
          <div className="flex items-center gap-2">
            <span
              className="text-[16px] font-bold"
              style={{ color: '#EF4444', lineHeight: '24px' }}
            >
              {title}
            </span>
            <span className="text-[16px]">⊗</span>
          </div>
        </div>

        {/* Body */}
        <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
          <div className="space-y-1 text-right">
            <p className="text-[15px] font-semibold" style={{ color: '#111827' }}>
              هل أنت متأكد؟
            </p>
            <p className="text-[13px]" style={{ color: '#6A7282' }}>
              سيتم إلغاء الطلب #{itemName}. لا يمكن التراجع عن هذا الإجراء.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label
              className="text-[12px] font-normal text-right block"
              style={{ color: '#6A7282' }}
            >
              سبب الإلغاء
            </Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder=""
              className="h-10 text-[13px] text-right"
              style={{
                border: '1px solid #E2E4E9',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
          style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
        >
          <Button
            onClick={onConfirm}
            disabled={isLoading}
            className="h-[38px] px-5 text-[13px] font-medium"
            style={{
              backgroundColor: '#EF4444',
              borderRadius: '8px',
              color: '#FFFFFF',
              border: 'none',
            }}
          >
            {isLoading ? 'جارٍ الإلغاء...' : 'نعم، إلغاء الطلب'}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-[38px] px-5 text-[13px] font-medium"
            style={{
              borderColor: '#E2E4E9',
              color: '#374151',
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
            }}
          >
            لا، احتفظ بالطلب
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
