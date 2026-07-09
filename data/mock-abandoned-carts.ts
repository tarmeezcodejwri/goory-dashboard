import type { AbandonedCart } from '@/types'

export const mockAbandonedCarts: AbandonedCart[] = [
  {
    id: 'cart-001',
    customerId: 'cust-001',
    customerName: 'محمد سالم',
    customerPhone: '+966550000001',
    productName: 'ريدمي 15C',
    productPrice: 1350,
    abandonedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
  },
  {
    id: 'cart-002',
    customerId: 'cust-002',
    customerName: 'أحمد محمد',
    customerPhone: '+966550000002',
    productName: 'آيفون 15 برو',
    productPrice: 4999,
    abandonedAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
  },
  {
    id: 'cart-003',
    customerId: 'cust-003',
    customerName: 'سارة عبدالله',
    customerPhone: '+966550000003',
    productName: 'سامسونج جالكسي S24',
    productPrice: 3299,
    abandonedAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
    createdAt: new Date(Date.now() - 9 * 60 * 60 * 1000),
  },
]
