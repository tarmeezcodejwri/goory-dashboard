'use client'

import { useState, useCallback, useEffect } from 'react'
import { Plus, Bell, Mail, Smartphone, MessageSquare, Loader2 } from 'lucide-react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { NotificationModal } from '@/components/modals/notification-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { useToast } from '@/hooks/use-toast'
import { NotificationService } from '@/lib/api-services'
import type { NotificationType, NotificationStatus } from '@/types'

// ============ Types ============
interface NotificationItem {
  id: string
  title: string
  message: string
  type: NotificationType
  status: NotificationStatus
  createdAt: Date
}

// ============ Type Icon Helper ============
const typeConfig: Record<NotificationType, { icon: typeof Bell; label: string; color: string }> = {
  email: { icon: Mail, label: 'بريد إلكتروني', color: '#3B82F6' },
  push: { icon: Bell, label: 'إشعار دفع', color: '#8B5CF6' },
  sms: { icon: MessageSquare, label: 'رسالة نصية', color: '#10B981' },
}

// ============ Notification Card Component ============
function NotificationCard({
  notification,
  onToggle,
  onEdit,
  onDelete,
}: {
  notification: NotificationItem
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const config = typeConfig[notification.type]
  const TypeIcon = config.icon

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 sm:px-4 py-3 transition-all duration-200"
      style={{
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E4E9',
        minHeight: '65px',
      }}
    >
      {/* Right: Notification Info */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Type Icon */}
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg shrink-0"
          style={{ backgroundColor: '#F4F5F7' }}
        >
          <TypeIcon className="h-4 w-4" style={{ color: config.color }} />
        </div>

        {/* Text */}
        <div className="flex flex-col min-w-0">
          <span className="text-[13px] font-medium truncate" style={{ color: '#000000' }}>
            {notification.title}
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[11px]" style={{ color: '#6A7282' }}>
              {config.label}
            </span>
            <span className="text-[10px]" style={{ color: '#9CA3AF' }}>•</span>
            <span className="text-[11px] truncate max-w-[200px]" style={{ color: '#6A7282' }}>
              {notification.message}
            </span>
          </div>
        </div>
      </div>

      {/* Left: Actions */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 mr-0 sm:mr-3">
        {/* Status Badge */}
        <span
          className="text-[10px] font-medium px-2 py-0.5 rounded-full"
          style={{
            backgroundColor: notification.status === 'active' ? '#DCFCE7' : '#FEF3C7',
            color: notification.status === 'active' ? '#166534' : '#92400E',
          }}
        >
          {notification.status === 'active' ? 'مفعّل' : 'متوقف'}
        </span>

        {/* Toggle */}
        <Switch
          checked={notification.status === 'active'}
          onCheckedChange={onToggle}
          className="data-checked:bg-[#1B2A8C]"
        />

        {/* Edit Button */}
        <button
          className="rounded-lg border px-3 py-1.5 text-[10px] font-normal hover:bg-[#1B2A8C] hover:text-white transition-colors"
          style={{
            borderColor: '#1B2A8C',
            color: '#1B2A8C',
            backgroundColor: '#FFFFFF',
          }}
          onClick={onEdit}
        >
          تعديل
        </button>

        {/* Delete Button */}
        <button
          className="rounded-lg border px-3 py-1.5 text-[10px] font-normal hover:bg-[#962616] hover:text-white transition-colors"
          style={{
            borderColor: '#962616',
            color: '#962616',
            backgroundColor: '#FFFFFF',
          }}
          onClick={onDelete}
        >
          حذف
        </button>
      </div>
    </div>
  )
}

// ============ Main Page ============
export default function NotificationsPage() {
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // ── Modal state ──────────────────────────────────────────
  const [notificationModalOpen, setNotificationModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null)

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await NotificationService.getAll()
      if (res.success && res.data) {
        setNotifications(res.data as NotificationItem[])
      } else {
        setNotifications([])
        toast.error('فشل تحميل الإشعارات', res.message || 'حدث خطأ في استجابة الخادم')
      }
    } catch (err: any) {
      setNotifications([])
      toast.error('خطأ أثناء تحميل الإشعارات', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const openAddModal = () => {
    setSelectedNotification(null)
    setNotificationModalOpen(true)
  }

  const openEditModal = (notification: NotificationItem) => {
    setSelectedNotification(notification)
    setNotificationModalOpen(true)
  }

  const openDeleteModal = (notification: NotificationItem) => {
    setSelectedNotification(notification)
    setDeleteModalOpen(true)
  }

  const handleNotificationSave = () => {
    setNotificationModalOpen(false)
    setSelectedNotification(null)
    fetchNotifications()
  }

  const handleDeleteConfirm = async () => {
    if (selectedNotification) {
      try {
        await NotificationService.delete(selectedNotification.id)
        toast.success('تم حذف الإشعار بنجاح')
        fetchNotifications()
      } catch (err: any) {
        toast.error('فشل حذف الإشعار', err.message || 'يرجى المحاولة مرة أخرى')
      }
    }
    setDeleteModalOpen(false)
    setSelectedNotification(null)
  }

  const toggleNotification = async (id: string) => {
    const notif = notifications.find((n) => n.id === id)
    if (!notif) return
    const nextStatus = notif.status === 'active' ? 'paused' : 'active'

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: nextStatus } : n))
    )

    try {
      await NotificationService.update(id, { status: nextStatus })
      toast.success('تم تحديث حالة الإشعار بنجاح')
    } catch (err: any) {
      // Revert local status on failure
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: notif.status } : n))
      )
      toast.error('فشل تحديث حالة الإشعار', err.message || 'يرجى المحاولة مرة أخرى')
    }
  }

  // ── Stats ────────────────────────────────────────────────
  const activeCount = notifications.filter((n) => n.status === 'active').length
  const emailCount = notifications.filter((n) => n.type === 'email').length
  const pushCount = notifications.filter((n) => n.type === 'push').length
  const smsCount = notifications.filter((n) => n.type === 'sms').length

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* ===== HEADER ===== */}
        <PageHeader
          title="الإشعارات"
          breadcrumb="الرئيسية / الإعدادات / الإشعارات"
        />

        {/* ===== STATS ROW ===== */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'إجمالي الإشعارات', value: notifications.length, icon: Bell, color: '#1B2A8C' },
            { label: 'بريد إلكتروني', value: emailCount, icon: Mail, color: '#3B82F6' },
            { label: 'إشعار دفع', value: pushCount, icon: Smartphone, color: '#8B5CF6' },
            { label: 'رسالة نصية', value: smsCount, icon: MessageSquare, color: '#10B981' },
          ].map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="flex items-center justify-between rounded-xl border px-4 py-3"
                style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E4E9' }}
              >
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: '#F4F5F7' }}
                >
                  <Icon className="h-4 w-4" style={{ color: stat.color }} />
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[18px] font-bold" style={{ color: '#000000' }}>
                    {stat.value}
                  </span>
                  <span className="text-[10px]" style={{ color: '#6A7282' }}>
                    {stat.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* ===== ACTION LINK ===== */}
        <div className="flex items-center justify-start gap-2">
          <Bell className="h-4 w-4" style={{ color: '#000000' }} />
          <span className="text-[13px]" style={{ color: '#000000' }}>
            إدارة الإشعارات ({activeCount} مفعّل)
          </span>
        </div>

        {/* ===== NOTIFICATIONS LIST ===== */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#1B2A8C]" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {notifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                onToggle={() => toggleNotification(notification.id)}
                onEdit={() => openEditModal(notification)}
                onDelete={() => openDeleteModal(notification)}
              />
            ))}
          </div>
        )}

        {/* ===== ADD NOTIFICATION BUTTON ===== */}
        <Button
          className="w-full h-[38px] text-[11px] font-medium justify-end"
          style={{ backgroundColor: '#1B2A8C' }}
          onClick={openAddModal}
        >
          <Plus className="w-3 h-3 ms-2" />
          إضافة إشعار
        </Button>
      </div>

      {/* ===== ADD/EDIT MODAL ===== */}
      <NotificationModal
        open={notificationModalOpen}
        onOpenChange={(open: boolean) => {
          setNotificationModalOpen(open)
          if (!open) setSelectedNotification(null)
        }}
        initialData={
          selectedNotification
            ? {
                id: selectedNotification.id,
                title: selectedNotification.title,
                message: selectedNotification.message,
                type: selectedNotification.type,
                status: selectedNotification.status,
              }
            : undefined
        }
        onSave={handleNotificationSave}
      />

      {/* ===== DELETE MODAL ===== */}
      <DeleteConfirmModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        title="تأكيد حذف الإشعار"
        itemName={selectedNotification?.title ?? ''}
        onConfirm={handleDeleteConfirm}
      />
    </DashboardShell>
  )
}
