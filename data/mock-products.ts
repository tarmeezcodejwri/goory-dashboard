import type { Product, ProductStatus } from '@/types'
import { seededValue, seededInt } from '@/lib/utils'

const names = [
  'سماعات لاسلكية احترافية', 'ساعة ذكية رياضية', 'حقيبة ظهر للسفر',
  'كاميرا رقمية عالية الدقة', 'لوحة مفاتيح ميكانيكية', 'شاشة عرض منحنية',
  'هاتف ذكي متطور', 'جهاز لوحي للرسم', 'سماعة رأس للألعاب', 'ماوس لاسلكي',
  'قارئ كتب إلكترونية', 'مكبر صوت بلوتوث', 'شاحن سريع متعدد المنافذ',
  'كابل شحن مضفر', 'حامل هاتف للسيارة', 'غطاء واقي للجهاز',
  'فلاش تخزين خارجي', 'طابعة لاسلكية', 'راوتر واي فاي', 'كاميرا مراقبة منزلية',
]

const categories = ['إلكترونيات', 'إكسسوارات', 'أجهزة منزلية', 'رياضة', 'ملابس']

export const mockProducts: Product[] = Array.from({ length: 20 }, (_, i) => {
  const price = seededValue(i + 1400, 50, 1550)
  const status: ProductStatus = i % 5 === 0 ? 'inactive' : 'active'

  return {
    id: `prod-${String(i + 1).padStart(3, '0')}`,
    name: names[i],
    description: `وصف تفصيلي للمنتج: ${names[i]} مع ميزات متعددة وجودة عالية`,
    price,
    compareAtPrice: i % 3 === 0 ? Math.round(price * 1.3 * 100) / 100 : undefined,
    cost: Math.round(price * 0.6 * 100) / 100,
    sku: `SKU-${String(1000 + i)}`,
    stock: seededInt(i + 1500, 5, 104),
    lowStockThreshold: 10,
    categoryId: `cat-${String((i % 5) + 1).padStart(3, '0')}`,
    categoryName: categories[i % categories.length],
    image: `https://placehold.co/48x48/e2e8f0/94a3b8?text=${i + 1}`,
    images: [`https://placehold.co/400x400/e2e8f0/94a3b8?text=${names[i]}`],
    status,
    isFeatured: i < 4,
    tags: ['جديد', 'مميز', 'عرض خاص'].slice(0, (i % 3) + 1),
    weight: seededValue(i + 1600, 0.1, 5.1),
    createdAt: new Date(2026, 0, i + 1),
    updatedAt: new Date(2026, 4, i + 1),
  }
})
