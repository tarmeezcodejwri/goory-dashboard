import { useState, useCallback } from 'react'

export function useModal(initialState = false) {
  const [open, setOpen] = useState(initialState)

  const onOpen = useCallback(() => setOpen(true), [])
  const onClose = useCallback(() => setOpen(false), [])
  const onToggle = useCallback(() => setOpen((prev) => !prev), [])

  return { open, setOpen, onOpen, onClose, onToggle }
}
