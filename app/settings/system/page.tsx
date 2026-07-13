'use client'

import { useState, useCallback, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal'
import { useToast } from '@/hooks/use-toast'
import {
  Save,
  Bell,
  Settings,
  DollarSign,
  Truck,
  Wallet,
  Check,
  X,
  Loader2,
  AlertTriangle,
  Store,
} from 'lucide-react'
import { SettingsService } from '@/lib/api-services'

// ─── Sub-section loading/error state ─────────────────────────────────────────
type LoadState = 'idle' | 'loading' | 'error' | 'success'

export default function SystemSettingsPage() {
  const { toast } = useToast()

  // ── Wallet settings ────────────────────────────────────────────────────────
  const [walletEnabled, setWalletEnabled] = useState(false)
  const [walletLoad, setWalletLoad] = useState<LoadState>('loading')
  const [isSavingWallet, setIsSavingWallet] = useState(false)

  // ── Tax settings ───────────────────────────────────────────────────────────
  const [taxNumber, setTaxNumber] = useState('')
  const [taxPercentage, setTaxPercentage] = useState<number>(15)
  const [showInOrders, setShowInOrders] = useState(true)
  const [taxLoad, setTaxLoad] = useState<LoadState>('loading')
  const [isSavingTax, setIsSavingTax] = useState(false)

  // ── Store brand settings ───────────────────────────────────────────────────
  const [storeName, setStoreName] = useState('')
  const [storeEmail, setStoreEmail] = useState('')
  const [storePhone, setStorePhone] = useState('')
  const [storeMetaDesc, setStoreMetaDesc] = useState('')
  const [brandLoad, setBrandLoad] = useState<LoadState>('loading')
  const [isSavingBrand, setIsSavingBrand] = useState(false)

  // ── OTO integration settings ───────────────────────────────────────────────
  const [otoApiKey, setOtoApiKey] = useState('')
  const [otoShippingAddress, setOtoShippingAddress] = useState('')
  const [otoLoad, setOtoLoad] = useState<LoadState>('loading')
  const [isSavingOto, setIsSavingOto] = useState(false)

  // ── Fetch each settings group individually ─────────────────────────────────

  const fetchWallet = useCallback(async () => {
    setWalletLoad('loading')
    try {
      const res = await SettingsService.getWalletSettings()
      if (res.success && res.data) {
        setWalletEnabled(res.data.isActive ?? false)
      }
      setWalletLoad('success')
    } catch (err: any) {
      setWalletLoad('error')
      toast.error('فشل تحميل إعدادات المحفظة', err.message || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchTax = useCallback(async () => {
    setTaxLoad('loading')
    try {
      const res = await SettingsService.getTaxSettings()
      if (res.success && res.data) {
        setTaxNumber(res.data.taxNumber ?? '')
        setTaxPercentage(res.data.percentage ?? 15)
        setShowInOrders(res.data.showInOrders ?? true)
      }
      setTaxLoad('success')
    } catch (err: any) {
      setTaxLoad('error')
      toast.error('فشل تحميل إعدادات الضريبة', err.message || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchStoreBrand = useCallback(async () => {
    setBrandLoad('loading')
    try {
      const res = await SettingsService.getStoreBrandSettings()
      if (res.success && res.data) {
        setStoreName(res.data.name ?? '')
        setStoreEmail(res.data.email ?? '')
        setStorePhone(res.data.phone ?? '')
        setStoreMetaDesc(res.data.metaDescription ?? '')
      }
      setBrandLoad('success')
    } catch (err: any) {
      setBrandLoad('error')
      toast.error('فشل تحميل بيانات المتجر', err.message || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchOto = useCallback(async () => {
    setOtoLoad('loading')
    try {
      const res = await SettingsService.getOtoSettings()
      if (res.success && res.data) {
        setOtoApiKey(res.data.apiKey ?? '')
        setOtoShippingAddress(res.data.shippingAddress ?? '')
      }
      setOtoLoad('success')
    } catch (err: any) {
      setOtoLoad('error')
      toast.error('فشل تحميل إعدادات OTO', err.message || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  useEffect(() => {
    fetchWallet()
    fetchTax()
    fetchStoreBrand()
    fetchOto()
  }, [fetchWallet, fetchTax, fetchStoreBrand, fetchOto])

  // ── Save handlers ──────────────────────────────────────────────────────────

  const handleSaveWallet = async () => {
    setIsSavingWallet(true)
    try {
      await SettingsService.updateWallet(walletEnabled)
      toast.success('تم حفظ إعدادات المحفظة بنجاح')
    } catch (err: any) {
      toast.error('فشل حفظ إعدادات المحفظة', err.message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingWallet(false)
    }
  }

  const handleSaveTax = async () => {
    setIsSavingTax(true)
    try {
      await SettingsService.updateTax({
        taxNumber: taxNumber || null,
        showInOrders,
        percentage: taxPercentage,
      })
      toast.success('تم حفظ إعدادات الضريبة بنجاح')
    } catch (err: any) {
      toast.error('فشل حفظ إعدادات الضريبة', err.message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingTax(false)
    }
  }

  const handleSaveBrand = async () => {
    setIsSavingBrand(true)
    try {
      await SettingsService.updateStoreBrand({
        name: storeName,
        email: storeEmail || null,
        phone: storePhone || null,
        metaDescription: storeMetaDesc || null,
      })
      toast.success('تم حفظ بيانات المتجر بنجاح')
    } catch (err: any) {
      toast.error('فشل حفظ بيانات المتجر', err.message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingBrand(false)
    }
  }

  const handleSaveOto = async () => {
    setIsSavingOto(true)
    try {
      await SettingsService.updateOto({
        apiKey: otoApiKey,
        shippingAddress: otoShippingAddress,
      })
      toast.success('تم حفظ إعدادات OTO بنجاح')
    } catch (err: any) {
      toast.error('فشل حفظ إعدادات OTO', err.message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingOto(false)
    }
  }

  // ── Section wrapper ────────────────────────────────────────────────────────
  function SectionLoader({ state }: { state: LoadState }) {
    if (state !== 'loading') return null
    return (
      <div className="flex h-16 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#1B2A8C]" />
      </div>
    )
  }

  function SectionError({ state, onRetry }: { state: LoadState; onRetry: () => void }) {
    if (state !== 'error') return null
    return (
      <div className="flex items-center gap-3 rounded-lg bg-red-50 border border-red-100 px-4 py-3">
        <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
        <p className="text-sm text-red-600 flex-1">فشل تحميل البيانات</p>
        <button
          onClick={onRetry}
          className="text-xs font-medium text-red-700 underline underline-offset-2"
        >
          إعادة المحاولة
        </button>
      </div>
    )
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="إعدادات النظام"
          breadcrumb="الرئيسية / الإعدادات / النظام"
          description="إدارة إعدادات المتجر والضريبة والمحفظة وتكامل OTO"
        />

        {/* ── Wallet Settings ─────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-[#1B2A8C]" />
              <h3 className="text-base font-semibold text-slate-900">نظام المحفظة</h3>
            </div>
            <Button
              size="sm"
              onClick={handleSaveWallet}
              disabled={isSavingWallet || walletLoad === 'loading'}
            >
              {isSavingWallet ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Save className="h-4 w-4 ms-2" />
              )}
              حفظ
            </Button>
          </div>

          <SectionError state={walletLoad} onRetry={fetchWallet} />
          <SectionLoader state={walletLoad} />

          {walletLoad !== 'loading' && walletLoad !== 'error' && (
            <div className="flex items-center justify-between rounded-lg border border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">تفعيل نظام رصيد العملاء</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  السماح للعملاء بالدفع جزئياً أو كلياً من رصيدهم
                </p>
              </div>
              <Switch checked={walletEnabled} onCheckedChange={setWalletEnabled} />
            </div>
          )}
        </div>

        {/* ── Tax Settings ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-[#1B2A8C]" />
              <h3 className="text-base font-semibold text-slate-900">إعدادات الضريبة</h3>
            </div>
            <Button
              size="sm"
              onClick={handleSaveTax}
              disabled={isSavingTax || taxLoad === 'loading'}
            >
              {isSavingTax ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Save className="h-4 w-4 ms-2" />
              )}
              حفظ
            </Button>
          </div>

          <SectionError state={taxLoad} onRetry={fetchTax} />
          <SectionLoader state={taxLoad} />

          {taxLoad !== 'loading' && taxLoad !== 'error' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tax-number" className="text-sm text-slate-700">
                    الرقم الضريبي
                  </Label>
                  <Input
                    id="tax-number"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="300xxxxxxxxx"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tax-percentage" className="text-sm text-slate-700">
                    نسبة الضريبة (%)
                  </Label>
                  <Input
                    id="tax-percentage"
                    type="number"
                    min={0}
                    max={100}
                    value={taxPercentage}
                    onChange={(e) => setTaxPercentage(Number(e.target.value))}
                    dir="ltr"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-800">إظهار الضريبة في الفواتير</p>
                  <p className="text-xs text-slate-500 mt-0.5">تفصيل الضريبة بشكل منفصل في كل طلب</p>
                </div>
                <Switch checked={showInOrders} onCheckedChange={setShowInOrders} />
              </div>
            </div>
          )}
        </div>

        {/* ── Store Brand Settings ──────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Store className="h-5 w-5 text-[#1B2A8C]" />
              <h3 className="text-base font-semibold text-slate-900">بيانات المتجر</h3>
            </div>
            <Button
              size="sm"
              onClick={handleSaveBrand}
              disabled={isSavingBrand || brandLoad === 'loading'}
            >
              {isSavingBrand ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Save className="h-4 w-4 ms-2" />
              )}
              حفظ
            </Button>
          </div>

          <SectionError state={brandLoad} onRetry={fetchStoreBrand} />
          <SectionLoader state={brandLoad} />

          {brandLoad !== 'loading' && brandLoad !== 'error' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="store-name" className="text-sm text-slate-700">اسم المتجر</Label>
                <Input
                  id="store-name"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="الجوري"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="store-email" className="text-sm text-slate-700">
                  البريد الإلكتروني
                </Label>
                <Input
                  id="store-email"
                  type="email"
                  value={storeEmail}
                  onChange={(e) => setStoreEmail(e.target.value)}
                  placeholder="info@store.com"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="store-phone" className="text-sm text-slate-700">رقم الهاتف</Label>
                <Input
                  id="store-phone"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  placeholder="+966 5x xxx xxxx"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="store-meta" className="text-sm text-slate-700">
                  وصف SEO (meta description)
                </Label>
                <Input
                  id="store-meta"
                  value={storeMetaDesc}
                  onChange={(e) => setStoreMetaDesc(e.target.value)}
                  placeholder="وصف قصير للمتجر يظهر في نتائج البحث..."
                />
              </div>
            </div>
          )}
        </div>

        {/* ── OTO Integration ───────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#1B2A8C]" />
              <h3 className="text-base font-semibold text-slate-900">تكامل OTO للشحن</h3>
            </div>
            <Button
              size="sm"
              onClick={handleSaveOto}
              disabled={isSavingOto || otoLoad === 'loading'}
            >
              {isSavingOto ? (
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
              ) : (
                <Save className="h-4 w-4 ms-2" />
              )}
              حفظ
            </Button>
          </div>

          <SectionError state={otoLoad} onRetry={fetchOto} />
          <SectionLoader state={otoLoad} />

          {otoLoad !== 'loading' && otoLoad !== 'error' && (
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="oto-api-key" className="text-sm text-slate-700">
                  OTO API Key
                </Label>
                <Input
                  id="oto-api-key"
                  value={otoApiKey}
                  onChange={(e) => setOtoApiKey(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  dir="ltr"
                  type="password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="oto-address" className="text-sm text-slate-700">
                  عنوان الشحن الافتراضي
                </Label>
                <Input
                  id="oto-address"
                  value={otoShippingAddress}
                  onChange={(e) => setOtoShippingAddress(e.target.value)}
                  placeholder="المملكة العربية السعودية، الرياض..."
                />
              </div>
            </div>
          )}
        </div>

        {/* ── Roles & Permissions (static UI) ──────────────────────────────── */}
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
                    <td className="py-4">
                      {row.manager ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-red-500" />
                      )}
                    </td>
                    <td className="py-4">
                      {row.editor ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-red-500" />
                      )}
                    </td>
                    <td className="py-4">
                      {row.support ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-red-500" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Payment Methods & Shipping Zones: Backend note ───────────────── */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-amber-800">
              طرق الدفع ومناطق الشحن — غير متوفرة
            </p>
            <p className="text-xs text-amber-700 leading-relaxed">
              لا تتوفر نقاط نهاية API لإدارة طرق الدفع أو مناطق الشحن حالياً في الخادم. طرق الدفع
              مُعرَّفة مسبقاً (seeded) في قاعدة البيانات ولا تقبل تعديلاً من الواجهة. يُرجى
              التواصل مع الفريق التقني لإضافة هذه الميزة.
            </p>
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
