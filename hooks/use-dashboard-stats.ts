import { useEffect, useState } from 'react'
import { DashboardService } from '@/lib/api-services'
import type { DashboardStats } from '@/lib/api-mappers'
import { useAuthStore } from '@/store/auth-store'

export function useDashboardStats() {
  const authenticated = useAuthStore((state) => state.isAuthenticated)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ revision: number; stats?: DashboardStats; error?: string }>()
  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    void DashboardService.getStats(controller.signal).then(({ success, data, message }) => {
      if (controller.signal.aborted) return
      if (!success || !data) throw new Error(message || 'استجابة الملخص غير مكتملة')
      setResult({ revision, stats: data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setResult({ revision, error: error instanceof Error ? error.message : 'تعذّر تحميل الملخص' })
      }
    })
    return () => controller.abort()
  }, [authenticated, revision])
  const current = result?.revision === revision ? result : undefined
  return { stats: current?.stats, error: current?.error, retry: () => setRevision((value) => value + 1) }
}
