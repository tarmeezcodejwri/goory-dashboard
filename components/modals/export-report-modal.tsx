'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'

const exportSchema = z.object({
  fileFormat: z.string().min(1, 'صيغة التصدير مطلوبة'),
  dateFrom: z.string().min(1, 'تاريخ البداية مطلوب'),
  dateTo: z.string().min(1, 'تاريخ النهاية مطلوب'),
  salesChannel: z.string().optional(),
})

type ExportFormData = z.infer<typeof exportSchema>

interface ExportReportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type FileFormat = 'PDF' | 'CSV' | 'Excel (.xlsx)'

export function ExportReportModal({ open, onOpenChange }: ExportReportModalProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<ExportFormData>({
    resolver: zodResolver(exportSchema),
    defaultValues: {
      fileFormat: 'Excel (.xlsx)',
      dateFrom: '',
      dateTo: '',
      salesChannel: '',
    },
  })

  const formats: FileFormat[] = ['PDF', 'CSV', 'Excel (.xlsx)']

  const handleExport = async (data: ExportFormData) => {
    setIsLoading(true)
    await new Promise((r) => setTimeout(r, 1200))
    toast.success('تم تصدير التقرير بنجاح')
    onOpenChange(false)
    form.reset()
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden gap-0 flex flex-col"
        style={{
          maxWidth: '440px',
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
          <span
            className="text-[16px] font-bold"
            style={{ color: '#1B2A8C', lineHeight: '24px' }}
          >
            تصدير التقرير
          </span>
        </div>

        {/* Body */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleExport)} className="flex flex-col flex-1 overflow-hidden">
            <div className="px-4 sm:px-5 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {/* File Format */}
              <FormField
                control={form.control}
                name="fileFormat"
                render={({ field }) => (
                  <FormItem>
                    <Label
                      className="text-[12px] font-normal text-right block"
                      style={{ color: '#6A7282' }}
                    >
                      صيغة التصدير
                    </Label>
                    <FormControl>
                      <div className="flex gap-2">
                        {formats.map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => field.onChange(fmt)}
                            className="flex-1 h-[38px] text-[13px] font-medium transition-all rounded-lg"
                            style={{
                              border: field.value === fmt ? '2px solid #1B2A8C' : '1px solid #E2E4E9',
                              backgroundColor: field.value === fmt ? '#EEF0F8' : '#FFFFFF',
                              color: field.value === fmt ? '#1B2A8C' : '#374151',
                              borderRadius: '8px',
                            }}
                          >
                            {fmt}
                          </button>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date Range */}
              <div className="space-y-2">
                <Label
                  className="text-[12px] font-normal text-right block"
                  style={{ color: '#6A7282' }}
                >
                  نطاق التاريخ
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="dateFrom"
                    render={({ field }) => (
                      <FormItem>
                        <span className="text-[11px]" style={{ color: '#9CA3AF' }}>من</span>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            className="h-10 text-[13px]"
                            style={{
                              border: '1px solid #E2E4E9',
                              borderRadius: '8px',
                              backgroundColor: '#FFFFFF',
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="dateTo"
                    render={({ field }) => (
                      <FormItem>
                        <span className="text-[11px]" style={{ color: '#9CA3AF' }}>إلى</span>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            className="h-10 text-[13px]"
                            style={{
                              border: '1px solid #E2E4E9',
                              borderRadius: '8px',
                              backgroundColor: '#FFFFFF',
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Sales Channel */}
              <FormField
                control={form.control}
                name="salesChannel"
                render={({ field }) => (
                  <FormItem>
                    <Label
                      className="text-[12px] font-normal text-right block"
                      style={{ color: '#6A7282' }}
                    >
                      قناة البيع
                    </Label>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder=""
                        className="h-10 text-[13px] text-right"
                        style={{
                          border: '1px solid #E2E4E9',
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Footer */}
            <div
              className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-4 border-t flex-shrink-0"
              style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
            >
              <Button
                type="submit"
                disabled={isLoading}
                className="h-[38px] px-5 text-[13px] font-medium"
                style={{
                  backgroundColor: '#1B2A8C',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  border: 'none',
                }}
              >
                {isLoading ? 'جارٍ التصدير...' : 'تصدير'}
              </Button>
              <Button
                type="button"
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
                إلغاء
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
