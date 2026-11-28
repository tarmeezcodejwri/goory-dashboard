'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, ShoppingCart, Package, Users, DollarSign } from 'lucide-react'
import { cn } from '@/lib/utils'
import { canAccessPage } from '@/lib/admin-access'
import { useAuthStore } from '@/store/auth-store'

const MOBILE_NAV_ITEMS = [
  { href: '/', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/orders', label: 'الطلبات', icon: ShoppingCart },
  { href: '/products', label: 'المنتجات', icon: Package },
  { href: '/customers', label: 'العملاء', icon: Users },
  { href: '/finance', label: 'المالية', icon: DollarSign },
]

export function MobileNav() {
  const pathname = usePathname()
  const admin = useAuthStore((state) => state.admin)

  return (
    <nav aria-label="التنقل السريع" className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around gap-0.5 border-t border-goory-border bg-white px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden">
      {MOBILE_NAV_ITEMS.filter(({ href }) => canAccessPage(admin, href)).map((item) => {
        const isActive = pathname === item.href
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              "flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] transition-colors",
              isActive
                ? "bg-goory-blue-soft font-semibold text-goory-blue"
                : "text-goory-muted"
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
