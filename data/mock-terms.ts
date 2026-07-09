import type { Term } from '@/types'

const terms = [
  { key: 'site_name', value: 'متجر goory', category: 'عام' },
  { key: 'site_description', value: 'متجر إلكتروني شامل لجميع احتياجاتك', category: 'عام' },
  { key: 'currency', value: 'ريال سعودي', category: 'عام' },
  { key: 'tax_rate', value: '15%', category: 'مالي' },
  { key: 'shipping_policy', value: 'الشحن مجاني للطلبات أكثر من 200 ر.س', category: 'شحن' },
  { key: 'return_policy', value: 'يمكن الإرجاع خلال 14 يوم من الاستلام', category: 'إرجاع' },
  { key: 'warranty_period', value: 'سنة واحدة على جميع الإلكترونيات', category: 'ضمان' },
  { key: 'contact_email', value: 'support@goory.com', category: 'اتصال' },
  { key: 'contact_phone', value: '+966 11 234 5678', category: 'اتصال' },
  { key: 'working_hours', value: 'السبت - الخميس: 9 ص - 11 م', category: 'عام' },
]

export const mockTerms: Term[] = terms.map((t, i) => ({
  id: `term-${String(i + 1).padStart(3, '0')}`,
  key: t.key,
  value: t.value,
  category: t.category,
  visible: true,
  createdAt: new Date(2025, 0, 1),
  updatedAt: new Date(2026, 4, i + 1),
}))
