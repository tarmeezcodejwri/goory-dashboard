'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { SIDEBAR_SECTIONS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { X, LogOut } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuthStore } from '@/store/auth-store'
import { canAccessPage } from '@/lib/admin-access'

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onMobileClose: () => void
  pendingOrders?: number
}

export function Sidebar({ collapsed, mobileOpen, onMobileClose, pendingOrders }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const logout = useAuthStore((state) => state.logout)
  const admin = useAuthStore((state) => state.admin)
  const sections = SIDEBAR_SECTIONS
    .map((section) => ({ ...section, links: section.links.filter(({ href }) => canAccessPage(admin, href)) }))
    .filter(({ links }) => links.length > 0)

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {isMobile && (
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-goory-border px-4">
          <div className="flex items-center gap-2 text-sm text-goory-blue">
            <img src="/logo.png" alt="" className="size-8 object-contain" />
            الجوري للاتصالات
          </div>
          <Button variant="ghost" size="icon" aria-label="إغلاق القائمة" onClick={onMobileClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>
      )}

      {/* Navigation */}
      <ScrollArea className="min-h-0 flex-1 pt-3 pb-4 lg:pt-6">
        <nav aria-label="القائمة الجانبية" className="flex flex-col px-2">
          {sections.map((section, sIdx) => (
            <div key={sIdx} className={cn(sIdx > 0 && section.title && "mt-5")}>
              {/* Section header */}
              {section.title && (isMobile || !collapsed) && (
                <p className="mb-1 px-2 text-[11px] text-goory-muted">
                  {section.title}
                </p>
              )}
              {section.title && !isMobile && collapsed && (
                <div className="mx-auto mb-2 w-5 border-t border-slate-200" />
              )}
              {/* Section links */}
              <div className="flex flex-col">
                {section.links.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + '/')
                  const Icon = link.icon
                  const badge = link.href === '/orders' && pendingOrders ? pendingOrders : null

                  const linkContent = (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={isMobile ? onMobileClose : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={collapsed && !isMobile ? link.label : undefined}
                      className={cn(
                        "relative flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors",
                        isActive
                          ? "bg-white font-medium text-goory-blue shadow-sm ring-1 ring-goory-border/60"
                          : "text-goory-muted hover:bg-goory-canvas hover:text-goory-blue",
                        collapsed && !isMobile && "justify-center px-2"
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      {(isMobile || !collapsed) && <span className="flex-1 truncate">{link.label}</span>}
                      {/* Badge */}
                      {badge !== null && (
                        <span aria-label={`${badge} طلبات معلقة`} className={cn(
                          "flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#f59e0b] px-1 text-[10px] font-semibold text-[#211401]",
                          collapsed && !isMobile && "absolute top-0 end-0",
                        )}>
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </Link>
                  )

                  if (collapsed && !isMobile) {
                    return (
                      <Tooltip key={link.href}>
                        <TooltipTrigger
                          render={linkContent}
                        />
                        <TooltipContent side="left" className="font-medium">
                          {link.label}
                        </TooltipContent>
                      </Tooltip>
                    )
                  }

                  return linkContent
                })}
              </div>
            </div>
          ))}
        </nav>
      </ScrollArea>

      {isMobile && (
        <div className="shrink-0 border-t border-goory-border px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-150 group"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 group-hover:text-red-500 transition-colors" />
            <span className="flex-1 text-right">تسجيل الخروج</span>
          </button>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        id="dashboard-sidebar"
        className={cn(
          "fixed top-14 bottom-0 start-0 z-20 hidden flex-col border-e border-goory-border bg-white lg:flex",
          collapsed ? "w-16" : "w-[220px]"
        )}
      >
        {navContent(false)}
      </aside>

      {/* Mobile Sidebar (Sheet) */}
      <Sheet open={mobileOpen} onOpenChange={onMobileClose}>
        <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-[min(320px,calc(100vw-32px))]" showCloseButton={false} dir="rtl">
          <SheetTitle className="sr-only">القائمة الجانبية</SheetTitle>
          {navContent(true)}
        </SheetContent>
      </Sheet>
    </>
  )
}
