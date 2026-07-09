import type { Order, OrderStatus, PaymentStatus } from '@/types'
import { seededValue } from '@/lib/utils'

const statuses: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
const paymentStatuses: PaymentStatus[] = ['pending', 'paid', 'failed', 'refunded']
const methods = ['مدي', 'فيزا', 'Apple Pay', 'تحويل بنكي']

const customers = [
  { id: 'cust-001', name: 'هيثم السيد' },
  { id: 'cust-002', name: 'ميبب قاسم' },
  { id: 'cust-003', name: 'عبدالعزيز اللحياني' },
  { id: 'cust-004', name: 'سارة الغامدي' },
  { id: 'cust-005', name: 'خالد العتيبي' },
  { id: 'cust-006', name: 'نورة القحطاني' },
  { id: 'cust-007', name: 'محمد الشمري' },
  { id: 'cust-008', name: 'هند الدوسري' },
]

const orderNumbers = [
  '#255061650', '#255052868', '#255036302', '#255028417',
  '#255019534', '#255007291', '#254998153', '#254985640',
  '#254972814', '#254963077', '#254951248', '#254938905',
  '#254927361', '#254914829', '#254902573', '#254889041',
  '#254876315', '#254863782', '#254851049', '#254839216',
]


export const mockOrders: Order[] = Array.from({ length: 20 }, (_, i) => {
  const idx = i + 1
  const customer = customers[i % customers.length]
  const itemsCount = (i % 4) + 1
  const subtotal = seededValue(i + 1, 100, 2100)
  const tax = Math.round(subtotal * 0.15 * 100) / 100
  const shipping = 25
  const total = Math.round((subtotal + tax + shipping) * 100) / 100

  return {
    id: `ord-${String(idx).padStart(3, '0')}`,
    orderNumber: orderNumbers[i],
    customerName: customer.name,
    customerId: customer.id,
    items: Array.from({ length: itemsCount }, (_, j) => ({
      id: `item-${idx}-${j}`,
      productId: `prod-${String((i + j) % 20 + 1).padStart(3, '0')}`,
      productName: `منتج ${j + 1}`,
      quantity: (j % 3) + 1,
      price: seededValue(i * 10 + j + 100, 50, 550),
      total: seededValue(i * 10 + j + 200, 50, 550) * ((j % 3) + 1),
    })),
    subtotal,
    tax,
    shippingCost: shipping,
    discount: 0,
    total,
    status: statuses[i % statuses.length],
    paymentStatus: paymentStatuses[i % paymentStatuses.length],
    paymentMethod: methods[i % methods.length],
    shippingAddress: `الرياض، حي ${['النرجس', 'الملقا', 'العليا', 'الياسمين'][i % 4]}، شارع ${idx}`,
    notes: i % 3 === 0 ? 'يرجى التوصيل مساءً' : undefined,
    trackingNumber: i % 2 === 0 ? `TRK${String(1000 + idx)}` : undefined,
    itemsCount,
    date: new Date(2026, 3, 20 - i),
    createdAt: new Date(2026, 3, 20 - i),
    updatedAt: new Date(2026, 3, 20 - i),
  }
})
