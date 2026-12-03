import { useCallback, useEffect, useState } from 'react'
import type { ApiResponseEnvelope } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'

/** Loads one unpaginated resource. `request` must keep its identity between renders. */
export function useAdminResource<T>(request: (signal: AbortSignal) => Promise<ApiResponseEnvelope<T>>) {
  const authenticated = useAuthStore((state) => state.isAuthenticated)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ data?: T; error?: string }>({})

  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    request(controller.signal).then(({ success, data, message }) => {
      if (controller.signal.aborted) return
      if (!success || data === undefined) throw new Error(message)
      setResult({ data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ error: (error instanceof Error && error.message) || 'أعد المحاولة.' })
    })
    return () => controller.abort()
  }, [authenticated, request, revision])

  return {
    ...result,
    /** Shows a server response without loading again. */
    setData: useCallback((data: T) => setResult({ data }), []),
    /** Loads again; what is on screen stays meanwhile. */
    reload: useCallback(() => setRevision((value) => value + 1), []),
  }
}
