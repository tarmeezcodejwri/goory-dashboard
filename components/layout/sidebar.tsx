'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SIDEBAR_SECTIONS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { X, ChevronLeft } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname()

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center justify-between px-4 border-b border-slate-200" style={{ height: '56px' }}>
        {!isMobile && collapsed ? (
          <div className="flex items-center justify-center w-full">
            <img src="/logo.png" alt="الجورى" className="h-7 w-7 object-contain" />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="الجورى للاتصالات" className="h-8 w-8 object-contain" />
            <div className="flex flex-col">
              <span className="text-base font-semi-bold text-primary leading-tight" >الجورى للاتصالات</span>
            </div>
          </div>
        )}
        {isMobile && (
          <Button variant="ghost" size="icon" onClick={onMobileClose}>
            <X className="h-5 w-5" />
          </Button>
        )}
        {!isMobile && (
          <Button variant="ghost" size="icon" onClick={onToggleCollapse} className="h-8 w-8">
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-2">
        <nav className="flex flex-col px-3">
          {SIDEBAR_SECTIONS.map((section, sIdx) => (
            <div key={sIdx} className={sIdx > 0 ? 'mt-4' : ''}>
              {/* Section header */}
              {section.title && (isMobile || !collapsed) && (
                <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  {section.title}
                </p>
              )}
              {section.title && !isMobile && collapsed && (
                <div className="mx-auto mb-2 w-5 border-t border-slate-200" />
              )}
              {/* Section links */}
              <div className="flex flex-col gap-0.5">
                {section.links.map((link) => {
                  const isActive = pathname === link.href
                  const Icon = link.icon

                  const linkContent = (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={isMobile ? onMobileClose : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors relative",
                        isActive
                          ? "bg-slate-100 text-primary-800"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                        collapsed && !isMobile && "justify-center px-2"
                      )}
                    >
                      <Icon className={cn("h-5 w-5 shrink-0", isActive && "text-primary-800")} />
                      {(isMobile || !collapsed) && <span className="flex-1">{link.label}</span>}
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

      {/* Footer */}
      {(isMobile || !collapsed) && (
        <div className="border-t border-slate-200 p-4">
          <p className="text-xs text-slate-400 text-center">© 2026 الجورى للاتصالات</p>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "fixed top-0 right-0 z-30 h-screen bg-white border-l border-slate-200 transition-all duration-300 hidden lg:block",
          collapsed ? "w-[70px]" : "w-[280px]"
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
