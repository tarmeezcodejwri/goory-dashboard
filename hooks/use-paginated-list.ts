import { useEffect, useState } from 'react'
import type { ApiResponseEnvelope } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'

type ListRequest<T> = (page: number, search: string, signal: AbortSignal) => Promise<ApiResponseEnvelope<T[]>>
type PageMeta = NonNullable<ApiResponseEnvelope<unknown>['meta']>

export function usePaginatedList<T>(request: ListRequest<T>) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [search, setSearchValue] = useState('')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const query = search.trim()
  const [result, setResult] = useState<{
    request: ListRequest<T>
    revision: number
    page: number
    query: string
    data?: T[]
    meta?: PageMeta
    error?: string
  }>()

  useEffect(() => {
    if (!isAuthenticated) return
    const controller = new AbortController()
    const key = { request, revision, page, query }

    async function load() {
      try {
        const { success, data, meta, message } = await request(page, query, controller.signal)
        if (controller.signal.aborted) return
        if (!success || !data || !meta) throw new Error(message || 'استجابة القائمة غير مكتملة')
        if (page > meta.lastPage) {
          setPage(Math.max(1, meta.lastPage))
          return
        }
        setResult({ ...key, data, meta })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ ...key, error: error instanceof Error ? error.message : 'تعذّر تحميل البيانات' })
        }
      }
    }

    const timer = setTimeout(load, query ? 250 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [isAuthenticated, request, revision, page, query])

  const current = result?.request === request && result.revision === revision
    && result.page === page && result.query === query ? result : undefined

  return {
    search,
    setSearch: (value: string) => {
      setSearchValue(value)
      setPage(1)
    },
    setPage,
    reload: () => setRevision((value) => value + 1),
    isLoading: !current,
    data: current?.data ?? [],
    meta: current?.meta,
    error: current?.error,
  }
}
