import type { Customer, CustomerStatus } from '@/types'
import { seededValue, seededInt } from '@/lib/utils'

const names = [
  'سارة عبدالله الحربي', 'أحمد محمد الغامدي', 'نورة سعد القحطاني',
  'خالد فهد العتيبي', 'فاطمة حسن الزهراني', 'محمد علي الشمري',
  'هند خالد الدوسري', 'عبدالرحمن يوسف المطيري', 'لمى عبدالعزيز السبيعي',
  'يوسف إبراهيم الراشد', 'مريم سلطان العنزي', 'عمر حمد الجهني',
  'ريم ناصر الشهري', 'سلطان بدر المالكي', 'دانة عادل الفوزاني',
  'تركي مشعل الحارثي', 'جود صالح العمري', 'فيصل ماجد الرشيدي',
  'أسماء وليد الثبيتي', 'بندر عادل السلمي',
]

export const mockCustomers: Customer[] = Array.from({ length: 20 }, (_, i) => {
  const status: CustomerStatus = i % 6 === 0 ? 'blocked' : i % 4 === 0 ? 'inactive' : 'active'
  const ordersCount = seededInt(i + 1000, 1, 30)
  const totalSpent = seededValue(i + 1100, 500, 15500)

  return {
    id: `cust-${String(i + 1).padStart(3, '0')}`,
    name: names[i],
    email: `${names[i].split(' ')[0].toLowerCase()}@example.com`,
    phone: `+9665${String(seededInt(i + 1200, 10000000, 99999999))}`,
    addresses: [{
      id: `addr-${i}`,
      label: 'المنزل',
      street: `شارع ${i + 1}`,
      city: 'الرياض',
      state: 'منطقة الرياض',
      country: 'المملكة العربية السعودية',
      postalCode: `1${String(seededInt(i + 1300, 1000, 9999))}`,
      isDefault: true,
    }],
    ordersCount,
    totalSpent,
    averageOrderValue: Math.round(totalSpent / ordersCount * 100) / 100,
    lastOrderDate: new Date(2026, 4, i + 1),
    status,
    notes: i % 5 === 0 ? 'عميل مميز' : undefined,
    tags: ['VIP', 'عميل جديد', 'عميل متكرر'].slice(0, (i % 3) + 1),
    createdAt: new Date(2025, i % 12, i + 1),
    updatedAt: new Date(2026, 4, i + 1),
  }
})
