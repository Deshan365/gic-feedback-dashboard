"use client"

/**
 * Thumbs down as a share of ratings, over any period.
 *
 * Feedback is thin: a week can have 40 ratings, so a rate moves by ten points
 * on chance alone. The shaded band is the typical range (a p-chart: the
 * period's average, plus or minus three standard errors for that point's
 * number of ratings). A point outside it is worth a look; inside, it is
 * probably noise. The strip under the chart shows how many ratings each point
 * stands on, on its own scale, so the main chart keeps one axis.
 */

import * as React from "react"
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  CHANNELS,
  type Channel,
  EVENTS,
  type EventKind,
  type FeedbackItem,
} from "@/lib/data"
import { cn } from "@/lib/utils"

import type { Period } from "./filter-bar"
import { fmt } from "./shared"

type Grain = "day" | "week" | "month"
type Mode = "combined" | "split"

/** Below this a point is drawn hollow: too few ratings to lean on. */
const MIN_RATED = 20
/** Below this there is no point at all. */
const MIN_POINT = 5

const DAY = 86400000
const COLOMBO = 5.5 * 3600000

const GRAINS: { value: Grain; label: string; noun: string }[] = [
  { value: "day", label: "Day", noun: "day" },
  { value: "week", label: "Week", noun: "week" },
  { value: "month", label: "Month", noun: "month" },
]

/** Too many points to read, or too few to show a trend. */
function allowed(g: Grain, days: number) {
  if (g === "day") return days <= 92
  if (g === "week") return days >= 14 && days <= 731
  return days >= 60
}

function defaultGrain(days: number): Grain {
  if (days <= 14) return "day"
  if (days <= 184) return "week"
  return "month"
}

interface Bucket {
  key: string
  from: Date
  to: Date
  partial: boolean
}

function bucketsOf(p: Period, g: Grain): Bucket[] {
  const out: Bucket[] = []
  const add = (from: number, to: number, full: number) =>
    out.push({
      key: new Date(from).toISOString(),
      from: new Date(from),
      to: new Date(to),
      partial: to - from < full,
    })
  if (g === "day") {
    for (let t = +p.from; t < +p.to; t += DAY) add(t, t + DAY, DAY)
  } else if (g === "week") {
    // Whole weeks end today; only the oldest can be cut short
    for (let end = +p.to; end > +p.from; end -= 7 * DAY) {
      add(Math.max(end - 7 * DAY, +p.from), end, 7 * DAY)
    }
    out.reverse()
  } else {
    const d = new Date(+p.from + COLOMBO)
    let y = d.getUTCFullYear()
    let m = d.getUTCMonth()
    for (;;) {
      const start = Date.UTC(y, m, 1) - COLOMBO
      const next = Date.UTC(y, m + 1, 1) - COLOMBO
      if (start >= +p.to) break
      add(Math.max(start, +p.from), Math.min(next, +p.to), next - start)
      // A month cut short at either end is partial too
      out[out.length - 1].partial = start < +p.from || next > +p.to
      m++
      if (m === 12) {
        m = 0
        y++
      }
    }
  }
  // A stub of a few days at the start reads as a glitch: fold it into the next
  const short = g === "week" ? 4 * DAY : g === "month" ? 10 * DAY : 0
  if (out.length > 1 && +out[0].to - +out[0].from < short) {
    const [stub, next] = out.splice(0, 2)
    out.unshift({
      key: stub.key,
      from: stub.from,
      to: next.to,
      partial: true,
    })
  }
  return out
}

const fmtDay = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  d.toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", ...opts })

function tick(b: Bucket, g: Grain) {
  return g === "month"
    ? fmtDay(b.from, { month: "short", year: "2-digit" })
    : fmtDay(b.from, { day: "2-digit", month: "short" })
}

function title(b: Bucket, g: Grain) {
  const long = { day: "numeric", month: "short", year: "numeric" } as const
  if (g === "day") return fmtDay(b.from, { weekday: "short", ...long })
  if (g === "week") {
    const days = Math.round((+b.to - +b.from) / DAY)
    return `Week of ${fmtDay(b.from, long)}${b.partial ? ` (${days} days)` : ""}`
  }
  // A month cut short, or with a stub folded in, says its own dates
  if (b.partial)
    return `${fmtDay(b.from, { day: "numeric", month: "short" })} to ${fmtDay(
      new Date(+b.to - 1),
      long,
    )}`
  return fmtDay(b.from, { month: "long", year: "numeric" })
}

type Row = {
  key: string
  tick: string
  title: string
  partial: boolean
  band?: [number, number]
  flag?: "above" | "below"
  events: number[]
} & Record<string, number | string | boolean | undefined | unknown>

const pctOf = (down: number, n: number) => Math.round((down / n) * 100)

export function TrendCard({
  items,
  channels,
  period,
  answers,
}: {
  items: FeedbackItem[]
  channels: Channel[]
  period: Period
  answers: number
}) {
  const live = channels.filter((c) => CHANNELS[c].live)
  const [grain, setGrain] = React.useState<Grain>(defaultGrain(period.days))
  const [mode, setMode] = React.useState<Mode>("combined")
  const split = mode === "split" && live.length > 1
  const series = split ? live : (["all"] as const)

  const { rows, average, events, rated } = React.useMemo(() => {
    const list = bucketsOf(period, grain)
    const times = items.map((i) => ({
      t: +new Date(i.createdAt),
      c: i.channel,
      down: i.rating === "down",
    }))
    const rated = times.length
    const allDown = times.filter((x) => x.down).length
    const p = rated ? allDown / rated : 0

    // Number the events in view, oldest first
    const inView = EVENTS.filter(
      (e) => new Date(e.at) >= period.from && new Date(e.at) < period.to,
    )

    const rows: Row[] = list.map((b) => {
      const its = times.filter((x) => x.t >= +b.from && x.t < +b.to)
      const row: Row = {
        key: b.key,
        tick: tick(b, grain),
        title: title(b, grain),
        partial: b.partial,
        events: inView.flatMap((e, i) =>
          new Date(e.at) >= b.from && new Date(e.at) < b.to ? [i + 1] : [],
        ),
      }
      for (const s of ["all", ...live]) {
        const mine = s === "all" ? its : its.filter((x) => x.c === s)
        const n = mine.length
        const down = mine.filter((x) => x.down).length
        row[`${s}_n`] = n
        row[`${s}_down`] = down
        if (n >= MIN_POINT) row[`${s}_rate`] = pctOf(down, n)
      }
      const n = Number(row.all_n)
      if (n >= MIN_POINT && rated) {
        const se = Math.sqrt((p * (1 - p)) / n)
        const lo = Math.max(0, Math.round((p - 3 * se) * 100))
        const hi = Math.min(100, Math.round((p + 3 * se) * 100))
        row.band = [lo, hi]
        const rate = Number(row.all_rate)
        if (rate > hi) row.flag = "above"
        else if (rate < lo) row.flag = "below"
      }
      return row
    })
    return {
      rows,
      average: Math.round(p * 100),
      events: inView,
      rated,
    }
  }, [items, period, grain, live])

  const noun = GRAINS.find((g) => g.value === grain)!.noun
  const enough = rows.some((r) =>
    series.some((s) => r[`${s}_rate`] !== undefined),
  )
  const flagged = rows.filter((r) => r.flag)
  const color = (s: string) =>
    s === "all" ? "var(--foreground)" : `var(--channel-${s})`

  const config = Object.fromEntries(
    series.map((s) => [
      `${s}_rate`,
      {
        label: s === "all" ? "Share of ratings" : CHANNELS[s as Channel].label,
        color: color(s),
      },
    ]),
  ) satisfies ChartConfig

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thumbs down, as a share of ratings</CardTitle>
        <CardDescription className="col-start-1">
          {rated
            ? `Based on ${fmt(rated)} ratings.${
                answers
                  ? ` Citizens rated about 1 in ${fmt(
                      Math.max(1, Math.round(answers / rated)),
                    )} answers, so this is not the share of all answers.`
                  : ""
              }`
            : "No ratings in this period."}
        </CardDescription>
        {/* Under the title on narrow cards, beside it on wide ones */}
        <CardAction className="col-start-1 row-span-1 row-start-3 mt-1 flex flex-wrap justify-start gap-2 justify-self-start @2xl/card-header:col-start-2 @2xl/card-header:row-span-2 @2xl/card-header:row-start-1 @2xl/card-header:mt-0 @2xl/card-header:justify-end @2xl/card-header:justify-self-end">
          {live.length > 1 && (
            <ToggleGroup
              variant="outline"
              size="sm"
              value={[mode]}
              onValueChange={(v: string[]) => v[0] && setMode(v[0] as Mode)}
              aria-label="Channels"
            >
              <ToggleGroupItem value="combined">Combined</ToggleGroupItem>
              <ToggleGroupItem value="split">By channel</ToggleGroupItem>
            </ToggleGroup>
          )}
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[grain]}
            onValueChange={(v: string[]) => v[0] && setGrain(v[0] as Grain)}
            aria-label="Group by"
          >
            {GRAINS.map((g) => (
              <ToggleGroupItem
                key={g.value}
                value={g.value}
                disabled={!allowed(g.value, period.days)}
              >
                {g.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!enough ? (
          <p className="text-muted-foreground py-16 text-center text-sm">
            Not enough ratings for a chart. Widen the filters or group by a
            longer period.
          </p>
        ) : (
          <>
            {split ? null : <Key average={average} />}
            <div>
              <ChartContainer
                config={config}
                className="aspect-auto h-64 w-full"
              >
                <ComposedChart
                  data={rows}
                  syncId="trend"
                  margin={{ left: 4, right: 12, top: 26, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="key" scale="band" hide />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={40}
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickFormatter={(v) => `${v}%`}
                  />
                  {!split && (
                    <Area
                      dataKey="band"
                      stroke="none"
                      fill="var(--foreground)"
                      fillOpacity={0.07}
                      activeDot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                  )}
                  {!split && (
                    <ReferenceLine
                      y={average}
                      stroke="var(--muted-foreground)"
                      strokeDasharray="4 4"
                    />
                  )}
                  {rows
                    .filter((r) => r.events.length)
                    .map((r) => (
                      <ReferenceLine
                        key={r.key}
                        x={r.key}
                        stroke="var(--muted-foreground)"
                        strokeOpacity={0.6}
                        strokeDasharray="2 3"
                        label={<EventPin text={r.events.join(",")} />}
                      />
                    ))}
                  <ChartTooltip
                    cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <TrendTip
                          row={payload[0].payload as Row}
                          series={series as readonly string[]}
                          events={events}
                        />
                      ) : null
                    }
                  />
                  {series.map((s) => (
                    <Line
                      key={s}
                      dataKey={`${s}_rate`}
                      type="linear"
                      stroke={color(s)}
                      strokeWidth={2}
                      dot={(props) => (
                        <Dot
                          key={`${s}-${props.index}`}
                          {...props}
                          color={color(s)}
                          n={Number(props.payload?.[`${s}_n`] ?? 0)}
                          flag={split ? undefined : props.payload?.flag}
                        />
                      )}
                      activeDot={{
                        r: 5,
                        stroke: "var(--card)",
                        strokeWidth: 2,
                      }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  ))}
                  {split && <ChartLegend content={<ChartLegendContent />} />}
                </ComposedChart>
              </ChartContainer>
              <p className="text-muted-foreground mt-1 ml-11 text-xs">
                Ratings per {noun}
              </p>
              <ChartContainer config={{}} className="aspect-auto h-16 w-full">
                <BarChart
                  data={rows}
                  syncId="trend"
                  margin={{ left: 4, right: 12, top: 2, bottom: 0 }}
                >
                  <XAxis
                    dataKey="key"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                    minTickGap={16}
                    tickFormatter={(k) =>
                      rows.find((r) => r.key === k)?.tick ?? ""
                    }
                  />
                  <YAxis width={40} tick={false} axisLine={false} />
                  <ChartTooltip
                    cursor={{ fill: "var(--muted)" }}
                    content={() => null}
                  />
                  <Bar
                    dataKey="all_n"
                    fill="var(--muted-foreground)"
                    fillOpacity={0.45}
                    radius={[2, 2, 0, 0]}
                    maxBarSize={18}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ChartContainer>
            </div>

            {events.length > 0 && (
              <ol className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                {events.map((e, i) => (
                  <li
                    key={e.at + e.label}
                    className="flex items-center gap-1.5"
                  >
                    <Pin text={String(i + 1)} />
                    <span className="text-foreground">{e.label}</span>
                    <span>
                      {KIND[e.kind]},{" "}
                      {fmtDay(new Date(e.at), {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </li>
                ))}
              </ol>
            )}

            {!split && (
              <p className="text-sm">
                {flagged.length === 0 ? (
                  <>
                    Every {noun} is inside the typical range, so the ups and
                    downs here are likely chance.
                  </>
                ) : (
                  <>
                    Outside the typical range:{" "}
                    {flagged.slice(0, 3).map((r, i) => (
                      <React.Fragment key={r.key}>
                        {i > 0 && "; "}
                        <span className="font-medium">{r.title}</span>,{" "}
                        {r.flag === "above" ? "higher" : "lower"} at{" "}
                        {String(r.all_rate)}% of {fmt(Number(r.all_n))}
                      </React.Fragment>
                    ))}
                    {flagged.length > 3 && ` and ${flagged.length - 3} more`}.
                  </>
                )}
              </p>
            )}
            {split && (
              <p className="text-muted-foreground text-xs">
                The typical range and the average show for all channels
                combined.
              </p>
            )}

            <TableView rows={rows} grain={noun} />
          </>
        )}
      </CardContent>
    </Card>
  )
}

const KIND: Record<EventKind, string> = {
  release: "release",
  content: "content",
  channel: "channel",
}

function Pin({ text }: { text: string }) {
  return (
    <span className="border-muted-foreground/60 text-foreground inline-flex h-4 min-w-4 items-center justify-center rounded-full border px-1 text-[10px] leading-none tabular-nums">
      {text}
    </span>
  )
}

/** The event number at the top of its line. */
function EventPin({
  text,
  viewBox,
}: {
  text: string
  viewBox?: { x?: number; y?: number }
}) {
  if (viewBox?.x === undefined || viewBox.y === undefined) return null
  const w = Math.max(16, text.length * 6 + 8)
  return (
    <g transform={`translate(${viewBox.x}, ${viewBox.y - 13})`}>
      <rect
        x={-w / 2}
        y={-8}
        width={w}
        height={16}
        rx={8}
        fill="var(--card)"
        stroke="var(--muted-foreground)"
        strokeOpacity={0.6}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={10}
        fill="var(--foreground)"
      >
        {text}
      </text>
    </g>
  )
}

/** Filled when there are enough ratings, hollow when not, ringed when odd. */
function Dot({
  cx,
  cy,
  color,
  n,
  flag,
}: {
  cx?: number
  cy?: number
  color: string
  n: number
  flag?: "above" | "below"
}) {
  if (cx === undefined || cy === undefined || n < MIN_POINT) return <g />
  const thin = n < MIN_RATED
  return (
    <g>
      {flag && (
        <circle
          cx={cx}
          cy={cy}
          r={8}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={1.5}
        />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={4}
        fill={thin ? "var(--card)" : color}
        stroke={thin ? color : "var(--card)"}
        strokeWidth={thin ? 1.5 : 2}
      />
    </g>
  )
}

function Key({ average }: { average: number }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="bg-foreground h-0.5 w-4 rounded-full" />
        Thumbs down share
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="bg-foreground/10 h-3 w-4 rounded-sm" />
        Typical range
      </li>
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="border-muted-foreground w-4 border-t border-dashed"
        />
        Average for the period, {average}%
      </li>
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="border-foreground size-2 rounded-full border-[1.5px]"
        />
        Fewer than {MIN_RATED} ratings
      </li>
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="border-foreground flex size-3.5 items-center justify-center rounded-full border-[1.5px]"
        >
          <span className="bg-foreground size-1.5 rounded-full" />
        </span>
        Outside the typical range
      </li>
    </ul>
  )
}

function TrendTip({
  row,
  series,
  events,
}: {
  row: Row
  series: readonly string[]
  events: { label: string }[]
}) {
  const n = Number(row.all_n)
  return (
    <div className="border-border/50 bg-background grid max-w-64 min-w-44 gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">{row.title}</p>
      {series.map((s) => {
        const sn = Number(row[`${s}_n`] ?? 0)
        const rate = row[`${s}_rate`]
        return (
          <div key={s} className="grid grid-cols-[auto_1fr_auto] gap-x-1.5">
            {s !== "all" && (
              <span
                aria-hidden
                className="mt-1 size-2 rounded-full"
                style={{ background: `var(--channel-${s})` }}
              />
            )}
            <span
              className={cn(
                "text-muted-foreground",
                s === "all" && "col-span-2",
              )}
            >
              {s === "all" ? "Thumbs down" : CHANNELS[s as Channel].label}
            </span>
            <span className="pl-4 text-right font-medium tabular-nums">
              {rate === undefined ? "–" : `${rate}%`}
            </span>
            <span className="text-muted-foreground col-span-3">
              {fmt(Number(row[`${s}_down`] ?? 0))} of {fmt(sn)} ratings
              {sn < MIN_POINT
                ? ", too few to show"
                : sn < MIN_RATED
                  ? ", read with care"
                  : ""}
            </span>
          </div>
        )
      })}
      {series.length === 1 && row.band && n >= MIN_POINT && (
        <p className="text-muted-foreground">
          Typical range {row.band[0]} to {row.band[1]}%
          {row.flag &&
            `. ${row.flag === "above" ? "Higher" : "Lower"} than that.`}
        </p>
      )}
      {row.events.length > 0 && (
        <ul className="border-t pt-1.5">
          {row.events.map((i) => (
            <li key={i} className="flex items-center gap-1.5">
              <Pin text={String(i)} />
              {events[i - 1]?.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TableView({ rows, grain }: { rows: Row[]; grain: string }) {
  return (
    <details className="group text-sm">
      <summary className="text-muted-foreground hover:text-foreground w-fit cursor-pointer text-xs select-none">
        Show as a table
      </summary>
      <div className="mt-3 max-h-80 overflow-auto rounded-xl border">
        <table className="w-full text-xs">
          <caption className="sr-only">
            Thumbs down as a share of ratings, by {grain}, all channels combined
          </caption>
          <thead className="bg-muted/60 sticky top-0">
            <tr className="text-muted-foreground text-left">
              <th className="px-3 py-2 font-medium capitalize">{grain}</th>
              <th className="px-3 py-2 text-right font-medium">Ratings</th>
              <th className="px-3 py-2 text-right font-medium">Thumbs down</th>
              <th className="px-3 py-2 text-right font-medium">Share</th>
              <th className="px-3 py-2 text-right font-medium">
                Typical range
              </th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={r.key} className="border-t">
                <td className="px-3 py-1.5">{r.title}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {fmt(Number(r.all_n))}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {fmt(Number(r.all_down))}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {r.all_rate === undefined ? "–" : `${String(r.all_rate)}%`}
                  {r.flag && (r.flag === "above" ? " (higher)" : " (lower)")}
                </td>
                <td className="text-muted-foreground px-3 py-1.5 text-right tabular-nums">
                  {r.band ? `${r.band[0]} to ${r.band[1]}%` : "–"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
