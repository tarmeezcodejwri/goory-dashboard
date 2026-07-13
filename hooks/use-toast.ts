import { useMemo } from 'react'
import { toast as sonnerToast } from 'sonner'

/**
 * useToast — stable wrapper around sonner.
 *
 * The returned `toast` object is memoized with an empty dependency array so it
 * always has the **same reference** across re-renders. This prevents it from
 * being used as an unstable dependency inside `useCallback` / `useEffect`,
 * which was causing infinite fetch loops on every page.
 */
export function useToast() {
  const toast = useMemo(
    () => ({
      success: (title: string, description?: string) =>
        sonnerToast.success(title, { description }),
      error: (title: string, description?: string) =>
        sonnerToast.error(title, { description }),
      info: (title: string, description?: string) =>
        sonnerToast.info(title, { description }),
      warning: (title: string, description?: string) =>
        sonnerToast.warning(title, { description }),
    }),
    [] // ← stable: same object reference for the lifetime of the component
  )

  return { toast }
}
