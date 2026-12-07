"use client"

import * as React from "react"
import { ArrowRightIcon, ChevronRightIcon, InfoIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  CHANNELS,
  type Channel,
  type DailyVolume,
  deptOf,
  type FeedbackItem,
  LANGS,
  type Lang,
  NO_SOURCE,
  gaveNoReason,
  NO_REASON,
  REASONS,
  type Reason,
  TOPIC_BY_ID,
} from "@/lib/data"
import { cn } from "@/lib/utils"

import type { Period } from "./filter-bar"
import { HoverInfo, InfoRows, InfoText } from "./hover-info"
import type { QueueFilters } from "./queue"
import { TrendCard } from "./trend-card"
import { fmt, isOpen, pct } from "./shared"

type OpenQueue = (preset: Partial<QueueFilters>, lang?: Lang) => void

const isDown = (i: FeedbackItem) => i.rating === "down"

/** How a set of not-helpful feedback splits by the reason given. */
const reasonRows = (down: FeedbackItem[]): [string, string][] =>
  byReason(down).map((r) => [
    r.label,
    `${fmt(r.items.length)} (${pct(r.items.length, down.length)})`,
  ])

/** Biggest reason first. Other and no reason say least, so they go last. */
function byReason(down: FeedbackItem[]) {
  const named = (Object.keys(REASONS) as Reason[]).map((r) => ({
    reason: r as Reason | "none",
    label: REASONS[r],
    items: down.filter((i) => i.reason === r),
  }))
  return [
    ...named
      .filter((r) => r.reason !== "other")
      .sort((a, b) => b.items.length - a.items.length),
    ...named.filter((r) => r.reason === "other"),
    {
      reason: "none" as const,
      label: NO_REASON,
      items: down.filter(gaveNoReason),
    },
  ]
}

export function Overview({
  items,
  previous,
  volume,
  channels,
  langs,
  period,
  onOpenQueue,
}: {
  items: FeedbackItem[]
  previous?: { items: FeedbackItem[]; days: number }
  volume: DailyVolume[]
  channels: Channel[]
  langs: Lang[]
  period: Period
  onOpenQueue: OpenQueue
}) {
  const answers = volume.reduce((s, v) => s + v.answers, 0)
  const rated = items.length
  const down = items.filter(isDown)
  const open = items.filter(isOpen)
  const before = (n: (list: FeedbackItem[]) => string): [string, string][] =>
    previous
      ? [[`In the ${fmt(previous.days)} days before`, n(previous.items)]]
      : []

  return (
    <TooltipProvider delay={120}>
      <div className="flex flex-col gap-6">
        <Card className="py-0">
          <CardContent className="grid px-0 sm:grid-cols-3">
            <Stat
              label="Answers given"
              value={fmt(answers)}
              hint="All finished answers"
            >
              <InfoText>
                Every answer the assistant finished, rated or not.
              </InfoText>
              <InfoRows
                rows={channels
                  .filter((c) => CHANNELS[c].live)
                  .map((c) => [
                    CHANNELS[c].label,
                    fmt(
                      volume
                        .filter((v) => v.channel === c)
                        .reduce((s, v) => s + v.answers, 0),
                    ),
                  ])}
              />
            </Stat>
            <Stat
              label="Not-helpful ratings"
              value={fmt(down.length)}
              hint={`${pct(down.length, rated)} of ${fmt(rated)} ratings`}
            >
              <InfoText>
                Answers marked not helpful. Counted as soon as they come in,
                reviewed or not.
              </InfoText>
              <InfoRows
                rows={[
                  ...reasonRows(down),
                  ...before((p) => {
                    const d = p.filter(isDown).length
                    return `${fmt(d)} (${pct(d, p.length)})`
                  }),
                ]}
              />
            </Stat>
            <Stat
              label="Open for review"
              value={fmt(open.length)}
              hint="Not helpful, New or In review"
              emphasis={open.length > 0}
            >
              <InfoText>
                Not-helpful feedback from this period that nobody has finished
                with yet.
              </InfoText>
              <InfoRows
                rows={[
                  ["New", fmt(open.filter((i) => i.status === "new").length)],
                  [
                    "In review",
                    fmt(open.filter((i) => i.status === "review").length),
                  ],
                  [
                    NO_SOURCE,
                    fmt(open.filter((i) => deptOf(i) === NO_SOURCE).length),
                  ],
                ]}
              />
            </Stat>
          </CardContent>
        </Card>

        <p className="text-muted-foreground -mt-3 flex items-start gap-2 text-xs">
          <InfoIcon className="mt-px size-3.5 shrink-0" aria-hidden />
          Feedback comes from citizens who chose to rate, so it leans towards
          strong reactions. Treat it as a pointer to answers worth reading, not
          as an accuracy score.
        </p>

        <TrendCard
          key={`${+period.from}-${+period.to}`}
          items={items}
          channels={channels}
          period={period}
          answers={answers}
        />

        <div className="grid gap-6 lg:grid-cols-3">
          <ReasonsCard
            items={items}
            onPick={(reason) => onOpenQueue({ reason })}
          />
          <LanguageCard
            items={items}
            langs={langs}
            onReview={(l) => onOpenQueue({}, l)}
          />
          <ChannelCard items={items} volume={volume} channels={channels} />
        </div>

        <DepartmentsCard items={items} onOpenQueue={onOpenQueue} />
      </div>
    </TooltipProvider>
  )
}

function Stat({
  label,
  value,
  hint,
  emphasis,
  children,
}: {
  label: string
  value: string
  hint: string
  emphasis?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex border-b last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0">
      <HoverInfo
        title={label}
        className="hover:bg-muted/60 w-full rounded-none p-5 text-left transition-colors focus-visible:ring-inset"
        trigger={
          <span className="flex h-full flex-col gap-1">
            <span className="text-muted-foreground text-xs font-medium">
              {label}
            </span>
            <span
              className={cn(
                "text-2xl font-semibold tracking-tight tabular-nums",
                emphasis &&
                  "decoration-bad underline decoration-2 underline-offset-6",
              )}
            >
              {value}
            </span>
            <span className="text-muted-foreground text-xs">{hint}</span>
          </span>
        }
      >
        {children}
      </HoverInfo>
    </div>
  )
}

/** "45 (38%)" with the reasons behind it one hover away. */
function NotHelpful({
  name,
  down,
  rated,
}: {
  name: string
  down: FeedbackItem[]
  rated: number
}) {
  const text = (
    <>
      {fmt(down.length)}{" "}
      <span className="text-muted-foreground">({pct(down.length, rated)})</span>
    </>
  )
  if (!down.length) return text
  return (
    <HoverInfo
      title={`${name}: why not helpful`}
      align="end"
      className="decoration-muted-foreground/60 tabular-nums underline decoration-dotted underline-offset-4"
      trigger={text}
    >
      <InfoRows rows={reasonRows(down)} />
      <InfoText>
        {fmt(down.length)} of {fmt(rated)} ratings
        {rated < 30 && ", a small number, so read it with care"}.
      </InfoText>
    </HoverInfo>
  )
}

// ---------------------------------------------------------------------------

function ReasonsCard({
  items,
  className,
  onPick,
}: {
  items: FeedbackItem[]
  className?: string
  onPick: (r: Reason | "none") => void
}) {
  const down = items.filter(isDown)
  const data = byReason(down).map((r) => ({
    ...r,
    count: r.items.length,
    comments: r.items.filter((i) => i.comment).length,
    top: tally(r.items.map(deptOf)).slice(0, 3),
  }))
  const total = down.length
  const given = total - down.filter(gaveNoReason).length

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Why answers were not helpful</CardTitle>
        <CardDescription>
          Picking a reason is optional. {fmt(given)} of {fmt(total)} not-helpful
          ratings have one.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {data.map((d) => (
          <Tooltip key={d.reason}>
            <TooltipTrigger
              onClick={() => onPick(d.reason)}
              className="hover:bg-muted focus-visible:ring-ring/50 group -mx-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-xl px-2 py-2 text-left outline-none focus-visible:ring-[3px]"
            >
              <span className="text-sm">{d.label}</span>
              <span className="text-sm tabular-nums">
                {fmt(d.count)}{" "}
                <span className="text-muted-foreground">
                  ({pct(d.count, total)})
                </span>
              </span>
              <span className="bg-muted group-hover:bg-foreground/10 col-span-2 h-2 overflow-hidden rounded-full">
                <span
                  className={cn(
                    "block h-full rounded-full",
                    d.reason === "none"
                      ? "bg-foreground/30"
                      : "bg-foreground/80",
                  )}
                  style={{ width: total ? `${(d.count / total) * 100}%` : 0 }}
                />
              </span>
            </TooltipTrigger>
            {d.top.length > 0 && (
              <TooltipContent className="flex-col items-start gap-1 py-2.5">
                <span className="flex w-full justify-between gap-4">
                  <span>With a comment</span>
                  <span className="tabular-nums">{fmt(d.comments)}</span>
                </span>
                <span className="font-medium">Most often</span>
                {d.top.map(([dept, n]) => (
                  <span
                    key={dept}
                    className="flex w-full justify-between gap-4"
                  >
                    <span>{dept}</span>
                    <span className="tabular-nums">{fmt(n)}</span>
                  </span>
                ))}
              </TooltipContent>
            )}
          </Tooltip>
        ))}
        <p className="text-muted-foreground mt-3 text-xs">
          Select a reason to open those items in the queue.
        </p>
      </CardContent>
    </Card>
  )
}

function tally(list: string[]) {
  const counts = new Map<string, number>()
  for (const x of list) counts.set(x, (counts.get(x) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

// ---------------------------------------------------------------------------

function DepartmentsCard({
  items,
  onOpenQueue,
}: {
  items: FeedbackItem[]
  onOpenQueue: OpenQueue
}) {
  const [expanded, setExpanded] = React.useState<string[]>([])
  const summary = (its: FeedbackItem[]) => {
    const down = its.filter(isDown)
    return {
      rated: its.length,
      down,
      open: down.filter(isOpen).length,
      reason: down.length
        ? (tally(
            down.flatMap((i) => (i.reason ? [REASONS[i.reason]] : [])),
          )[0]?.[0] ?? "–")
        : "–",
    }
  }
  const rows = [...new Set(items.map(deptOf))]
    .map((dept) => {
      const its = items.filter((i) => deptOf(i) === dept)
      return {
        dept,
        ...summary(its),
        topics: [...new Set(its.map((i) => i.topicId))]
          .map((id) => ({
            id,
            ...summary(its.filter((i) => i.topicId === id)),
          }))
          .sort((a, b) => b.down.length - a.down.length),
      }
    })
    .sort((a, b) => b.down.length - a.down.length)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Departments with the most not-helpful feedback</CardTitle>
        <CardDescription>
          Tagged from the first source each answer cited. Open a department to
          see its topics.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Department</TableHead>
              <TableHead className="text-right">Rated</TableHead>
              <TableHead className="text-right">Not helpful</TableHead>
              <TableHead>Top reason</TableHead>
              <TableHead className="text-right">Open</TableHead>
              <TableHead className="pr-6">
                <span className="sr-only">Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const isExpanded = expanded.includes(r.dept)
              return (
                <React.Fragment key={r.dept}>
                  <TableRow>
                    <TableCell className="pl-4 font-medium whitespace-normal">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpanded((e) =>
                            isExpanded
                              ? e.filter((x) => x !== r.dept)
                              : [...e, r.dept],
                          )
                        }
                        className="focus-visible:ring-ring/50 flex items-center gap-1.5 rounded-md px-1 py-1 text-left outline-none hover:underline focus-visible:ring-[3px]"
                      >
                        <ChevronRightIcon
                          aria-hidden
                          className={cn(
                            "text-muted-foreground size-4 shrink-0 transition-transform motion-reduce:transition-none",
                            isExpanded && "rotate-90",
                          )}
                        />
                        <span
                          className={cn(r.dept === NO_SOURCE && "text-bad")}
                        >
                          {r.dept}
                        </span>
                        {r.dept === NO_SOURCE && (
                          <span className="text-muted-foreground text-xs font-normal">
                            no department to tag
                          </span>
                        )}
                      </button>
                    </TableCell>
                    <SummaryCells
                      name={r.dept}
                      row={r}
                      onReview={() => onOpenQueue({ dept: r.dept })}
                    />
                  </TableRow>
                  {isExpanded &&
                    r.topics.map((t) => (
                      <TableRow key={t.id} className="bg-muted/40">
                        <TableCell className="pl-11 whitespace-normal">
                          {TOPIC_BY_ID[t.id].name}
                        </TableCell>
                        <SummaryCells
                          name={TOPIC_BY_ID[t.id].name}
                          row={t}
                          onReview={() =>
                            onOpenQueue({ dept: r.dept, topicId: t.id })
                          }
                        />
                      </TableRow>
                    ))}
                </React.Fragment>
              )
            })}
            {rows.length === 0 && <NoRows span={6} />}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function NoRows({ span }: { span: number }) {
  return (
    <TableRow>
      <TableCell
        colSpan={span}
        className="text-muted-foreground py-10 text-center"
      >
        No feedback matches these filters.
      </TableCell>
    </TableRow>
  )
}

function SummaryCells({
  name,
  row,
  onReview,
}: {
  name: string
  row: { rated: number; down: FeedbackItem[]; open: number; reason: string }
  onReview: () => void
}) {
  return (
    <>
      <TableCell className="text-right tabular-nums">
        {fmt(row.rated)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <NotHelpful name={name} down={row.down} rated={row.rated} />
      </TableCell>
      <TableCell>{row.reason}</TableCell>
      <TableCell className="text-right tabular-nums">{fmt(row.open)}</TableCell>
      <TableCell className="pr-6 text-right">
        <Button
          variant="ghost"
          size="sm"
          onClick={onReview}
          aria-label={`Review ${name}`}
        >
          Review
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </TableCell>
    </>
  )
}

// ---------------------------------------------------------------------------

function LanguageCard({
  items,
  langs,
  onReview,
}: {
  items: FeedbackItem[]
  langs: Lang[]
  onReview: (l: Lang) => void
}) {
  const rows = (Object.keys(LANGS) as Lang[])
    .filter((l) => langs.length === 0 || langs.includes(l))
    .map((l) => {
      const its = items.filter((i) => i.lang === l)
      return { lang: l, rated: its.length, down: its.filter(isDown) }
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>By language</CardTitle>
        <CardDescription>Language the citizen asked in</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Language</TableHead>
              <TableHead className="text-right">Rated</TableHead>
              <TableHead className="pr-6 text-right">Not helpful</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.lang}>
                <TableCell className="pl-6">
                  <button
                    type="button"
                    className="hover:underline"
                    onClick={() => onReview(r.lang)}
                  >
                    {LANGS[r.lang]}
                  </button>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {fmt(r.rated)}
                </TableCell>
                <TableCell className="pr-6 text-right tabular-nums">
                  <NotHelpful
                    name={LANGS[r.lang]}
                    down={r.down}
                    rated={r.rated}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function ChannelCard({
  items,
  volume,
  channels,
}: {
  items: FeedbackItem[]
  volume: DailyVolume[]
  channels: Channel[]
}) {
  const rows = channels.map((c) => {
    const its = items.filter((i) => i.channel === c)
    return {
      channel: c,
      answers: volume
        .filter((v) => v.channel === c)
        .reduce((s, v) => s + v.answers, 0),
      rated: its.length,
      down: its.filter(isDown),
    }
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>By channel</CardTitle>
        <CardDescription>
          Same assistant, different surfaces. New channels appear here when they
          go live.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Channel</TableHead>
              <TableHead className="text-right">Answers</TableHead>
              <TableHead className="pr-6 text-right">Not helpful</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.channel}>
                <TableCell className="pl-6">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: `var(--channel-${r.channel})` }}
                    />
                    {CHANNELS[r.channel].label}
                  </span>
                </TableCell>
                {CHANNELS[r.channel].live ? (
                  <>
                    <TableCell className="text-right tabular-nums">
                      {fmt(r.answers)}
                    </TableCell>
                    <TableCell className="pr-6 text-right tabular-nums">
                      <NotHelpful
                        name={CHANNELS[r.channel].label}
                        down={r.down}
                        rated={r.rated}
                      />
                    </TableCell>
                  </>
                ) : (
                  <TableCell
                    colSpan={2}
                    className="text-muted-foreground pr-6 text-right"
                  >
                    {CHANNELS[r.channel].note}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
