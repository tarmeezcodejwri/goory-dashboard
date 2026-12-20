import {
  LayoutDashboard, ShoppingCart, Package, Users,
  Ticket, Star, DollarSign, BarChart3,
  AlignJustify, Inbox, Settings, Bell,
  Image, FileText, FolderHeart, Megaphone,
  Monitor, Shield, MapPin, Undo2,
  Layers, RadioTower, LayoutList, CreditCard, ListOrdered,
} from 'lucide-react'

export interface SidebarLink {
  href: string
  label: string
  icon: React.ElementType
  badge?: number
}

export interface SidebarSection {
  title?: string
  links: SidebarLink[]
}

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    title: 'الرئيسية',
    links: [
      { href: '/', label: 'لوحة التحكم', icon: LayoutDashboard, badge: 5 },
    ],
  },
  {
    links: [
      { href: '/orders', label: 'الطلبات', icon: ShoppingCart },
      { href: '/sim-queue', label: 'انتظار الشرائح', icon: ListOrdered },
      { href: '/returns', label: 'طلبات الإرجاع', icon: Undo2 },
      { href: '/products', label: 'المنتجات', icon: Package },
      { href: '/collections', label: 'المجموعات', icon: Layers },
      { href: '/carriers', label: 'شركات الاتصالات', icon: RadioTower },
      { href: '/contact', label: 'تواصل معنا', icon: Inbox },
      { href: '/customers', label: 'العملاء', icon: Users },
      
    ],
  },
  {
    title: 'المحتوى',
    links: [
      { href: '/settings/sidebar', label: 'القائمة الجانبية', icon: AlignJustify },
      { href: '/settings/pages', label: 'الصفحات الثابتة', icon: FileText },
      { href: '/settings/home-sections', label: 'أقسام الصفحة الرئيسية', icon: LayoutList },
      { href: '/settings/banners', label: 'التحكم بالبنرات', icon: Image },
      { href: '/settings/popups', label: 'النوافذ المنبثقة', icon: Megaphone },
      { href: '/settings/branches', label: 'الفروع', icon: MapPin },
    ],
  },
  {
    title: 'التسويق',
    links: [
      { href: '/coupons', label: 'كوبونات الخصم', icon: Ticket },
      { href: '/reviews', label: 'التقييمات', icon: Star },
    ],
  },
  {
    title: 'النظام',
    links: [
      { href: '/settings/system', label: 'الإعدادات', icon: Settings },
      { href: '/settings/payment-methods', label: 'طرق الدفع', icon: CreditCard },
      { href: '/settings/users', label: 'مستخدمو لوحة التحكم', icon: Users },
      { href: '/settings/notifications', label: 'الإشعارات', icon: Bell },
      { href: '/finance', label: 'الفواتير', icon: DollarSign },
      { href: '/reports', label: 'التقارير', icon: BarChart3 },
      
      // { href: '/settings/progress', label: 'النظام', icon: Shield },
    ],
  },
]

// Keep flat list for backward compatibility (used in sidebar settings page)
export const SIDEBAR_LINKS = SIDEBAR_SECTIONS.flatMap((s) => s.links)

export const BANNER_PLACEMENTS: Record<string, string> = {
  home_slider: 'السلايدر أعلى الرئيسية',
  home_middle: 'منتصف الرئيسية',
}

export const ORDER_STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending:    { label: 'معلق',         className: 'bg-amber-50 text-amber-700' },
  processing: { label: 'قيد التنفيذ', className: 'bg-sky-50 text-sky-700' },
  shipped:    { label: 'تم الشحن',    className: 'bg-violet-50 text-violet-700' },
  delivered:  { label: 'مُسلَّم',      className: 'bg-emerald-50 text-emerald-700' },
  cancelled:  { label: 'ملغي',         className: 'bg-red-50 text-red-700' },
}

export const PAYMENT_STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending:  { label: 'معلق',   className: 'bg-slate-100 text-slate-600' },
  paid:     { label: 'مدفوع',  className: 'bg-emerald-50 text-emerald-700' },
  failed:   { label: 'فشل',   className: 'bg-red-50 text-red-700' },
  refunded: { label: 'مسترد', className: 'bg-amber-50 text-amber-700' },
}

export const CUSTOMER_STATUS_MAP: Record<string, { label: string; className: string }> = {
  active:   { label: 'نشط',      className: 'bg-emerald-50 text-emerald-700' },
  inactive: { label: 'غير نشط', className: 'bg-slate-100 text-slate-500' },
  blocked:  { label: 'محظور',   className: 'bg-red-50 text-red-700' },
}

export const COUPON_STATUS_MAP: Record<string, { label: string; className: string }> = {
  active:   { label: 'نشط',    className: 'bg-emerald-50 text-emerald-700' },
  inactive: { label: 'غير نشط', className: 'bg-slate-100 text-slate-500' },
  expired:  { label: 'منتهي',  className: 'bg-red-50 text-red-700' },
}

export const PRODUCT_STATUS_MAP: Record<string, { label: string; className: string }> = {
  active:   { label: 'نشط',      className: 'bg-emerald-50 text-emerald-700' },
  inactive: { label: 'غير نشط', className: 'bg-slate-100 text-slate-500' },
}

export const INVOICE_STATUS_MAP: Record<string, { label: string; className: string }> = {
  draft:     { label: 'مسودة',    className: 'bg-slate-100 text-slate-600' },
  sent:      { label: 'مرسلة',   className: 'bg-blue-50 text-blue-700' },
  paid:      { label: 'مدفوعة',  className: 'bg-emerald-50 text-emerald-700' },
  overdue:   { label: 'متأخرة',  className: 'bg-red-50 text-red-700' },
  cancelled: { label: 'ملغاة',   className: 'bg-slate-100 text-slate-500' },
}

export const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
]
