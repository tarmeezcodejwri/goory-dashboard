import type { ShippingZone } from '@/types'

export const mockShippingZones: ShippingZone[] = [
  { id: 'sz-001', name: 'الرياض', price: 25, estimatedDays: 2, status: 'active' },
  { id: 'sz-002', name: 'جدة', price: 30, estimatedDays: 3, status: 'active' },
  { id: 'sz-003', name: 'الدمام', price: 35, estimatedDays: 3, status: 'active' },
  { id: 'sz-004', name: 'مكة المكرمة', price: 30, estimatedDays: 3, status: 'active' },
  { id: 'sz-005', name: 'المدينة المنورة', price: 35, estimatedDays: 4, status: 'active' },
  { id: 'sz-006', name: 'باقي المدن', price: 45, estimatedDays: 5, status: 'active' },
  { id: 'sz-007', name: 'دول الخليج', price: 80, estimatedDays: 7, status: 'inactive' },
  { id: 'sz-008', name: 'دول عربية أخرى', price: 120, estimatedDays: 14, status: 'inactive' },
]
