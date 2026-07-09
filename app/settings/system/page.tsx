'use client'

import { useState, useCallback, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PaymentMethodModal } from '@/components/modals/payment-method-modal'
import { ShippingZoneModal } from '@/components/modals/shipping-zone-modal'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { useToast } from '@/hooks/use-toast'
import { Save, Plus, Pencil, Trash2, CreditCard, Truck, Bell, Settings, DollarSign, Check, X, Loader2 } from 'lucide-react'
import { SettingsService } from '@/lib/api-services'
import type { PaymentMethod, ShippingZone } from '@/types'

export default function SystemSettingsPage() {
  const { toast } = useToast()

  // System settings
  const [language, setLanguage] = useState('ar')
  const [currency, setCurrency] = useState('SAR')
  const [notifications, setNotifications] = useState(true)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [walletEnabled, setWalletEnabled] = useState(true)
  const [taxEnabled, setTaxEnabled] = useState(true)
  const [otoEnabled, setOtoEnabled] = useState(false)
  const [paymentMethodsEnabled, setPaymentMethodsEnabled] = useState(true)
  const [generalSettingsEnabled, setGeneralSettingsEnabled] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Payment methods
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [pmLoading, setPmLoading] = useState(true)
  const [pmModalOpen, setPmModalOpen] = useState(false)
  const [selectedPM, setSelectedPM] = useState<PaymentMethod | null>(null)

  // Shipping zones
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>([])
  const [szLoading, setSzLoading] = useState(true)
  const [szModalOpen, setSzModalOpen] = useState(false)
  const [selectedSZ, setSelectedSZ] = useState<ShippingZone | null>(null)

  // Delete
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'pm' | 'sz'; id: string; name: string } | null>(null)

  // ── Fetch on mount ───────────────────────────────────────
  const fetchSystemSettings = useCallback(async () => {
    try {
      const res = await SettingsService.getSystemSettings()
      if (res.success && res.data) {
        const d = res.data
        if (d.language) setLanguage(d.language)
        if (d.currency) setCurrency(d.currency)
        if (d.notificationsEnabled !== undefined) setNotifications(d.notificationsEnabled)
        if (d.maintenanceMode !== undefined) setMaintenanceMode(d.maintenanceMode)
        if (d.walletEnabled !== undefined) setWalletEnabled(d.walletEnabled)
        if (d.taxEnabled !== undefined) setTaxEnabled(d.taxEnabled)
        if (d.otoEnabled !== undefined) setOtoEnabled(d.otoEnabled)
      }
    } catch (err: any) {
      toast.error('فشل تحميل إعدادات النظام العامة', err.message || 'حدث خطأ في الاتصال بالخادم')
    }
  }, [toast])

  const fetchPaymentMethods = useCallback(async () => {
    setPmLoading(true)
    try {
      const res = await SettingsService.getPaymentMethods()
      if (res.success && res.data) {
        setPaymentMethods(res.data)
      } else {
        setPaymentMethods([])
        toast.error('فشل تحميل طرق الدفع', res.message || 'حدث خطأ في الخادم')
      }
    } catch (err: any) {
      setPaymentMethods([])
      toast.error('خطأ أثناء تحميل طرق الدفع', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setPmLoading(false)
    }
  }, [toast])

  const fetchShippingZones = useCallback(async () => {
    setSzLoading(true)
    try {
      const res = await SettingsService.getShippingZones()
      if (res.success && res.data) {
        setShippingZones(res.data)
      } else {
        setShippingZones([])
        toast.error('فشل تحميل مناطق الشحن', res.message || 'حدث خطأ في الخادم')
      }
    } catch (err: any) {
      setShippingZones([])
      toast.error('خطأ أثناء تحميل مناطق الشحن', err.message || 'يرجى التحقق من اتصالك بالإنترنت')
    } finally {
      setSzLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchSystemSettings()
    fetchPaymentMethods()
    fetchShippingZones()
  }, [fetchSystemSettings, fetchPaymentMethods, fetchShippingZones])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await SettingsService.update({
        language,
        currency,
        notificationsEnabled: notifications,
        maintenanceMode,
        walletEnabled,
        taxEnabled,
      })
      toast.success('تم حفظ إعدادات النظام بنجاح')
    } catch (err) {
      toast.error('فشل حفظ الإعدادات')
    } finally {
      setIsSaving(false)
    }
  }

  // Payment method handlers
  const handleEditPM = (pm: PaymentMethod) => { setSelectedPM(pm); setPmModalOpen(true) }
  const handleAddPM = () => { setSelectedPM(null); setPmModalOpen(true) }
  const handleSavePM = async (data: Omit<PaymentMethod, 'id'>) => {
    try {
      if (selectedPM) {
        await SettingsService.updatePaymentMethod(selectedPM.id, data)
        toast.success('تم تحديث طريقة الدفع')
      } else {
        await SettingsService.createPaymentMethod(data)
        toast.success('تم إضافة طريقة الدفع')
      }
      fetchPaymentMethods()
    } catch {
      toast.error('فشل حفظ طريقة الدفع')
    }
    setPmModalOpen(false)
  }

  // Shipping zone handlers
  const handleEditSZ = (sz: ShippingZone) => { setSelectedSZ(sz); setSzModalOpen(true) }
  const handleAddSZ = () => { setSelectedSZ(null); setSzModalOpen(true) }
  const handleSaveSZ = async (data: Omit<ShippingZone, 'id'>) => {
    try {
      if (selectedSZ) {
        await SettingsService.updateShippingZone(selectedSZ.id, data)
        toast.success('تم تحديث منطقة الشحن')
      } else {
        await SettingsService.createShippingZone(data)
        toast.success('تم إضافة منطقة الشحن')
      }
      fetchShippingZones()
    } catch {
      toast.error('فشل حفظ منطقة الشحن')
    }
    setSzModalOpen(false)
  }

  // Delete handler
  const handleDeleteRequest = (type: 'pm' | 'sz', id: string, name: string) => {
    setDeleteTarget({ type, id, name })
    setDeleteOpen(true)
  }
  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      if (deleteTarget.type === 'pm') {
        await SettingsService.deletePaymentMethod(deleteTarget.id)
        fetchPaymentMethods()
      } else {
        await SettingsService.deleteShippingZone(deleteTarget.id)
        fetchShippingZones()
      }
      toast.success('تم الحذف بنجاح')
    } catch {
      toast.error('فشل الحذف')
    }
    setDeleteOpen(false)
    setDeleteTarget(null)
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="إعدادات النظام"
          breadcrumb="الرئيسية / الإعدادات / النظام"
          description="إدارة الإعدادات العامة وطرق الدفع ومناطق الشحن"
          action={
            <Button onClick={handleSave}>
              <Save className="w-4 h-4 ms-2" />
              حفظ التغييرات
            </Button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">طرق الدفع</p>
                <p className="text-sm text-slate-500">إدارة ربط آلية الدفع وطرق الاستلام</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <CreditCard className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">نظام المحفظة</p>
                <p className="text-sm text-slate-500">تفعيل أو تعطيل نظام رصيد العملاء</p>
              </div>
              <Switch checked={walletEnabled} onCheckedChange={setWalletEnabled} />
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">إعدادات الضريبة</p>
                <p className="text-sm text-slate-500">التحكم في نسبة الضريبة وسجل الفواتير</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">تكامل OTO</p>
                <p className="text-sm text-slate-500">ربط حالة الاتصال والشحن</p>
              </div>
              <Switch checked={otoEnabled} onCheckedChange={setOtoEnabled} />
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">الإشعارات</p>
                <p className="text-sm text-slate-500">إرسال إشعارات المستخدمين</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <Bell className="h-5 w-5" />
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} />
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">إعدادات عامة</p>
                <p className="text-sm text-slate-500">تحديث اللغة والعملة الافتراضية</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <Settings className="h-5 w-5" />
              </div>
              <Switch checked={generalSettingsEnabled} onCheckedChange={setGeneralSettingsEnabled} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">الأدوار والصلاحيات</h3>
              <p className="text-sm text-slate-500">إدارة الوصول لكل وحدة</p>
            </div>
            <Button size="sm" variant="outline">
              إضافة مستخدم
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-140 text-sm text-slate-700">
              <thead>
                <tr className="border-b border-slate-200 text-right text-xs uppercase tracking-[0.12em] text-slate-500">
                  <th className="py-3">الوحدة</th>
                  <th className="py-3">مدير</th>
                  <th className="py-3">محرر</th>
                  <th className="py-3">دعم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { unit: 'لوحة التحكم', manager: true, editor: true, support: true },
                  { unit: 'الطلبات', manager: true, editor: true, support: true },
                  { unit: 'المنتجات', manager: true, editor: true, support: true },
                  { unit: 'العملاء', manager: true, editor: true, support: true },
                  { unit: 'التحكم بالتطبيق', manager: true, editor: false, support: false },
                  { unit: 'التسويق / الكوبونات', manager: true, editor: true, support: false },
                ].map((row) => (
                  <tr key={row.unit} className="text-right">
                    <td className="py-4 pr-4 font-medium text-slate-800">{row.unit}</td>
                    <td className="py-4">{row.manager ? <Check className="mx-auto h-4 w-4 text-emerald-600" /> : <X className="mx-auto h-4 w-4 text-red-500" />}</td>
                    <td className="py-4">{row.editor ? <Check className="mx-auto h-4 w-4 text-emerald-600" /> : <X className="mx-auto h-4 w-4 text-red-500" />}</td>
                    <td className="py-4">{row.support ? <Check className="mx-auto h-4 w-4 text-emerald-600" /> : <X className="mx-auto h-4 w-4 text-red-500" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-slate-600" />
              <h3 className="text-lg font-semibold text-slate-900">طرق الدفع</h3>
            </div>
            <Button size="sm" onClick={handleAddPM}>
              <Plus className="w-4 h-4 ms-1" />
              إضافة
            </Button>
          </div>
          {pmLoading ? (
            <div className="flex h-20 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#1B2A8C]" />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {paymentMethods.map((pm) => (
                <div key={pm.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-2">
                  <div>
                    <p className="font-medium text-slate-800">{pm.name}</p>
                    <p className="text-sm text-slate-500">{pm.details}</p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className={`text-xs px-2 py-1 rounded-full ${pm.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {pm.status === 'active' ? 'نشط' : 'غير نشط'}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => handleEditPM(pm)}>
                      <Pencil className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteRequest('pm', pm.id, pm.name)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shipping Zones */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-slate-600" />
              <h3 className="text-lg font-semibold text-slate-900">مناطق الشحن</h3>
            </div>
            <Button size="sm" onClick={handleAddSZ}>
              <Plus className="w-4 h-4 ms-1" />
              إضافة
            </Button>
          </div>
          {szLoading ? (
            <div className="flex h-20 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#1B2A8C]" />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {shippingZones.map((sz) => (
                <div key={sz.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-2">
                  <div>
                    <p className="font-medium text-slate-800">{sz.name}</p>
                    <p className="text-sm text-slate-500">{sz.estimatedDays} أيام - <span className="tabular-nums">{sz.price} ر.س</span></p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className={`text-xs px-2 py-1 rounded-full ${sz.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {sz.status === 'active' ? 'نشط' : 'غير نشط'}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => handleEditSZ(sz)}>
                      <Pencil className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteRequest('sz', sz.id, sz.name)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modals */}
        <PaymentMethodModal
          open={pmModalOpen}
          onOpenChange={(o) => { setPmModalOpen(o); if (!o) setSelectedPM(null) }}
          initialData={selectedPM ?? undefined}
          onSave={handleSavePM}
        />
        <ShippingZoneModal
          open={szModalOpen}
          onOpenChange={(o) => { setSzModalOpen(o); if (!o) setSelectedSZ(null) }}
          initialData={selectedSZ ?? undefined}
          onSave={handleSaveSZ}
        />
        <DeleteConfirmModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="تأكيد الحذف"
          itemName={deleteTarget?.name ?? ''}
          onConfirm={confirmDelete}
        />
      </div>
    </DashboardShell>
  )
}
