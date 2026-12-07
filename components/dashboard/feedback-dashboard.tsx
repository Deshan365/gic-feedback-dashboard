"use client"

import * as React from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CHANNELS,
  type Channel,
  DAILY_VOLUME,
  FEEDBACK,
  type FeedbackItem,
} from "@/lib/data"

import { DetailSheet } from "./detail-sheet"
import {
  DEFAULT_FILTERS,
  FilterBar,
  type Filters,
  type Period,
  periodOf,
  previousOf,
} from "./filter-bar"
import { Overview } from "./overview"
import { DEFAULT_QUEUE, Queue, type QueueFilters } from "./queue"
import { useStored } from "@/lib/use-stored"

import { REVIEW } from "@/lib/features"

import { fmt, isOpen, startsUnread } from "./shared"

const READ_KEY = "feedback-read"
const NONE_READ: Record<string, boolean> = {}

export function FeedbackDashboard() {
  const [items, setItems] = React.useState<FeedbackItem[]>(FEEDBACK)
  const [filters, setFilters] = React.useState<Filters>(DEFAULT_FILTERS)
  const [tab, setTab] = React.useState<"overview" | "queue">("overview")
  const [queue, setQueue] = React.useState<QueueFilters>(DEFAULT_QUEUE)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = React.useState(false)

  const { channel, langs } = filters
  const period = React.useMemo(() => periodOf(filters), [filters])
  const before = React.useMemo(
    () => previousOf(filters, period),
    [filters, period],
  )

  // Channel and language first, then the period and the one before it
  const matching = React.useMemo(
    () =>
      items.filter(
        (i) =>
          (channel === "all" || i.channel === channel) &&
          (langs.length === 0 || langs.includes(i.lang)),
      ),
    [items, channel, langs],
  )
  const answered = React.useMemo(
    () =>
      DAILY_VOLUME.filter(
        (v) =>
          (channel === "all" || v.channel === channel) &&
          (langs.length === 0 || langs.includes(v.lang)),
      ),
    [channel, langs],
  )
  const scoped = React.useMemo(
    () => between(matching, (i) => i.createdAt, period),
    [matching, period],
  )
  const volume = React.useMemo(
    () => between(answered, (v) => v.day, period),
    [answered, period],
  )
  // All time has nothing before it; a period only counts if all of it is there
  const previous = React.useMemo(
    () =>
      before
        ? {
            items: between(matching, (i) => i.createdAt, before),
            days: before.days,
          }
        : undefined,
    [matching, before],
  )

  const channels: Channel[] =
    channel === "all" ? (Object.keys(CHANNELS) as Channel[]) : [channel]

  // Read state is per reviewer, so it lives in this browser, not on the item
  const [readMap, setReadMap] = useStored(READ_KEY, NONE_READ)
  const setRead = (id: string, read: boolean) =>
    setReadMap({ ...readMap, [id]: read })
  const isUnread = React.useCallback(
    (i: FeedbackItem) => (i.id in readMap ? !readMap[i.id] : startsUnread(i)),
    [readMap],
  )

  const open = (id: string) => {
    setOpenId(id)
    setSheetOpen(true)
    setRead(id, true)
  }
  const update = (id: string, patch: Partial<FeedbackItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))

  // With review parked, the tab counts unread items instead of To review
  const openCount = scoped.filter(REVIEW ? isOpen : isUnread).length

  return (
    <div className="bg-muted/40 min-h-svh">
      <header className="bg-background border-b">
        <div className="mx-auto max-w-7xl px-6 pt-6 pb-5">
          <p className="text-muted-foreground text-xs font-medium">
            GIC back office · AI assistant
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Assistant feedback
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            What citizens said about the assistant&apos;s answers, across every
            channel.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="queue">
                Review queue
                {openCount > 0 && (
                  <span className="bg-foreground text-background ml-1.5 rounded-full px-1.5 text-[11px] leading-4 tabular-nums">
                    {fmt(openCount)}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
            <FilterBar filters={filters} onChange={setFilters} />
          </div>

          <TabsContent value="overview">
            <Overview
              items={scoped}
              previous={previous}
              volume={volume}
              channels={channels}
              langs={langs}
              period={period}
              onOpenQueue={(preset, lang) => {
                setQueue({ ...DEFAULT_QUEUE, status: "all", ...preset })
                if (lang) setFilters({ ...filters, langs: [lang] })
                setTab("queue")
                window.scrollTo({ top: 0 })
              }}
            />
          </TabsContent>
          <TabsContent value="queue">
            <Queue
              items={scoped}
              filters={queue}
              setFilters={setQueue}
              onOpen={open}
              isUnread={isUnread}
            />
          </TabsContent>
        </Tabs>

        <p className="text-muted-foreground mt-10 text-center text-xs">
          Sample data for illustration. Questions, answers and figures are
          invented.
        </p>
      </main>

      <DetailSheet
        item={items.find((i) => i.id === openId)}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onUpdate={update}
        onMarkUnread={(id) => {
          setRead(id, false)
          setSheetOpen(false)
        }}
      />
    </div>
  )
}

/** What falls inside a period. */
function between<T>(list: T[], at: (x: T) => string, p: Period) {
  return list.filter((x) => {
    const d = new Date(at(x))
    return d >= p.from && d < p.to
  })
}
