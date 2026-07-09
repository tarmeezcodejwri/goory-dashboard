import type { PaymentMethod } from '@/types'

export const mockPaymentMethods: PaymentMethod[] = [
  { id: 'pm-001', name: 'بطاقة ائتمان', type: 'credit_card', details: 'Visa, Mastercard, Mada', status: 'active' },
  { id: 'pm-002', name: 'Apple Pay', type: 'wallet', details: 'الدفع عبر Apple Pay', status: 'active' },
  { id: 'pm-003', name: 'تحويل بنكي', type: 'bank_transfer', details: 'IBAN: SA00 0000 0000 0000', status: 'active' },
  { id: 'pm-004', name: 'الدفع عند الاستلام', type: 'cod', details: 'الدفع نقداً عند التوصيل', status: 'inactive' },
  { id: 'pm-005', name: 'STC Pay', type: 'wallet', details: 'محفظة STC Pay', status: 'active' },
  { id: 'pm-006', name: 'مدى', type: 'credit_card', details: 'بطاقات مدى المحلية', status: 'active' },
]
