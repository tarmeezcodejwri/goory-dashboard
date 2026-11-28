'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, Bell, Search, LogOut, Settings, ChevronDown, Plus, Mail, MessageSquare, CheckCheck, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { NotificationModal } from '@/components/modals/notification-modal'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth-store'
import { NotificationService } from '@/lib/api-services'
import { ADMIN_ROLES } from '@/lib/admin-access'

interface TopBarProps {
  onMenuClick: () => void
  onToggleCollapse: () => void
  collapsed: boolean
}

// ============ Type map for topbar notifications ============
interface QuickNotification {
  id: string
  title: string
  message: string
  type: 'email' | 'push' | 'sms'
  read: boolean
  time: string
}

const typeIconMap = {
  email: Mail,
  push: Bell,
  sms: MessageSquare,
} as const

function formatTimeAgo(dateInput: Date | string | null): string {
  if (!dateInput) return ''
  const date = new Date(dateInput)
  if (isNaN(date.getTime())) return ''
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
  if (seconds < 60) return 'الآن'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `منذ ${minutes} د`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `منذ ${hours} س`
  const days = Math.floor(hours / 24)
  return `منذ ${days} ي`
}

export function TopBar({ onMenuClick, onToggleCollapse, collapsed }: TopBarProps) {
  const router = useRouter()
  const logout = useAuthStore((state) => state.logout)
  const admin = useAuthStore((state) => state.admin)
  const canManageSettings = admin?.permissions.includes('settings') ?? false
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<QuickNotification[] | null>(null)
  const [readIds, setReadIds] = useState<string[]>([])
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)

  useEffect(() => {
    if (!canManageSettings || addModalOpen) return

    let active = true
    NotificationService.getAll()
      .then((res) => {
        if (!active) return
        if (!res.success || !Array.isArray(res.data)) {
          setNotifications([])
          return
        }
        const storedRead = localStorage.getItem('read_notifications')
        const parsedRead: string[] = storedRead ? JSON.parse(storedRead) : []
        setReadIds(parsedRead)

        setNotifications(res.data.map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          type: n.type || 'push',
          read: parsedRead.includes(n.id),
          time: formatTimeAgo(n.createdAt),
        })))
      })
      .catch(() => {
        if (active) setNotifications((previous) => previous ?? [])
      })
    return () => { active = false }
  }, [canManageSettings, addModalOpen])

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0

  const markAllRead = () => {
    if (!notifications) return
    const allIds = notifications.map((n) => n.id)
    localStorage.setItem('read_notifications', JSON.stringify(allIds))
    setReadIds(allIds)
    setNotifications(notifications.map((n) => ({ ...n, read: true })))
    toast.success('تم تعيين جميع الإشعارات كمقروءة')
  }

  const markAsRead = (id: string) => {
    const updatedRead = [...readIds, id]
    localStorage.setItem('read_notifications', JSON.stringify(updatedRead))
    setReadIds(updatedRead)
    setNotifications((prev) =>
      prev?.map((n) => (n.id === id ? { ...n, read: true } : n)) ?? null
    )
  }

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-20 flex items-center justify-between bg-white',
        collapsed ? 'lg:right-[70px]' : 'lg:right-[260px]'
      )}
      style={{
        height: '56px',
        borderBottom: '1px solid #E2E4E9',
        boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.06)',
      }}
    >
      {/* Right side: Hamburger + Search + Branding */}
      <div className="flex items-center gap-2 md:gap-4 flex-1 min-w-0 px-3 md:px-5">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden shrink-0 h-9 w-9"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Search - hidden on mobile, visible on md+ */}
        <div className="relative hidden md:block flex-1 max-w-[400px]">
          <Input
            placeholder="البحث في الطلبات، المنتجات، العملاء..."
            className="w-full pr-9 bg-[#F4F5F7] border-[#E2E4E9] rounded-lg text-xs"
            style={{ height: '34px' }}
          />
          <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6A7282] opacity-50" />
        </div>

        {/* Branding - hidden on mobile, visible on md+ */}
        <div className="hidden md:flex items-center gap-3 shrink-0 mr-auto">
          <span
            className="text-sm whitespace-nowrap"
            style={{ color: '#1B2A8C', fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
          >
            الجورى للاتصالات
          </span>
          <img
            src="/logo.png"
            alt="الجورى"
            style={{ width: '48px', height: '45px' }}
            className="object-contain"
          />
        </div>
      </div>

      {/* Left side: Notifications + User Menu */}
      <div className="flex items-center gap-2 md:gap-4 shrink-0 px-3 md:px-5">

        {/* Notifications Popover */}
        {canManageSettings && <>
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger
            render={
              <button
                className="relative flex items-center justify-center bg-white border border-[#E2E4E9] rounded-lg"
                style={{ width: '32px', height: '32px' }}
              />
            }
          >
            <Bell className="h-4 w-4 text-black" />
            {unreadCount > 0 && (
              <span
                className="absolute bg-[#EF4444] border-[1.5px] border-white rounded-full flex items-center justify-center"
                style={{
                  width: unreadCount > 9 ? '16px' : '14px',
                  height: '14px',
                  top: '-3px',
                  left: '-3px',
                  fontSize: '8px',
                  color: '#fff',
                  fontWeight: 600,
                  lineHeight: 1,
                }}
              >
                {unreadCount}
              </span>
            )}
          </PopoverTrigger>
          <PopoverContent
            align="end"
            side="bottom"
            sideOffset={8}
            className="w-[min(340px,calc(100vw-16px))] p-0 rounded-xl overflow-hidden"
            style={{
              border: '1px solid #E2E4E9',
              boxShadow: '0px 8px 30px rgba(0,0,0,0.12)',
              backgroundColor: '#FFFFFF',
            }}
            dir="rtl"
          >
            {/* Popover Header */}
            <div
              className="flex items-center justify-between px-4 py-3 border-b"
              style={{ borderColor: '#E2E4E9' }}
            >
              <button
                onClick={markAllRead}
                className="text-[11px] font-medium hover:underline"
                style={{ color: '#1B2A8C' }}
              >
                تعيين الكل كمقروء
              </button>
              <div className="flex items-center gap-2">
                <Bell className="h-3.5 w-3.5" style={{ color: '#1B2A8C' }} />
                <span className="text-[14px] font-bold" style={{ color: '#1B2A8C' }}>
                  الإشعارات
                </span>
              </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-[320px] overflow-y-auto">
              {notifications === null ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#1B2A8C]" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-8 text-center">
                  <Bell className="h-8 w-8 mx-auto mb-2" style={{ color: '#D1D5DB' }} />
                  <p className="text-[12px]" style={{ color: '#9CA3AF' }}>لا توجد إشعارات</p>
                </div>
              ) : (
                notifications.map((notif) => {
                  const Icon = typeIconMap[notif.type]
                  return (
                    <button
                      key={notif.id}
                      onClick={() => markAsRead(notif.id)}
                      className="w-full flex items-start gap-3 px-4 py-3 text-right hover:bg-[#F9FAFB] transition-colors border-b last:border-b-0"
                      style={{
                        borderColor: '#F3F4F6',
                        backgroundColor: notif.read ? 'transparent' : '#F0F4FF',
                      }}
                    >
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0 mt-0.5"
                        style={{ backgroundColor: '#F4F5F7' }}
                      >
                        <Icon className="h-3.5 w-3.5" style={{ color: '#6A7282' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] shrink-0" style={{ color: '#9CA3AF' }}>
                            {notif.time}
                          </span>
                          <span className="text-[12px] font-medium truncate" style={{ color: '#111827' }}>
                            {notif.title}
                          </span>
                        </div>
                        <p className="text-[11px] mt-0.5 truncate" style={{ color: '#6A7282' }}>
                          {notif.message}
                        </p>
                      </div>
                      {!notif.read && (
                        <span
                          className="rounded-full shrink-0 mt-1.5"
                          style={{ width: '6px', height: '6px', backgroundColor: '#1B2A8C' }}
                        />
                      )}
                    </button>
                  )
                })
              )}
            </div>

            {/* Popover Footer */}
            <div
              className="flex items-center gap-2 px-4 py-2.5 border-t"
              style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
            >
              <button
                onClick={() => {
                  setPopoverOpen(false)
                  setAddModalOpen(true)
                }}
                className="flex-1 flex items-center justify-center gap-1.5 h-[32px] rounded-lg text-[11px] font-medium text-white transition-colors hover:opacity-90"
                style={{ backgroundColor: '#1B2A8C' }}
              >
                <Plus className="h-3 w-3" />
                إضافة إشعار
              </button>
              <a
                href="/settings/notifications"
                onClick={() => setPopoverOpen(false)}
                className="flex-1 flex items-center justify-center gap-1.5 h-[32px] rounded-lg text-[11px] font-medium border transition-colors hover:bg-gray-50"
                style={{ borderColor: '#E2E4E9', color: '#374151', backgroundColor: '#FFFFFF' }}
              >
                <CheckCheck className="h-3 w-3" />
                عرض الكل
              </a>
            </div>
          </PopoverContent>
        </Popover>

        {/* Add Notification Modal (from topbar) */}
        <NotificationModal
          open={addModalOpen}
          onOpenChange={setAddModalOpen}
        />
        </>}

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button className="flex items-center gap-0 bg-white border border-[#E2E4E9] rounded-full pl-1 pr-0"
                style={{ width: '95.45px', height: '32px' }}
              />
            }
          >
            {/* Avatar circle */}
            <div
              className="flex items-center justify-center rounded-full"
              style={{ width: '22px', height: '22px', background: '#1B2A8C' }}
            >
              <span className="text-[10px] text-white font-normal" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>
                {admin?.name.slice(0, 2)}
              </span>
            </div>
            {/* Name */}
            <span
              className="text-xs text-black flex-1 text-right"
              style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
            >
              {admin && ADMIN_ROLES[admin.role]}
            </span>
            {/* Dropdown arrow */}
            <ChevronDown className="h-2.5 w-2.5 text-black mr-1" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52" dir="rtl">
            <div className="px-3 py-2 border-b border-slate-100">
              <p className="break-words text-sm font-semibold text-slate-800">{admin?.name}</p>
              <p className="break-all text-xs text-slate-500"><bdi>{admin?.email}</bdi></p>
            </div>
            {canManageSettings && (
              <DropdownMenuItem className="gap-2" render={<Link href="/settings/system" />}>
                <Settings className="h-4 w-4" />
                الإعدادات
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={async () => {
                await logout()
                router.push('/login')
              }}
              className="gap-2 text-red-600 cursor-pointer focus:bg-red-50 focus:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              تسجيل الخروج
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
