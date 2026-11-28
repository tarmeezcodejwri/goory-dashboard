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
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
      {MOBILE_NAV_ITEMS.filter(({ href }) => canAccessPage(admin, href)).map((item) => {
        const isActive = pathname === item.href
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-xs transition-colors",
              isActive
                ? "text-primary-800 font-semibold"
                : "text-slate-500"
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
