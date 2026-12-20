export const ADMIN_ROLES = {
  manager: 'مدير',
  editor: 'محرر',
  support: 'دعم',
} as const

export type AdminRole = keyof typeof ADMIN_ROLES
export type AdminPermission =
  | 'dashboard' | 'orders' | 'catalog' | 'catalog.write' | 'clients'
  | 'contact' | 'marketing' | 'settings' | 'finance' | 'staff'

export interface AdminUser {
  id: number
  name: string
  email: string
  role: AdminRole
  isActive: boolean
  permissions: AdminPermission[]
}

const PAGE_PERMISSIONS: Record<string, AdminPermission> = {
  '/': 'dashboard',
  '/orders': 'orders',
  '/returns': 'orders',
  '/sim-queue': 'orders',
  '/products': 'catalog',
  '/collections': 'catalog',
  '/carriers': 'catalog',
  '/contact': 'contact',
  '/customers': 'clients',
  '/coupons': 'marketing',
  '/reviews': 'marketing',
  '/settings/users': 'staff',
  '/settings': 'settings',
  '/finance': 'finance',
  '/reports': 'finance',
}

export function canAccessPage(admin: AdminUser | null, path: string): boolean {
  const route = Object.keys(PAGE_PERMISSIONS).find((prefix) => path === prefix || path.startsWith(prefix + '/'))
  return route !== undefined && admin?.permissions.includes(PAGE_PERMISSIONS[route]) === true
}
