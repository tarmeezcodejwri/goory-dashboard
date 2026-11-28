'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth-store'
import { canAccessPage } from '@/lib/admin-access'
import { buttonVariants } from '@/components/ui/button'
import { Sidebar } from './sidebar'
import { TopBar } from './topbar'
import { MobileNav } from './mobile-nav'

interface DashboardShellProps {
  children: React.ReactNode
  pendingOrders?: number
}

export function DashboardShell({ children, pendingOrders }: DashboardShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { admin, isAuthenticated, isInitialized, isLoading, initialize } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Initialize and check authentication
  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (isInitialized && !isAuthenticated && !isLoading) {
      router.replace('/login')
    }
  }, [isAuthenticated, isLoading, isInitialized, router])

  // Show a clean loading overlay while resolving authentication
  if (!isInitialized || isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-goory-canvas">
        <div className="flex flex-col items-center gap-4">
          <div className="relative h-16 w-16">
            <div className="h-16 w-16 rounded-full border-4 border-slate-100 border-t-[#1B2A8C] animate-spin" />
            <img src="/logo.png" alt="الجورى" className="absolute inset-0 m-auto h-7 w-7 object-contain" />
          </div>
          <span className="text-sm text-slate-500 font-medium">جاري التحقق من الصلاحيات...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-goory-canvas text-goory-ink" dir="rtl">
      <a
        href="#dashboard-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        الانتقال إلى المحتوى
      </a>
      <TopBar
        onMenuClick={() => setSidebarOpen(true)}
        onToggleCollapse={() => setSidebarCollapsed((current) => !current)}
        collapsed={sidebarCollapsed}
      />
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
        pendingOrders={pendingOrders}
      />
      <main
        id="dashboard-content"
        tabIndex={-1}
        className={`min-w-0 px-3 pt-5 pb-24 sm:px-6 sm:pt-6 lg:pb-8 ${sidebarCollapsed ? 'lg:ms-[64px]' : 'lg:ms-[220px]'}`}
      >
        {canAccessPage(admin, pathname) ? children : (
          <div className="mx-auto mt-8 max-w-md space-y-4 rounded-xl bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-semibold">ليس لديك صلاحية لعرض هذه الصفحة</h1>
            <Link href="/" className={buttonVariants({ variant: 'outline' })}>العودة إلى لوحة التحكم</Link>
          </div>
        )}
      </main>
      <MobileNav />
    </div>
  )
}
