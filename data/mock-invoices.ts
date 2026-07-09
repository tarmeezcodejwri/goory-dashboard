import type { Invoice, InvoiceStatus } from '@/types'
import { seededValue } from '@/lib/utils'

const statuses: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue', 'cancelled']

export const mockInvoices: Invoice[] = Array.from({ length: 15 }, (_, i) => {
  const idx = i + 1
  const subtotal = seededValue(i + 300, 200, 3200)
  const taxRate = 15
  const taxAmount = Math.round(subtotal * 0.15 * 100) / 100
  const total = Math.round((subtotal + taxAmount) * 100) / 100

  return {
    id: `inv-${String(idx).padStart(3, '0')}`,
    invoiceNumber: `INV-${String(2000 + idx)}`,
    orderId: `ord-${String(idx).padStart(3, '0')}`,
    orderNumber: `#ORD-${String(40 + idx).padStart(4, '0')}`,
    customerName: ['أحمد الغامدي', 'سارة الحربي', 'خالد العتيبي', 'نورة القحطاني', 'محمد الشمري'][i % 5],
    customerId: `cust-${String((i % 5) + 1).padStart(3, '0')}`,
    items: Array.from({ length: (i % 3) + 1 }, (_, j) => ({
      id: `inv-item-${idx}-${j}`,
      description: `منتج ${j + 1} - طلب #${40 + idx}`,
      quantity: (j % 3) + 1,
      unitPrice: seededValue(i * 10 + j + 400, 50, 550),
      total: seededValue(i * 10 + j + 500, 50, 550) * ((j % 3) + 1),
    })),
    subtotal,
    taxRate,
    taxAmount,
    discount: 0,
    total,
    status: statuses[i % statuses.length],
    dueDate: new Date(2026, 5, idx + 15),
    paidAt: statuses[i % statuses.length] === 'paid' ? new Date(2026, 4, idx + 5) : undefined,
    notes: i % 4 === 0 ? 'يرجى الدفع خلال 30 يوماً' : undefined,
    createdAt: new Date(2026, 4, idx),
    updatedAt: new Date(2026, 4, idx + 5),
  }
})
