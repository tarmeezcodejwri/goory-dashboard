"use client"

import React from "react"

import { cn } from "@/lib/utils"

type SwitchProps = Pick<React.ComponentProps<"button">, "id" | "aria-label" | "aria-labelledby" | "aria-describedby"> & {
  checked: boolean
  onChange?: (v: boolean) => void
  onCheckedChange?: (v: boolean) => void
  className?: string
  size?: "sm" | "default"
  disabled?: boolean
}

function Switch({
  checked,
  onChange,
  onCheckedChange,
  className,
  size = "default",
  disabled = false,
  ...accessibilityProps
}: SwitchProps) {
  const background = checked ? "#1B2A8C" : "#CBD5E1"
  const thumbTransform = checked ? "translateX(-18px)" : "translateX(2px)"

  return (
    <button
      {...accessibilityProps}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        if (disabled) return
        const next = !checked
        if (typeof onChange === 'function') onChange(next)
        if (typeof onCheckedChange === 'function') onCheckedChange(next)
      }}
      className={cn(
        "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
        className
      )}
      style={{ backgroundColor: background }}
    >
      <span
        className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
        style={{ transform: thumbTransform }}
      />
    </button>
  )
}

export { Switch }
