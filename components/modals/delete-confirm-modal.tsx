'use client'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface DeleteConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName: string
  onConfirm: () => void
  isLoading?: boolean
}

export function DeleteConfirmModal({
  open, onOpenChange, title = 'تأكيد الحذف', itemName, onConfirm, isLoading = false,
}: DeleteConfirmModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!isLoading) onOpenChange(next) }}>
      <DialogContent showCloseButton={false} className="max-w-[480px]" dir="rtl">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          هل تريد حذف <bdi className="font-medium">{itemName}</bdi>؟ لا يمكن التراجع عن الحذف.
        </DialogDescription>
        <div className="flex flex-wrap gap-2">
          <Button variant="destructive" onClick={onConfirm} disabled={isLoading}>
            {isLoading ? 'جارٍ الحذف...' : 'تأكيد الحذف'}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>إلغاء</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
