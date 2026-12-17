'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/layout/page-header'
import { Switch } from '@/components/ui/switch'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  Save,
  DollarSign,
  Truck,
  Wallet,
  Check,
  X,
  Loader2,
  AlertTriangle,
  Info,
  Store,
  Landmark,
} from 'lucide-react'
import { SettingsService } from '@/lib/api-services'
import { ApiError } from '@/lib/api-client'
import { ShippingSettings } from './shipping-settings'
import { SimSettings } from './sim-settings'

// Sub-section loading/error state
type LoadState = 'idle' | 'loading' | 'error' | 'success'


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

export default function SystemSettingsPage() {
  const { toast } = useToast()

  // Wallet settings
  const [walletEnabled, setWalletEnabled] = useState(false)
  const [walletLoad, setWalletLoad] = useState<LoadState>('loading')
  const [isSavingWallet, setIsSavingWallet] = useState(false)

  // Tax settings
  const [taxNumber, setTaxNumber] = useState('')
  const [taxPercentage, setTaxPercentage] = useState<number>(15)
  const [showInOrders, setShowInOrders] = useState(true)
  const [taxLoad, setTaxLoad] = useState<LoadState>('loading')
  const [isSavingTax, setIsSavingTax] = useState(false)

  // Store brand settings
  const [storeName, setStoreName] = useState('')
  const [storeEmail, setStoreEmail] = useState('')
  const [storePhone, setStorePhone] = useState('')
  const [storeMetaDesc, setStoreMetaDesc] = useState('')
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [isDraggingLogo, setIsDraggingLogo] = useState(false)
  const [brandLoad, setBrandLoad] = useState<LoadState>('loading')
  const [isSavingBrand, setIsSavingBrand] = useState(false)

  // OTO integration settings
  const [otoApiKey, setOtoApiKey] = useState('')
  const [otoSecret, setOtoSecret] = useState('')
  const [otoHasKey, setOtoHasKey] = useState(false)
  const [otoHasSecret, setOtoHasSecret] = useState(false)
  const [otoPickup, setOtoPickup] = useState('')
  const [otoDirect, setOtoDirect] = useState(false)
  const [otoShippingAddress, setOtoShippingAddress] = useState('')
  const [otoLoad, setOtoLoad] = useState<LoadState>('loading')
  const [isSavingOto, setIsSavingOto] = useState(false)

  // Bank transfer account shown to customers who pay by "تحويل بنكي"
  const [bankName, setBankName] = useState('')
  const [bankAccountHolder, setBankAccountHolder] = useState('')
  const [bankIban, setBankIban] = useState('')
  const [bankLoad, setBankLoad] = useState<LoadState>('loading')
  const [isSavingBank, setIsSavingBank] = useState(false)

  // ── Fetch functions ─────────────────────────────────────────────────────────

  const fetchWallet = useCallback(async () => {
    try {
      const res = await SettingsService.getWalletSettings()
      if (res.success && res.data) {
        setWalletEnabled(res.data.isActive ?? false)
      }
      setWalletLoad('success')
    } catch (err) {
      setWalletLoad('error')
      toast.error('فشل تحميل إعدادات المحفظة', (err instanceof Error && err.message) || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchTax = useCallback(async () => {
    try {
      const res = await SettingsService.getTaxSettings()
      if (res.success && res.data) {
        setTaxNumber(res.data.taxNumber ?? '')
        setTaxPercentage(res.data.percentage ?? 15)
        setShowInOrders(res.data.showInOrders ?? true)
      }
      setTaxLoad('success')
    } catch (err) {
      setTaxLoad('error')
      toast.error('فشل تحميل إعدادات الضريبة', (err instanceof Error && err.message) || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchStoreBrand = useCallback(async () => {
    try {
      const res = await SettingsService.getStoreBrandSettings()
      if (res.success && res.data) {
        setStoreName(res.data.name ?? '')
        setStoreEmail(res.data.email ?? '')
        setStorePhone(res.data.phone || '+966 56 909 9487')
        setStoreMetaDesc(res.data.metaDescription ?? '')
        // API returns logo_url which camelCase-converts to logoUrl
        setCurrentLogoUrl(res.data.logoUrl ?? null)
      }
      setBrandLoad('success')
    } catch (err) {
      setBrandLoad('error')
      toast.error('فشل تحميل بيانات المتجر', (err instanceof Error && err.message) || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchOto = useCallback(async () => {
    try {
      const res = await SettingsService.getOtoSettings()
      if (res.success && res.data) {
        setOtoHasKey(res.data.hasApiKey)
        setOtoHasSecret(res.data.hasWebhookSecret)
        setOtoPickup(res.data.pickupLocationCode ?? '')
        setOtoDirect(res.data.createShipment ?? false)
        setOtoShippingAddress(res.data.shippingAddress ?? '')
      }
      setOtoLoad('success')
    } catch (err) {
      setOtoLoad('error')
      toast.error('فشل تحميل إعدادات OTO', (err instanceof Error && err.message) || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  const fetchBankTransfer = useCallback(async () => {
    try {
      const res = await SettingsService.getBankTransferSettings()
      if (res.success && res.data) {
        setBankName(res.data.bankName ?? '')
        setBankAccountHolder(res.data.accountHolder ?? '')
        setBankIban(res.data.iban ?? '')
      }
      setBankLoad('success')
    } catch (err) {
      setBankLoad('error')
      toast.error('فشل تحميل بيانات التحويل البنكي', (err instanceof Error && err.message) || 'تحقق من الاتصال بالخادم')
    }
  }, [toast])

  useEffect(() => {
    // Skip the first mount if React immediately discards it.
    let active = true
    queueMicrotask(() => {
      if (!active) return
      void fetchWallet()
      void fetchTax()
      void fetchStoreBrand()
      void fetchOto()
      void fetchBankTransfer()
    })
    return () => { active = false }
  }, [fetchWallet, fetchTax, fetchStoreBrand, fetchOto, fetchBankTransfer])

  // ── Logo file helpers ───────────────────────────────────────────────────────

  const applyLogoFile = (file: File) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      toast.error('نوع الملف غير مدعوم', 'يُسمح فقط بـ JPG / PNG / WebP')
      return
    }
    setLogoFile(file)
    const reader = new FileReader()
    reader.onload = (e) => setLogoPreview(e.target?.result as string)
    reader.readAsDataURL(file)
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) applyLogoFile(file)
    // reset input so the same file can be re-picked
    e.target.value = ''
  }

  const handleLogoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDraggingLogo(false)
    const file = e.dataTransfer.files?.[0]
    if (file) applyLogoFile(file)
  }

  const clearLogoSelection = () => {
    setLogoFile(null)
    setLogoPreview(null)
  }

  // ── Save handlers ───────────────────────────────────────────────────────────

  const handleSaveWallet = async () => {
    setIsSavingWallet(true)
    try {
      await SettingsService.updateWallet(walletEnabled)
      toast.success('تم حفظ إعدادات المحفظة بنجاح')
    } catch (err) {
      toast.error('فشل حفظ إعدادات المحفظة', (err instanceof Error && err.message) || 'يرجى المحاولة مرة أخرى')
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
    } catch (err) {
      toast.error('فشل حفظ إعدادات الضريبة', (err instanceof Error && err.message) || 'يرجى المحاولة مرة أخرى')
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
        phone: storePhone.trim() || null,
        metaDescription: storeMetaDesc || null,
        // Only include logo when a new file is selected
        ...(logoFile ? { logo: logoFile } : {}),
      })
      toast.success('تم حفظ بيانات المتجر بنجاح')
      if (logoFile) clearLogoSelection()
      await fetchStoreBrand()
    } catch (err) {
      toast.error('فشل حفظ بيانات المتجر', (err instanceof Error && err.message) || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingBrand(false)
    }
  }

  const handleSaveOto = async () => {
    setIsSavingOto(true)
    try {
      const res = await SettingsService.updateOto({
        apiKey: otoApiKey.trim() || undefined,
        webhookSecret: otoSecret.trim() || undefined,
        shippingAddress: otoShippingAddress.trim(),
        createShipment: otoDirect,
        pickupLocationCode: otoPickup.trim() || null,
      })
      if (!res.success || !res.data) throw new Error('تعذّر تأكيد الحفظ')
      setOtoApiKey('')
      setOtoSecret('')
      setOtoHasKey(res.data.hasApiKey)
      setOtoHasSecret(res.data.hasWebhookSecret)
      toast.success('تم حفظ إعدادات OTO بنجاح')
    } catch (err) {
      toast.error('فشل حفظ إعدادات OTO', (err instanceof Error && err.message) || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingOto(false)
    }
  }

  const handleSaveBank = async () => {
    setIsSavingBank(true)
    try {
      await SettingsService.updateBankTransfer({
        bankName: bankName.trim() || null,
        accountHolder: bankAccountHolder.trim() || null,
        iban: bankIban.trim() || null,
      })
      toast.success('تم حفظ بيانات التحويل البنكي بنجاح')
      // Reload to show the IBAN as the server stored it (spaces removed, upper-case)
      fetchBankTransfer()
    } catch (err) {
      // Show the backend's Arabic field message (e.g. an invalid IBAN) over the generic one
      const fieldError = err instanceof ApiError ? Object.values(err.errors ?? {}).flat()[0] : undefined
      const message = err instanceof Error ? err.message : undefined
      toast.error('فشل حفظ بيانات التحويل البنكي', fieldError || message || 'يرجى المحاولة مرة أخرى')
    } finally {
      setIsSavingBank(false)
    }
  }

  // New preview takes priority over the stored server URL
  const logoDisplaySrc = logoPreview ?? currentLogoUrl

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="إعدادات النظام"
          breadcrumb="الرئيسية / الإعدادات / النظام"
          description="إدارة إعدادات المتجر والضريبة والمحفظة والشحن والتحويل البنكي"
        />

        {/* ── Wallet ─────────────────────────────────────────────────────────── */}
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
              {isSavingWallet
                ? <Loader2 className="h-4 w-4 animate-spin ms-2" />
                : <Save className="h-4 w-4 ms-2" />}
              حفظ
            </Button>
          </div>

          <SectionError state={walletLoad} onRetry={() => { setWalletLoad('loading'); void fetchWallet() }} />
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

        {/* ── Tax ────────────────────────────────────────────────────────────── */}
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
              {isSavingTax
                ? <Loader2 className="h-4 w-4 animate-spin ms-2" />
                : <Save className="h-4 w-4 ms-2" />}
              حفظ
            </Button>
          </div>

          <SectionError state={taxLoad} onRetry={() => { setTaxLoad('loading'); void fetchTax() }} />
          <SectionLoader state={taxLoad} />

          {taxLoad !== 'loading' && taxLoad !== 'error' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tax-number" className="text-sm text-slate-700">الرقم الضريبي</Label>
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

        {/* ── Store Brand ─────────────────────────────────────────────────────── */}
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
              {isSavingBrand
                ? <Loader2 className="h-4 w-4 animate-spin ms-2" />
                : <Save className="h-4 w-4 ms-2" />}
              حفظ
            </Button>
          </div>

          <SectionError state={brandLoad} onRetry={() => { setBrandLoad('loading'); void fetchStoreBrand() }} />
          <SectionLoader state={brandLoad} />

          {brandLoad !== 'loading' && brandLoad !== 'error' && (
            <div className="space-y-5">

              {/* Logo upload */}
              <div className="space-y-2">
                <Label className="text-sm text-slate-700">شعار المتجر (اختياري)</Label>
                <div className="flex flex-col sm:flex-row gap-4 items-start">

                  {/* Thumbnail */}
                  <div className="shrink-0">
                    {logoDisplaySrc ? (
                      <div className="relative w-24 h-24 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={logoDisplaySrc}
                          alt="شعار المتجر"
                          className="w-full h-full object-contain p-1"
                        />
                        {/* Cancel new-file badge */}
                        {logoPreview && (
                          <>
                            <button
                              onClick={clearLogoSelection}
                              title="إلغاء الاختيار"
                              className="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-3 w-3" />
                            </button>
                            <span className="absolute bottom-0 inset-x-0 text-center text-[10px] bg-[#1B2A8C]/80 text-white py-0.5">
                              جديد
                            </span>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center">
                        <Store className="h-8 w-8 text-slate-300" />
                      </div>
                    )}
                  </div>

                  {/* Drop zone */}
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDraggingLogo(true) }}
                    onDragLeave={() => setIsDraggingLogo(false)}
                    onDrop={handleLogoDrop}
                    onClick={() => document.getElementById('logo-file-input')?.click()}
                    className={[
                      'flex-1 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors cursor-pointer min-h-[96px]',
                      isDraggingLogo
                        ? 'border-[#1B2A8C] bg-[#1B2A8C]/5'
                        : 'border-slate-200 hover:border-[#1B2A8C]/50 hover:bg-slate-50',
                    ].join(' ')}
                  >
                    <input
                      id="logo-file-input"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={handleLogoChange}
                    />
                    <p className="text-sm text-slate-500">
                      {logoFile
                        ? (
                          <span className="font-medium text-[#1B2A8C]">{logoFile.name}</span>
                        )
                        : (
                          <>
                            اسحب صورة هنا أو{' '}
                            <span className="font-medium text-[#1B2A8C] underline underline-offset-2">
                              اختر ملفاً
                            </span>
                          </>
                        )}
                    </p>
                    <p className="text-xs text-slate-400">JPG &middot; PNG &middot; WebP</p>
                  </div>
                </div>
              </div>

              {/* Text fields */}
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
                  <Label htmlFor="store-email" className="text-sm text-slate-700">البريد الإلكتروني</Label>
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
                  <Label htmlFor="store-phone" className="text-sm text-slate-700">رقم خدمة العملاء في المتجر</Label>
                  <Input
                    id="store-phone"
                    value={storePhone}
                    onChange={(e) => setStorePhone(e.target.value)}
                    type="tel"
                    placeholder="+966 56 909 9487"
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
            </div>
          )}
        </div>

        <ShippingSettings />

        <SimSettings />

        {/* ── OTO ────────────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#1B2A8C]" />
              <h3 className="text-base font-semibold text-slate-900">تكامل OTO للشحن</h3>
            </div>
            <Button
              size="sm"
              onClick={handleSaveOto}
              disabled={isSavingOto || otoLoad !== 'success' || (!otoHasKey && !otoApiKey.trim()) || !otoShippingAddress.trim() || (otoDirect && !otoPickup.trim())}
            >
              {isSavingOto
                ? <Loader2 className="h-4 w-4 animate-spin ms-2" />
                : <Save className="h-4 w-4 ms-2" />}
              حفظ
            </Button>
          </div>

          <SectionError state={otoLoad} onRetry={() => { setOtoLoad('loading'); void fetchOto() }} />
          <SectionLoader state={otoLoad} />

          {otoLoad !== 'loading' && otoLoad !== 'error' && (
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="oto-api-key" className="text-sm text-slate-700">رمز التحديث من OTO</Label>
                <Input
                  id="oto-api-key"
                  value={otoApiKey}
                  onChange={(e) => setOtoApiKey(e.target.value)}
                  placeholder={otoHasKey ? 'محفوظ، اتركه فارغًا للاحتفاظ به' : 'Refresh Token'}
                  autoComplete="new-password"
                  dir="ltr"
                  type="password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="oto-secret">مفتاح توقيع إشعارات OTO</Label>
                <Input id="oto-secret" type="password" dir="ltr" autoComplete="new-password"
                  placeholder={otoHasSecret ? 'محفوظ، اتركه فارغًا للاحتفاظ به' : 'Webhook secret'}
                  value={otoSecret} onChange={(event) => setOtoSecret(event.target.value)} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label htmlFor="oto-direct">طلب إنشاء شحنة تلقائيًا مع الطلب</Label>
                  <p className="mt-1 text-sm text-slate-600">فعّل الخيار فقط إذا لم تكن هناك قاعدة شحن تلقائية في حساب OTO.</p>
                </div>
                <Switch id="oto-direct" checked={otoDirect} onCheckedChange={setOtoDirect} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="oto-pickup">رمز موقع الاستلام في OTO</Label>
                <Input id="oto-pickup" value={otoPickup} dir="ltr" maxLength={100} required={otoDirect}
                  onChange={(event) => setOtoPickup(event.target.value)} />
                {otoDirect && !otoPickup.trim() && <p className="text-sm text-red-600">أدخل رمز الموقع لتفعيل الشحن التلقائي.</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="oto-address" className="text-sm text-slate-700">عنوان الشحن الافتراضي</Label>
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

        {/* ── Bank transfer ──────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-[#1B2A8C]" />
              <h3 className="text-base font-semibold text-slate-900">بيانات التحويل البنكي</h3>
            </div>
            <Button
              size="sm"
              onClick={handleSaveBank}
              disabled={isSavingBank || bankLoad === 'loading'}
            >
              {isSavingBank
                ? <Loader2 className="h-4 w-4 animate-spin ms-2" />
                : <Save className="h-4 w-4 ms-2" />}
              حفظ
            </Button>
          </div>

          <SectionError state={bankLoad} onRetry={() => { setBankLoad('loading'); void fetchBankTransfer() }} />
          <SectionLoader state={bankLoad} />

          {bankLoad !== 'loading' && bankLoad !== 'error' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                تظهر هذه البيانات للعميل عند اختيار الدفع بالتحويل البنكي وفي صفحة الطلب. إذا تُرك رقم الآيبان
                فارغاً فلن تظهر أي بيانات حساب للعميل.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="bank-name" className="text-sm text-slate-700">اسم البنك</Label>
                  <Input
                    id="bank-name"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="مصرف الراجحي"
                    maxLength={100}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bank-holder" className="text-sm text-slate-700">اسم صاحب الحساب</Label>
                  <Input
                    id="bank-holder"
                    value={bankAccountHolder}
                    onChange={(e) => setBankAccountHolder(e.target.value)}
                    placeholder="مؤسسة متجر الجوري للاتصالات"
                    maxLength={150}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="bank-iban" className="text-sm text-slate-700">رقم الآيبان (IBAN)</Label>
                  <Input
                    id="bank-iban"
                    value={bankIban}
                    onChange={(e) => setBankIban(e.target.value)}
                    placeholder="SA00 0000 0000 0000 0000 0000"
                    dir="ltr"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <p className="text-xs text-slate-400">يبدأ بـ SA ويتكون من 24 خانة</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Roles & Permissions ───────────────────────────────────────────── */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">الأدوار والصلاحيات</h3>
              <p className="text-sm text-slate-500">إدارة الوصول لكل وحدة</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/settings/users" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
                إدارة المستخدمين
              </Link>
              <Link href="/settings/users/new" className={buttonVariants({ size: 'sm' })}>
                إضافة مستخدم
              </Link>
            </div>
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
                  { unit: 'لوحة التحكم',     manager: true,  editor: true,  support: true  },
                  { unit: 'الطلبات',          manager: true,  editor: true,  support: true  },
                  { unit: 'المنتجات',         manager: true,  editor: true,  support: true  },
                  { unit: 'العملاء',          manager: true,  editor: true,  support: true  },
                  { unit: 'التحكم بالتطبيق', manager: true,  editor: false, support: false },
                  { unit: 'التسويق / الكوبونات', manager: true, editor: true, support: false },
                  { unit: 'المالية', manager: true, editor: false, support: false },
                  { unit: 'إدارة المستخدمين', manager: true, editor: false, support: false },
                ].map((row) => (
                  <tr key={row.unit} className="text-right">
                    <td className="py-4 pr-4 font-medium text-slate-800">{row.unit}</td>
                    <td className="py-4">
                      {row.manager
                        ? <Check className="mx-auto h-4 w-4 text-emerald-600" />
                        : <X className="mx-auto h-4 w-4 text-red-500" />}
                    </td>
                    <td className="py-4">
                      {row.editor
                        ? <Check className="mx-auto h-4 w-4 text-emerald-600" />
                        : <X className="mx-auto h-4 w-4 text-red-500" />}
                    </td>
                    <td className="py-4">
                      {row.support
                        ? <Check className="mx-auto h-4 w-4 text-emerald-600" />
                        : <X className="mx-auto h-4 w-4 text-red-500" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-slate-500">يمكن للدعم عرض المنتجات. تعديل المنتجات متاح للمدير والمحرر.</p>
        </div>

        <div className="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-4 sm:px-5">
          <Info className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-blue-950">
              طرق الدفع في المتجر
            </p>
            <p className="text-xs leading-relaxed text-blue-900">
              يمكن تعديل أسماء طرق الدفع وأيقوناتها وإيقافها من <Link href="/settings/payment-methods" className="font-medium underline underline-offset-2">صفحة طرق الدفع</Link>. بيانات حساب التحويل البنكي تُدار من القسم المخصص لها أعلاه.
            </p>
          </div>
        </div>

      </div>
    </DashboardShell>
  )
}
