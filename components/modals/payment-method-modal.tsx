'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'

interface PaymentGateway {
  id: string
  name: string
  enabled: boolean
}

interface PaymentMethodModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData?: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSave: (data: any) => void
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function PaymentMethodModal({ open, onOpenChange, initialData, onSave }: PaymentMethodModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [gateways, setGateways] = useState<PaymentGateway[]>([
    { id: 'mada_visa', name: 'مدى / فيزا / ماستركارد', enabled: true },
    { id: 'apple_pay', name: 'Apple Pay', enabled: true },
    { id: 'cod', name: 'الدفع عند الاستلام (COD)', enabled: false },
    { id: 'bank_transfer', name: 'تحويل بنكي', enabled: false },
  ])

  const toggleGateway = (id: string) => {
    setGateways(gateways.map((g) => g.id === id ? { ...g, enabled: !g.enabled } : g))
  }

  const handleSave = async () => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    onSave(gateways)
    toast.success('تم حفظ بوابات الدفع')
    onOpenChange(false)
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '560px',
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
            بوابات الدفع
          </span>
        </div>

        {/* Body — list of payment gateways */}
        <div className="px-4 sm:px-5 py-2 overflow-y-auto flex-1">
          {gateways.map((gateway, index) => (
            <div
              key={gateway.id}
              className="flex items-center justify-between py-4"
              style={{
                borderBottom: index < gateways.length - 1 ? '1px solid #F3F4F6' : 'none',
              }}
            >
              <Switch
                checked={gateway.enabled}
                onCheckedChange={() => toggleGateway(gateway.id)}
                className="data-checked:bg-[#1B2A8C]"
              />
              <span
                className="text-[14px] font-medium text-right"
                style={{ color: '#111827' }}
              >
                {gateway.name}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
          style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
        >
          <Button
            onClick={handleSave}
            disabled={isLoading}
            className="flex-1 h-[38px] text-[13px] font-medium"
            style={{ backgroundColor: '#1B2A8C', borderRadius: '8px', color: '#FFFFFF', border: 'none' }}
          >
            {isLoading ? 'جارٍ الحفظ...' : 'حفظ'}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 h-[38px] text-[13px] font-medium"
            style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF', borderRadius: '8px' }}
          >
            إلغاء
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
