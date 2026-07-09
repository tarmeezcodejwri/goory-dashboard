import type { PageContent } from '@/types'

const pages = [
  {
    title: 'السياسة والخصوصية',
    subtitle: 'تصنيف',
    slug: 'privacy-policy',
    content: 'هذه الصفحة تحتوي على سياسة الخصوصية والشروط المتعلقة باستخدام الموقع والخدمات...',
    visible: true,
    status: 'published' as const,
  },
  {
    title: 'سياسة التوصيل',
    subtitle: 'تصنيف',
    slug: 'delivery-policy',
    content: 'سياسة التوصيل الخاصة بالمتجر تشمل مناطق التوصيل والرسوم والأوقات المتوقعة...',
    visible: true,
    status: 'published' as const,
  },
]

export const mockPages: PageContent[] = pages.map((p, i) => ({
  id: `page-${String(i + 1).padStart(3, '0')}`,
  ...p,
  updatedAt: new Date(2026, 4, i + 1),
}))
