'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Home, ArrowRight } from 'lucide-react'

export default function NotFound() {
  const router = useRouter()

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="relative">
          <p className="text-[120px] font-bold text-primary-100 leading-none select-none">404</p>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-primary-50 flex items-center justify-center">
              <Home className="h-10 w-10 text-primary-800" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900">الصفحة غير موجودة</h1>
          <p className="text-slate-500 text-sm">
            عذراً، الصفحة التي تبحث عنها غير موجودة أو تم نقلها إلى موقع آخر.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-primary-800 hover:bg-primary-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Home className="h-4 w-4" />
            العودة للرئيسية
          </Link>
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex cursor-pointer items-center gap-2 border border-slate-200 text-slate-700 hover:bg-slate-50 px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            رجوع
          </button>
        </div>
      </div>
    </div>
  )
}
