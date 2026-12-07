"use client"

import * as React from "react"

// A value kept in this browser's localStorage. The static export renders
// without it, so the server snapshot is the fallback.

const listeners = new Set<() => void>()
const cache = new Map<string, { raw: string | null; value: unknown }>()

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener("storage", cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", cb)
  }
}

/** `fallback` must be a stable value, such as a module constant. */
export function useStored<T>(key: string, fallback: T) {
  const read = React.useCallback(() => {
    const raw = localStorage.getItem(key)
    const hit = cache.get(key)
    if (hit && hit.raw === raw) return hit.value as T
    let value = fallback
    try {
      if (raw !== null) value = JSON.parse(raw) as T
    } catch {}
    cache.set(key, { raw, value })
    return value
  }, [key, fallback])

  const value = React.useSyncExternalStore(subscribe, read, () => fallback)

  const set = React.useCallback(
    (next: T) => {
      localStorage.setItem(key, JSON.stringify(next))
      listeners.forEach((l) => l())
    },
    [key],
  )

  return [value, set] as const
}
