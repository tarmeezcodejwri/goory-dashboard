'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth-store'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Lock, Mail, Loader2, ShieldCheck } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { login, isAuthenticated, isLoading, error, initialize } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Initialize store and redirect if already authenticated
  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!email || !password) {
      toast.error('خطأ في البيانات', 'يرجى إدخال البريد الإلكتروني وكلمة المرور.')
      return
    }

    const success = await login(email, password)
    if (success) {
      toast.success('تم تسجيل الدخول بنجاح', 'مرحباً بك في لوحة تحكم الجوري.')
      router.push('/')
    } else {
      toast.error('فشل تسجيل الدخول', error || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.')
    }
  }

  return (
    <div 
      className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-slate-50"
      dir="rtl"
    >
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-2xl border border-slate-100 shadow-xl">
        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div 
            className="flex h-16 w-16 items-center justify-center rounded-2xl mb-4"
            style={{ backgroundColor: '#EEF1FF' }}
          >
            <ShieldCheck className="h-8 w-8" style={{ color: '#1B2A8C' }} />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            تسجيل دخول الإدارة
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            لوحة تحكم متجر الجورى للاتصالات
          </p>
        </div>

        {/* Form */}
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4 rounded-md">
            {/* Email Field */}
            <div className="space-y-1.5 text-right">
              <Label htmlFor="email-address" className="text-xs font-semibold text-slate-600">
                البريد الإلكتروني
              </Label>
              <div className="relative">
                <Input
                  id="email-address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@elgoury.com"
                  className="pr-10 text-left placeholder:text-right text-sm border-slate-200 focus-visible:ring-[#1B2A8C]"
                  dir="ltr"
                />
                <Mail className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5 text-right">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold text-slate-600">
                  كلمة المرور
                </Label>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10 text-left placeholder:text-right text-sm border-slate-200 focus-visible:ring-[#1B2A8C]"
                  dir="ltr"
                />
                <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 text-sm font-medium rounded-xl text-white transition-all bg-[#1B2A8C] hover:bg-[#16237a] flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري التحقق...
                </>
              ) : (
                'تسجيل الدخول'
              )}
            </Button>
          </div>
        </form>

        {/* Footer Credit */}
        <div className="text-center pt-4 border-t border-slate-100">
          <p className="text-[11px] text-slate-400">
            © 2026 الجورى للاتصالات. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </div>
  )
}
