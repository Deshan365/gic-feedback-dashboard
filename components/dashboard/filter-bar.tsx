"use client"

import * as React from "react"
import { ChevronDownIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import {
  CHANNELS,
  type Channel,
  LANGS,
  type Lang,
  startOfDay,
  WEEKS,
} from "@/lib/data"
import { cn } from "@/lib/utils"

export type Range = "week" | "month" | "quarter" | "year" | "all" | "custom"

/** Days as YYYY-MM-DD in Colombo time, both ends included. */
export interface DayRange {
  from: string
  to: string
}

export interface Filters {
  range: Range
  custom: DayRange
  channel: Channel | "all"
  /** Empty means every language. */
  langs: Lang[]
}

const DAY = 86400000
const COLOMBO = 5.5 * 3600000

/** A moment as its day in Colombo, YYYY-MM-DD. */
export const dayKey = (d: Date) =>
  new Date(d.getTime() + COLOMBO).toISOString().slice(0, 10)
const fromKey = (k: string) => new Date(`${k}T00:00:00+05:30`)

/** The first and last day there is data for. */
export const FIRST_DAY = startOfDay(WEEKS * 7 - 1)
export const LAST_DAY = startOfDay(0)

export const DEFAULT_FILTERS: Filters = {
  range: "month",
  custom: {
    from: dayKey(startOfDay(29)),
    to: dayKey(LAST_DAY),
  },
  channel: "all",
  langs: [],
}

export const RANGES: { value: Range; label: string; days?: number }[] = [
  { value: "week", label: "Past week", days: 7 },
  { value: "month", label: "Past month", days: 30 },
  { value: "quarter", label: "Past 3 months", days: 91 },
  { value: "year", label: "Past 12 months", days: 365 },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom range" },
]

/** A span of time: `from` included, `to` not. */
export interface Period {
  from: Date
  to: Date
  days: number
}

export function periodOf(f: Filters): Period {
  const to = new Date(LAST_DAY.getTime() + DAY)
  const days = RANGES.find((r) => r.value === f.range)?.days
  if (f.range === "custom") {
    const a = fromKey(f.custom.from)
    const b = new Date(fromKey(f.custom.to).getTime() + DAY)
    return { from: a, to: b, days: Math.round((+b - +a) / DAY) }
  }
  const from = days ? new Date(+to - days * DAY) : FIRST_DAY
  return { from, to, days: Math.round((+to - +from) / DAY) }
}

/** The same length of time just before, when all of it has data. */
export function previousOf(f: Filters, p: Period): Period | undefined {
  if (f.range === "all") return undefined
  const from = new Date(+p.from - p.days * DAY)
  if (from < FIRST_DAY) return undefined
  return { from, to: p.from, days: p.days }
}

const LANG_KEYS = Object.keys(LANGS) as Lang[]

export function FilterBar({
  filters,
  onChange,
  className,
}: {
  filters: Filters
  onChange: (f: Filters) => void
  className?: string
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  const changed =
    filters.range !== DEFAULT_FILTERS.range ||
    filters.custom.from !== DEFAULT_FILTERS.custom.from ||
    filters.custom.to !== DEFAULT_FILTERS.custom.to ||
    filters.channel !== DEFAULT_FILTERS.channel ||
    filters.langs.length > 0

  return (
    <div
      role="group"
      aria-label="Filters"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {changed && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(DEFAULT_FILTERS)}
        >
          <XIcon data-icon="inline-start" />
          Reset
        </Button>
      )}
      <OneOf
        label="Date range"
        value={filters.range}
        onChange={(range) => set({ range })}
        options={RANGES}
      />
      {filters.range === "custom" && (
        <CustomDays
          value={filters.custom}
          onChange={(custom) => set({ custom })}
        />
      )}
      <OneOf
        label="Channel"
        value={filters.channel}
        onChange={(channel) => set({ channel })}
        options={[
          { value: "all", label: "All channels" },
          ...(Object.keys(CHANNELS) as Channel[]).map((c) => ({
            value: c,
            label: CHANNELS[c].live
              ? CHANNELS[c].label
              : `${CHANNELS[c].label} (not live)`,
            disabled: !CHANNELS[c].live,
          })),
        ]}
      />
      <Languages langs={filters.langs} onChange={(langs) => set({ langs })} />
    </div>
  )
}

/** Two date fields; a range typed backwards is turned round. */
function CustomDays({
  value,
  onChange,
}: {
  value: DayRange
  onChange: (v: DayRange) => void
}) {
  const min = dayKey(FIRST_DAY)
  const max = dayKey(LAST_DAY)
  const clamp = (k: string) => (k < min ? min : k > max ? max : k)
  const set = (patch: Partial<DayRange>) => {
    const next = { ...value, ...patch }
    if (!next.from || !next.to) return
    const from = clamp(next.from)
    const to = clamp(next.to)
    onChange(from <= to ? { from, to } : { from: to, to: from })
  }
  return (
    <span className="flex items-center gap-1.5 text-sm">
      <Input
        type="date"
        aria-label="From"
        min={min}
        max={max}
        value={value.from}
        onChange={(e) => set({ from: e.target.value })}
        className="w-36"
      />
      <span className="text-muted-foreground">to</span>
      <Input
        type="date"
        aria-label="To"
        min={min}
        max={max}
        value={value.to}
        onChange={(e) => set({ to: e.target.value })}
        className="w-36"
      />
    </span>
  )
}

function OneOf<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; disabled?: boolean }[]
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(v) => onChange(v as T)}
    >
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function Languages({
  langs,
  onChange,
}: {
  langs: Lang[]
  onChange: (langs: Lang[]) => void
}) {
  const label = langs.length
    ? LANG_KEYS.filter((l) => langs.includes(l))
        .map((l) => LANGS[l])
        .join(" + ")
    : "All languages"

  function toggle(l: Lang, on: boolean) {
    const next = on ? [...langs, l] : langs.filter((x) => x !== l)
    // Every language ticked is the same as no filter
    onChange(next.length === LANG_KEYS.length ? [] : next)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Languages: ${label}`}
        className="border-input bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-fit items-center justify-between gap-1.5 rounded-4xl border px-3 py-2 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px]"
      >
        {label}
        <ChevronDownIcon className="text-muted-foreground size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuCheckboxItem
            checked={langs.length === 0}
            onCheckedChange={() => onChange([])}
          >
            All languages
          </DropdownMenuCheckboxItem>
          {LANG_KEYS.map((l) => (
            <DropdownMenuCheckboxItem
              key={l}
              checked={langs.includes(l)}
              onCheckedChange={(on) => toggle(l, on)}
            >
              {LANGS[l]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
