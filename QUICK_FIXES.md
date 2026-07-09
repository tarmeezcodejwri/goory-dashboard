# QUICK_FIXES.md — Instant Error Solutions
# عند مواجهة أي خطأ، ابحث عنه هنا أولاً
# =====================================================

## 🔴 TypeScript Errors

### Error: Type 'any' is not assignable
```
❌ Problem: const data: any = {}
✅ Fix: Define a proper interface in src/types/index.ts and use it
```

### Error: Cannot find module '@/components/...'
```
❌ Problem: Wrong import path
✅ Fix: Check src/ directory structure. Path should be @/components/layout/sidebar
```

### Error: Property does not exist on type
```
❌ Problem: Accessing a property not in the interface
✅ Fix: Add the property to the interface in src/types/index.ts
```

### Error: Object is possibly undefined
```
✅ Fix: Use optional chaining: item?.property ?? 'default'
```

---

## 🔴 RTL Issues

### Issue: Sidebar appears on LEFT instead of RIGHT
```
❌ Wrong:  className="fixed left-0 top-0"
✅ Fix:    className="fixed right-0 top-0"

❌ Wrong:  main has padding-left
✅ Fix:    main has className="lg:pr-[280px]"
```

### Issue: Content overflows sidebar
```
✅ Fix: Check layout.tsx main element has:
className="lg:pr-[280px] pt-16 min-h-screen bg-[#f1f5f9] p-4 md:p-6 lg:p-8"
```

### Issue: Physical margin/padding breaks RTL
```
❌ Wrong:  className="pl-4 pr-6 ml-2 mr-4"
✅ Fix:    className="ps-4 pe-6 ms-2 me-4"
```

### Issue: Chevron icon pointing wrong direction
```
✅ Fix: Add rtl:rotate-180 to directional icons:
<ChevronLeft className="h-4 w-4 rtl:rotate-180" />
```

### Issue: Modal content appears LTR
```
✅ Fix: Add dir="rtl" to DialogContent:
<DialogContent className="max-w-lg" dir="rtl">
```

### Issue: Dialog footer buttons in wrong order
```
✅ Fix: Use flex-row-reverse on DialogFooter:
<DialogFooter className="flex gap-2 flex-row-reverse pt-2">
```

---

## 🔴 shadcn/ui Issues

### Error: Module not found '@/components/ui/...'
```
✅ Fix: Run: npx shadcn@latest add [component-name]
Example: npx shadcn@latest add dialog
```

### Error: Form component not working
```
✅ Fix: Run: npx shadcn@latest add form
Ensure you have react-hook-form + @hookform/resolvers installed
```

### Issue: Toast not showing
```
✅ Fix 1: Make sure <Toaster /> is in app/layout.tsx
✅ Fix 2: Import useToast from '@/hooks/use-toast' not directly from shadcn
✅ Fix 3: Run: npx shadcn@latest add toast
```

### Issue: Select not showing options in RTL
```
✅ Fix: Wrap SelectContent with dir="rtl":
<SelectContent dir="rtl">
  <SelectItem value="x">خيار</SelectItem>
</SelectContent>
```

---

## 🔴 TanStack Table Issues

### Error: Table not sorting
```
✅ Fix: Add getSortedRowModel() to useReactTable options:
const table = useReactTable({
  ...
  getSortedRowModel: getSortedRowModel(),
  state: { sorting },
  onSortingChange: setSorting,
})
```

### Issue: Table horizontal overflow on mobile
```
✅ Fix: Wrap table in:
<div className="overflow-x-auto">
  <table className="min-w-[700px] w-full">
```

### Issue: Empty state not showing
```
✅ Fix: Check tbody — add this after rows:
{table.getRowModel().rows.length === 0 && (
  <tr>
    <td colSpan={columns.length} className="py-12 text-center text-slate-400">
      <InboxIcon className="mx-auto mb-3 h-10 w-10 opacity-40" />
      <p className="text-sm">لا توجد بيانات للعرض</p>
    </td>
  </tr>
)}
```

---

## 🔴 Form Issues

### Issue: Form resets on modal close but values persist on reopen
```
✅ Fix: Call form.reset() in onOpenChange handler:
onOpenChange={(open) => {
  if (!open) form.reset()
  setOpen(open)
}}
```

### Issue: Number input returns string instead of number
```
✅ Fix: Use valueAsNumber in register:
<Input type="number" {...form.register('price', { valueAsNumber: true })} />
```

### Issue: Validation messages not showing
```
✅ Fix: Make sure <FormMessage /> is inside <FormItem>:
<FormItem>
  <FormLabel>...</FormLabel>
  <FormControl><Input {...field} /></FormControl>
  <FormMessage />   ← must be here
</FormItem>
```

---

## 🔴 Recharts Issues

### Issue: Chart not responsive
```
✅ Fix: Wrap in ResponsiveContainer:
<ResponsiveContainer width="100%" height={300}>
  <BarChart data={data}>...</BarChart>
</ResponsiveContainer>
```

### Issue: Tooltip showing English labels
```
✅ Fix: Custom formatter:
<Tooltip
  formatter={(value: number) => [formatCurrency(value), 'المبيعات']}
  labelFormatter={(label) => `شهر: ${label}`}
/>
```

---

## 🔴 Next.js Issues

### Error: useRouter/usePathname in Server Component
```
✅ Fix: Add 'use client' at top of file
```

### Error: Image with external src not loading
```
✅ Fix: Add domain to next.config.js:
images: {
  remotePatterns: [{ hostname: 'placehold.co' }, { hostname: '...' }]
}
```

### Error: "hydration mismatch"
```
✅ Fix: Usually caused by date formatting. Use:
const [mounted, setMounted] = useState(false)
useEffect(() => setMounted(true), [])
if (!mounted) return null
```

---

## 🔴 Styling Issues

### Issue: IBM Plex Sans Arabic not loading
```
✅ Fix in layout.tsx:
import { IBM_Plex_Sans_Arabic } from 'next/font/google'

const ibmPlex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-arabic',
})

// Add to <html>:
<html className={ibmPlex.variable}>
```

### Issue: Tailwind custom colors not working
```
✅ Fix: Check tailwind.config.ts — colors must be in theme.extend.colors
✅ Also verify: content paths include 'src/**/*.{ts,tsx}'
```

### Issue: CSS variables not applied
```
✅ Fix: Verify globals.css has :root { --color-primary: ... }
And that tailwind.config.ts references them: primary: 'hsl(var(--primary))'
```

---

## 💡 QUICK ARABIC TEXT REFERENCE

### If you need any Arabic text instantly:
```
Save → حفظ
Cancel → إلغاء  
Delete → حذف
Edit → تعديل
Add → إضافة
View → عرض
Search → بحث
Filter → تصفية
Export → تصدير
Print → طباعة
Close → إغلاق
Loading → جارٍ التحميل...
Saving → جارٍ الحفظ...
Deleting → جارٍ الحذف...
Success → تم بنجاح
Error → حدث خطأ
Confirm → تأكيد
Required → مطلوب
Optional → اختياري
No data → لا توجد بيانات
```

---

## 🚀 PERFORMANCE QUICK WINS

```tsx
// 1. Lazy load modals (they're heavy)
const OrderModal = dynamic(() => import('@/components/modals/order-modal'), {
  loading: () => null,
})

// 2. Memo for expensive table renders
export const DataTable = React.memo(DataTableComponent)

// 3. Debounce search input
const [debouncedSearch] = useDebounce(searchValue, 300)

// 4. Add suspense boundaries around data-heavy sections
<Suspense fallback={<TableSkeleton />}>
  <DataTable ... />
</Suspense>
```