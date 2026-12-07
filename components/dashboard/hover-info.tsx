"use client"

import * as React from "react"
import { Popover } from "@base-ui/react/popover"

import { cn } from "@/lib/utils"

/**
 * More detail behind a number. Opens on hover, on tap and with Enter or
 * Space, so it works without a mouse. Never holds anything essential.
 */
export function HoverInfo({
  title,
  children,
  trigger,
  className,
  align = "center",
}: {
  title: string
  children: React.ReactNode
  trigger: React.ReactNode
  className?: string
  align?: "start" | "center" | "end"
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={120}
        closeDelay={60}
        className={cn(
          "focus-visible:ring-ring/50 cursor-help rounded-md outline-none focus-visible:ring-[3px]",
          className,
        )}
      >
        {trigger}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="top"
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className="isolate z-50"
        >
          <Popover.Popup
            initialFocus={false}
            className="bg-popover text-popover-foreground ring-foreground/10 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl p-4 text-sm shadow-lg ring-1 outline-none"
          >
            <Popover.Title className="text-sm font-medium">
              {title}
            </Popover.Title>
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function InfoText({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground text-xs">{children}</p>
}

/** Label and value pairs inside a HoverInfo. */
export function InfoRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-xs">
      {rows.map(([label, value]) => (
        <React.Fragment key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-right tabular-nums">{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  )
}
