'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { SIDEBAR_SECTIONS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { X, ChevronLeft, LogOut } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuthStore } from '@/store/auth-store'
import { canAccessPage } from '@/lib/admin-access'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onMobileClose }: SidebarProps) {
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
      {/* Logo */}
      <div className="flex items-center justify-between px-4 border-b border-slate-200 shrink-0" style={{ height: '56px' }}>
        {!isMobile && collapsed ? (
          <div className="flex items-center justify-center w-full">
            <img src="/logo.png" alt="الجورى" className="h-7 w-7 object-contain" />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="الجورى للاتصالات" className="h-8 w-8 object-contain" />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-primary leading-tight">الجورى للاتصالات</span>
              <span className="text-[10px] text-slate-400">لوحة التحكم</span>
            </div>
          </div>
        )}
        {isMobile && (
          <Button variant="ghost" size="icon" onClick={onMobileClose}>
            <X className="h-5 w-5" />
          </Button>
        )}
        {!isMobile && (
          <Button variant="ghost" size="icon" onClick={onToggleCollapse} className="h-8 w-8 shrink-0">
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 min-h-0 py-2">
        <nav className="flex flex-col px-3">
          {sections.map((section, sIdx) => (
            <div key={sIdx} className={sIdx > 0 ? 'mt-4' : ''}>
              {/* Section header */}
              {section.title && (isMobile || !collapsed) && (
                <p className="px-3 mb-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  {section.title}
                </p>
              )}
              {section.title && !isMobile && collapsed && (
                <div className="mx-auto mb-2 w-5 border-t border-slate-200" />
              )}
              {/* Section links */}
              <div className="flex flex-col gap-0.5">
                {section.links.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + '/')
                  const Icon = link.icon

                  const linkContent = (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={isMobile ? onMobileClose : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 relative",
                        isActive
                          ? "bg-[#EEF0F8] text-[#1B2A8C] shadow-sm"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                        collapsed && !isMobile && "justify-center px-2"
                      )}
                    >
                      <Icon className={cn("h-[18px] w-[18px] shrink-0", isActive && "text-[#1B2A8C]")} />
                      {(isMobile || !collapsed) && <span className="flex-1 truncate">{link.label}</span>}
                      {/* Badge */}
                      {link.badge && (isMobile || !collapsed) && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-white">
                          {link.badge}
                        </span>
                      )}
                      {link.badge && !isMobile && collapsed && (
                        <span className="absolute -top-1 -left-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-bold text-white">
                          {link.badge}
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

      {/* Sidebar Footer with Logout */}
      <div className={cn(
        "border-t border-slate-200 shrink-0",
        collapsed && !isMobile ? "p-2" : "p-3"
      )}>
        {collapsed && !isMobile ? (
          /* Collapsed: just icon */
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center rounded-lg p-2.5 text-sm text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-150"
                />
              }
            >
              <LogOut className="h-[18px] w-[18px]" />
            </TooltipTrigger>
            <TooltipContent side="left" className="font-medium">
              تسجيل الخروج
            </TooltipContent>
          </Tooltip>
        ) : (
          /* Expanded: full logout button */
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-150 group"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 group-hover:text-red-500 transition-colors" />
            <span className="flex-1 text-right">تسجيل الخروج</span>
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "fixed top-0 right-0 z-30 h-screen bg-white border-l border-slate-200 transition-all duration-300 hidden lg:flex lg:flex-col",
          collapsed ? "w-[70px]" : "w-[260px]"
        )}
      >
        {navContent(false)}
      </aside>

      {/* Mobile Sidebar (Sheet) */}
      <Sheet open={mobileOpen} onOpenChange={onMobileClose}>
        <SheetContent side="right" className="w-[280px] p-0" dir="rtl">
          <SheetTitle className="sr-only">القائمة الجانبية</SheetTitle>
          {navContent(true)}
        </SheetContent>
      </Sheet>
    </>
  )
}
