'use client'

import { useCallback, useRef } from 'react'
import { Upload, X, ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ImageUploadProps {
  value?: string
  onChange: (url: string) => void
  className?: string
}

export function ImageUpload({ value, onChange, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onloadend = () => {
        onChange(reader.result as string)
      }
      reader.readAsDataURL(file)
    },
    [onChange]
  )

  const handleRemove = useCallback(() => {
    onChange('')
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }, [onChange])

  return (
    <div className={cn('space-y-2', className)}>
      {value ? (
        <div className="relative group w-fit">
          <img
            src={value}
            alt="معاينة الصورة"
            className="h-32 w-32 rounded-xl object-cover border border-slate-200"
          />
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute -top-2 -left-2 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleRemove}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center justify-center w-full h-32 rounded-xl border-2 border-dashed border-slate-300 hover:border-primary-500 hover:bg-primary-50/50 transition-colors cursor-pointer"
        >
          <Upload className="h-6 w-6 text-slate-400 mb-2" />
          <p className="text-sm text-slate-500">اضغط لرفع صورة</p>
          <p className="text-xs text-slate-400 mt-1">PNG, JPG حتى 5MB</p>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  )
}
