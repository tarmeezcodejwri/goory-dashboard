import type { Category } from '@/types'
import { seededInt } from '@/lib/utils'

const names = ['إلكترونيات', 'إكسسوارات', 'أجهزة منزلية', 'رياضة ولياقة', 'ملابس رجالية', 'ملابس نسائية', 'أطفال', 'كتب', 'عطور', 'أدوات مكتبية']

export const mockCategories: Category[] = Array.from({ length: 10 }, (_, i) => ({
  id: `cat-${String(i + 1).padStart(3, '0')}`,
  name: names[i],
  description: `قسم ${names[i]} - تشكيلة واسعة من المنتجات عالية الجودة`,
  image: `https://placehold.co/100x100/e2e8f0/94a3b8?text=${i + 1}`,
  order: i + 1,
  productsCount: seededInt(i + 600, 20, 220),
  createdAt: new Date(2025, i, 1),
}))
