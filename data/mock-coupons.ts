import type { Coupon, CouponDiscountType, CouponStatus } from '@/types'
import { seededInt } from '@/lib/utils'

const codes = ['SUMMER25', 'WELCOME10', 'FLASH50', 'VIP30', 'SAVE15', 'DEAL20', 'LUCKY5', 'MEGA40', 'FIRST10', 'EXTRA25', 'PROMO30', 'HALF50', 'SPRING20', 'WINTER15', 'HOLIDAY35']

export const mockCoupons: Coupon[] = Array.from({ length: 15 }, (_, i) => {
  const discountType: CouponDiscountType = i % 2 === 0 ? 'percentage' : 'fixed'
  const status: CouponStatus = i % 4 === 0 ? 'expired' : i % 3 === 0 ? 'inactive' : 'active'

  return {
    id: `coup-${String(i + 1).padStart(3, '0')}`,
    code: codes[i],
    description: `خصم ${discountType === 'percentage' ? `${(i + 1) * 5}%` : `${(i + 1) * 10} ر.س`} على جميع المنتجات`,
    discountType,
    discountValue: discountType === 'percentage' ? (i + 1) * 5 : (i + 1) * 10,
    minOrderValue: (i + 1) * 50,
    maxDiscountValue: discountType === 'percentage' ? 500 : undefined,
    usageLimit: (i + 1) * 100,
    usageCount: seededInt(i + 900, 0, (i + 1) * 80),
    validFrom: new Date(2026, 0, 1),
    validUntil: new Date(2026, 11, i + 15),
    status,
    createdAt: new Date(2025, 11, 1),
    updatedAt: new Date(2026, 4, i + 1),
  }
})
