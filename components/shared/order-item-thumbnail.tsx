'use client'

import Image from 'next/image'
import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import type { OrderItem } from '@/types'

export function OrderItemThumbnail({ item, decorative = false }: { item: OrderItem; decorative?: boolean }) {
  const [failedSources, setFailedSources] = useState<string[]>([])
  const src = [item.imageUrl, item.fallbackImageUrl].find((url) => url && !failedSources.includes(url))

  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      {src ? (
        <Image
          key={src}
          src={src}
          alt={decorative ? '' : item.productName}
          width={36}
          height={36}
          unoptimized
          className="size-full object-contain"
          onError={() => setFailedSources((failed) => [...failed, src])}
        />
      ) : (
        <span
          role={decorative ? undefined : 'img'}
          aria-hidden={decorative || undefined}
          aria-label={decorative ? undefined : `لا تتوفر صورة لـ ${item.productName}`}
        >
          <ImageOff className="size-4 text-slate-500" aria-hidden />
        </span>
      )}
    </span>
  )
}
