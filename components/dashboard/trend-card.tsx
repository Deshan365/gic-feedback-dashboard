"use client"

import * as React from "react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import {
  Card,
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
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { CHANNELS, type Channel, type FeedbackItem } from "@/lib/data"

import type { Period } from "./filter-bar"
import { formatDate } from "./shared"

const WEEK = 7 * 86400000

/** Not-helpful ratings each week, per channel: counts, not a rate. */
export function TrendCard({
  items,
  channels,
  period,
  className,
}: {
  items: FeedbackItem[]
  channels: Channel[]
  period: Period
  className?: string
}) {
  const live = React.useMemo(
    () => channels.filter((c) => CHANNELS[c].live),
    [channels],
  )
  const data = React.useMemo(() => {
    // 7-day weeks counted back from the end of the period. Only whole weeks
    // are shown: a week the period only partly covers would look like a dip.
    const end = +period.to
    const whole = Math.floor((end - +period.from) / WEEK)
    const weeks = new Map<number, Record<string, number>>()
    for (const i of items) {
      const k = Math.floor((end - +new Date(i.createdAt)) / WEEK)
      if (k < 0 || k >= whole) continue
      const row = weeks.get(k) ?? {}
      row[`${i.channel}_n`] = (row[`${i.channel}_n`] ?? 0) + 1
      if (i.rating === "down")
        row[`${i.channel}_d`] = (row[`${i.channel}_d`] ?? 0) + 1
      weeks.set(k, row)
    }
    return [...weeks.entries()]
      .sort(([a], [b]) => b - a)
      .map(([k, r]) => {
        // Labelled by the week's last day
        const last = new Date(end - k * WEEK - 1)
        const out: Record<string, number | string> = {
          week: formatDate(last.toISOString()),
        }
        // A channel with no ratings that week has no point, not a zero
        for (const c of live) if (r[`${c}_n`]) out[c] = r[`${c}_d`] ?? 0
        return out
      })
  }, [items, live, period])

  const config = Object.fromEntries(
    live.map((c) => [
      c,
      { label: CHANNELS[c].label, color: `var(--channel-${c})` },
    ]),
  ) satisfies ChartConfig

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Not-helpful ratings by week</CardTitle>
        <CardDescription>
          How many answers citizens marked not helpful each week, per channel,
          by week ending. Lower is better.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.length < 2 ? (
          <p className="text-muted-foreground py-16 text-center text-sm">
            Pick a range of at least two weeks to see a trend.
          </p>
        ) : (
          <ChartContainer config={config} className="aspect-auto h-64 w-full">
            <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="week"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={40}
                allowDecimals={false}
              />
              <ChartTooltip
                cursor={{ strokeDasharray: "3 3" }}
                content={
                  <ChartTooltipContent
                    indicator="line"
                    formatter={(value, name, item) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground inline-flex items-center gap-1.5">
                          <span
                            aria-hidden
                            className="size-2 rounded-full"
                            style={{ background: item?.color }}
                          />
                          {CHANNELS[name as Channel]?.label ?? name}
                        </span>
                        <span className="font-mono font-medium tabular-nums">
                          {String(value)}
                        </span>
                      </div>
                    )}
                  />
                }
              />
              {live.map((c) => (
                <Line
                  key={c}
                  dataKey={c}
                  type="monotone"
                  stroke={`var(--color-${c})`}
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 0, fill: `var(--color-${c})` }}
                  activeDot={{ r: 5 }}
                  connectNulls
                />
              ))}
              {live.length > 1 && (
                <ChartLegend content={<ChartLegendContent />} />
              )}
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
