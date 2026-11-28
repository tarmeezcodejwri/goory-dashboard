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
}

export function DashboardShell({ children }: DashboardShellProps) {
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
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
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {/* Desktop Sidebar — fixed */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
      />

      {/* Main content — offset by sidebar width on lg+ */}
      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed
            ? 'lg:pr-[70px]'
            : 'lg:pr-[260px]'
        }`}
      >
        {/* Sticky TopBar */}
        <TopBar
          onMenuClick={() => setSidebarOpen(true)}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          collapsed={sidebarCollapsed}
        />

        {/* Page Content */}
        <main className="min-h-[calc(100vh-56px)] pt-14 px-4 sm:px-5 pb-24 lg:pb-8">
          {canAccessPage(admin, pathname) ? children : (
            <div className="mx-auto mt-8 max-w-md space-y-4 rounded-xl bg-white p-6 text-center shadow-sm">
              <h1 className="text-lg font-semibold">ليس لديك صلاحية لعرض هذه الصفحة</h1>
              <Link href="/" className={buttonVariants({ variant: 'outline' })}>العودة إلى لوحة التحكم</Link>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileNav />
    </div>
  )
}
