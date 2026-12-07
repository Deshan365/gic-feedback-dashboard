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
import { CHANNELS, type Channel, type FeedbackItem, TODAY } from "@/lib/data"

import { formatDate } from "./shared"

/** The first version of this chart (30 Nov 2026), brought back on 7 Dec. */
export function TrendCard({
  items,
  channels,
  className,
}: {
  items: FeedbackItem[]
  channels: Channel[]
  className?: string
}) {
  const live = React.useMemo(
    () => channels.filter((c) => CHANNELS[c].live),
    [channels],
  )
  const data = React.useMemo(() => {
    // Rolling 7-day buckets ending today, so no partial weeks at either end
    const weeks = new Map<number, Record<string, number>>()
    for (const i of items) {
      const k = Math.floor(
        (TODAY.getTime() - new Date(i.createdAt).getTime()) / (7 * 86400000),
      )
      const row = weeks.get(k) ?? {}
      row[`${i.channel}_n`] = (row[`${i.channel}_n`] ?? 0) + 1
      if (i.rating === "down")
        row[`${i.channel}_d`] = (row[`${i.channel}_d`] ?? 0) + 1
      weeks.set(k, row)
    }
    return [...weeks.entries()]
      .sort(([a], [b]) => b - a)
      .map(([k, r]) => {
        const end = new Date(TODAY.getTime() - k * 7 * 86400000)
        const out: Record<string, number | string> = {
          week: formatDate(end.toISOString()),
        }
        for (const c of live) {
          const n = r[`${c}_n`] ?? 0
          if (n >= 5) out[c] = Math.round(((r[`${c}_d`] ?? 0) / n) * 100)
        }
        return out
      })
  }, [items, live])

  // 0 to 80% as before, stretched to 100% only when a week goes above 80
  const top = data.some((r) => live.some((c) => Number(r[c] ?? 0) > 80))
    ? 100
    : 80

  const config = Object.fromEntries(
    live.map((c) => [
      c,
      { label: CHANNELS[c].label, color: `var(--channel-${c})` },
    ]),
  ) satisfies ChartConfig

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Not-helpful rate by week</CardTitle>
        <CardDescription>
          Share of rated answers marked not helpful, per channel, by week
          ending. Lower is better.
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
                domain={[0, top]}
                ticks={top === 100 ? [0, 25, 50, 75, 100] : [0, 20, 40, 60, 80]}
                tickFormatter={(v) => `${v}%`}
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
                          {value}%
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
