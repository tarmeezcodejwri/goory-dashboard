import type { Review, ReviewStatus } from '@/types'
import { seededInt } from '@/lib/utils'

const comments = [
  'منتج ممتاز جداً، جودة عالية وتوصيل سريع',
  'جيد لكن التغليف كان ضعيفاً قليلاً',
  'أفضل منتج اشتريته هذا العام، أنصح به بشدة',
  'السعر مناسب مقارنة بالجودة، راضي عن الشراء',
  'لم يعجبني المنتج، الجودة أقل من المتوقع',
  'توصيل سريع جداً والمنتج مطابق للوصف تماماً',
  'منتج رائع وسأطلب مرة أخرى بالتأكيد',
  'اللون مختلف قليلاً عن الصورة لكن الجودة جيدة',
  'خدمة عملاء ممتازة ساعدوني في اختيار المقاس',
  'جودة التصنيع عالية جداً، يستحق كل ريال',
  'متوسط الجودة، توقعت أفضل من ذلك',
  'منتج ممتاز للأطفال، آمن وعملي',
  'شكراً للمتجر على الجودة العالية والسعر المناسب',
  'المنتج وصل بسرعة وبحالة ممتازة',
  'تجربة شراء رائعة من البداية للنهاية',
]

const productNames = ['سماعات لاسلكية', 'ساعة ذكية', 'حقيبة ظهر', 'كاميرا رقمية', 'لوحة مفاتيح']
const customerNames = ['أحمد الغامدي', 'سارة الحربي', 'خالد العتيبي', 'نورة القحطاني', 'محمد الشمري', 'فاطمة الزهراني', 'عبدالرحمن المطيري', 'هند الدوسري']

export const mockReviews: Review[] = Array.from({ length: 15 }, (_, i) => {
  const status: ReviewStatus = i % 5 === 0 ? 'pending' : i % 7 === 0 ? 'rejected' : 'approved'
  const rating = (i % 5) + 1

  return {
    id: `rev-${String(i + 1).padStart(3, '0')}`,
    productId: `prod-${String((i % 5) + 1).padStart(3, '0')}`,
    productName: productNames[i % productNames.length],
    productImage: `https://placehold.co/48x48/e2e8f0/94a3b8?text=${(i % 5) + 1}`,
    customerId: `cust-${String((i % 8) + 1).padStart(3, '0')}`,
    customerName: customerNames[i % customerNames.length],
    rating,
    title: ['ممتاز', 'جيد جداً', 'جيد', 'مقبول', 'ضعيف'][5 - rating] || 'ممتاز',
    comment: comments[i],
    isVerifiedPurchase: i % 3 !== 0,
    helpful: seededInt(i + 700, 0, 49),
    notHelpful: seededInt(i + 800, 0, 4),
    reply: i % 4 === 0 ? {
      id: `reply-${i}`,
      text: 'شكراً لتقييمك، نسعد دائماً بخدمتك',
      repliedBy: 'فريق الدعم',
      repliedAt: new Date(2026, 4, i + 5),
    } : undefined,
    status,
    createdAt: new Date(2026, 3, i + 1),
    updatedAt: new Date(2026, 4, i + 1),
  }
})
