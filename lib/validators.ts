import { z } from 'zod'

// ─── Product Schema ──────────────────────────────────────────
export const productSchema = z.object({
  name: z.string().min(2, 'اسم المنتج مطلوب (2 أحرف على الأقل)'),
  description: z.string().optional(),
  price: z.number({ error: 'السعر يجب أن يكون رقماً' }).min(0, 'السعر يجب أن يكون أكبر من صفر'),
  compareAtPrice: z.number().min(0).optional(),
  cost: z.number().min(0).optional(),
  sku: z.string().min(1, 'رمز المنتج مطلوب'),
  stock: z.number().int('الكمية يجب أن تكون عدداً صحيحاً').min(0, 'الكمية يجب أن تكون أكبر من صفر'),
  categoryId: z.string().min(1, 'يرجى اختيار تصنيف'),
  status: z.enum(['active', 'inactive']),
  isFeatured: z.boolean().default(false),
})

// ─── Order Schema ────────────────────────────────────────────
export const orderSchema = z.object({
  customerName: z.string().min(2, 'اسم العميل مطلوب'),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']),
  paymentMethod: z.string().min(1, 'طريقة الدفع مطلوبة'),
  shippingAddress: z.string().min(5, 'عنوان الشحن مطلوب'),
  notes: z.string().optional(),
})

// ─── Customer Schema ─────────────────────────────────────────
export const customerSchema = z.object({
  name: z.string().min(2, 'الاسم مطلوب (حرفان على الأقل)'),
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  phone: z.string().min(10, 'رقم الهاتف يجب أن يكون 10 أرقام على الأقل'),
  status: z.enum(['active', 'inactive', 'blocked']),
  notes: z.string().optional(),
})

// ─── Coupon Schema ───────────────────────────────────────────
export const couponSchema = z.object({
  code: z.string().min(3, 'كود الكوبون مطلوب (3 أحرف على الأقل)'),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().min(0, 'القيمة يجب أن تكون أكبر من صفر'),
  minOrderValue: z.number().min(0),
  usageLimit: z.number().min(1).optional(),
  status: z.enum(['active', 'inactive', 'expired']),
})

// ─── Review Schema ───────────────────────────────────────────
export const reviewSchema = z.object({
  productName: z.string().min(2, 'اسم المنتج مطلوب'),
  customerName: z.string().min(2, 'اسم العميل مطلوب'),
  rating: z.number().min(1).max(5),
  title: z.string().min(2, 'العنوان مطلوب'),
  comment: z.string().min(10, 'التعليق يجب أن يكون 10 أحرف على الأقل'),
  status: z.enum(['pending', 'approved', 'rejected']),
})

// ─── Category Schema ─────────────────────────────────────────
export const categorySchema = z.object({
  name: z.string().min(2, 'اسم التصنيف مطلوب (حرفان على الأقل)'),
  description: z.string().min(5, 'الوصف يجب أن يكون 5 أحرف على الأقل'),
  image: z.string(),
  order: z.number().int().min(0),
})

// ─── Term Schema ─────────────────────────────────────────────
export const termSchema = z.object({
  key: z.string().min(2, 'المفتاح مطلوب (حرفان على الأقل)'),
  value: z.string().min(1, 'القيمة مطلوبة'),
  category: z.string().min(1, 'التصنيف مطلوب'),
})

// ─── Payment Method Schema ───────────────────────────────────
export const paymentMethodSchema = z.object({
  name: z.string().min(2, 'اسم طريقة الدفع مطلوب'),
  type: z.string().min(1, 'يرجى اختيار النوع'),
  details: z.string().min(1, 'التفاصيل مطلوبة'),
  status: z.enum(['active', 'inactive']),
})

// ─── Shipping Zone Schema ────────────────────────────────────
export const shippingZoneSchema = z.object({
  name: z.string().min(2, 'اسم المنطقة مطلوب'),
  price: z.number().min(0, 'السعر يجب أن يكون أكبر من صفر'),
  estimatedDays: z.number().int().min(1),
  status: z.enum(['active', 'inactive']),
})

// ─── Banner Schema ───────────────────────────────────────────
export const bannerSchema = z.object({
  title: z.string().min(3, 'العنوان مطلوب (3 أحرف على الأقل)'),
  image: z.string().min(1, 'رابط الصورة مطلوب'),
  link: z.string().min(1, 'الرابط مطلوب'),
  order: z.number().int().min(0),
  status: z.enum(['active', 'inactive']),
})

// ─── Page Content Schema ─────────────────────────────────────
export const pageContentSchema = z.object({
  title: z.string().min(2, 'العنوان مطلوب (حرفان على الأقل)'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'يجب أن يحتوي على أحرف صغيرة وشرطات فقط'),
  content: z.string().min(10, 'المحتوى يجب أن يكون 10 أحرف على الأقل'),
  status: z.enum(['published', 'draft']),
})

// ─── Reply Schema ────────────────────────────────────────────
export const replySchema = z.object({
  reply: z.string().min(5, 'الرد يجب أن يكون 5 أحرف على الأقل'),
})

// ─── Export Report Schema ────────────────────────────────────
export const exportReportSchema = z.object({
  fileType: z.enum(['pdf', 'excel']),
  dateFrom: z.string().min(1, 'تاريخ البداية مطلوب'),
  dateTo: z.string().min(1, 'تاريخ النهاية مطلوب'),
})
