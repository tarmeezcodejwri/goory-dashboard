'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth-store'
import { Loader2 } from 'lucide-react'
import { Sidebar } from './sidebar'
import { TopBar } from './topbar'
import { MobileNav } from './mobile-nav'

interface DashboardShellProps {
  children: React.ReactNode
}

export function DashboardShell({ children }: DashboardShellProps) {
  const router = useRouter()
  const { isAuthenticated, isLoading, initialize } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  // Initialize and check authentication
  useEffect(() => {
    initialize()
    setIsCheckingAuth(false)
  }, [initialize])

  useEffect(() => {
    if (!isCheckingAuth && !isAuthenticated && !isLoading) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading, isCheckingAuth, router])

  // Show a clean loading overlay while resolving authentication
  if (isCheckingAuth || isLoading || !isAuthenticated) {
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
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileNav />
    </div>
  )
}
