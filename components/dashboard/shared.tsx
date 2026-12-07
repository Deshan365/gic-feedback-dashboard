"use client"

import {
  CircleCheckIcon,
  CircleDotIcon,
  CircleSlashIcon,
  FlagIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  CHANNELS,
  type Channel,
  type FeedbackItem,
  NO_SOURCE,
  type Rating,
  STATUSES,
  type Status,
  type Team,
  TODAY,
} from "@/lib/data"
import { REVIEW } from "@/lib/features"

export const pct = (n: number, d: number) =>
  d === 0 ? "–" : `${Math.round((n / d) * 100)}%`

export const fmt = (n: number) => n.toLocaleString("en-LK")

/** Not-helpful feedback nobody has decided on yet. */
export const isOpen = (i: FeedbackItem) =>
  i.rating === "down" && i.status === "new"

/**
 * Helpful ratings need no decision, so they have no review status until
 * someone acts on one (flags, closes or reopens it). Everything else shows
 * its status.
 */
export const reviewStatus = (i: FeedbackItem): Status | null =>
  i.rating === "up" && !i.history?.length ? null : i.status

/** Sample data: not-helpful items from the last 3 days start unread. */
export const startsUnread = (i: FeedbackItem) =>
  (REVIEW ? isOpen(i) : i.rating === "down") &&
  TODAY.getTime() - new Date(i.createdAt).getTime() <= 3 * 86400000

export function formatDate(iso: string, withTime = false) {
  const d = new Date(iso)
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Colombo",
  })
}

export function RatingMark({
  rating,
  withLabel = false,
  className,
}: {
  rating: Rating
  withLabel?: boolean
  className?: string
}) {
  const Icon = rating === "up" ? ThumbsUpIcon : ThumbsDownIcon
  const label = rating === "up" ? "Helpful" : "Not helpful"
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm",
        rating === "up" ? "text-good" : "text-bad",
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      {withLabel ? (
        <span className="text-foreground">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  )
}

export function ChannelTag({ channel }: { channel: Channel }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={{ background: `var(--channel-${channel})` }}
      />
      {CHANNELS[channel].label}
    </span>
  )
}

/** The department, tagged from the source the answer cited. */
export function DeptTag({
  dept,
  className,
}: {
  dept: string
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-auto max-w-full justify-start py-0.5 text-left font-normal whitespace-normal",
        dept === NO_SOURCE && "text-bad border-dashed",
        className,
      )}
    >
      {dept}
    </Badge>
  )
}

const statusIcon: Record<Status, typeof CircleDotIcon> = {
  new: CircleDotIcon,
  flagged: FlagIcon,
  fixed: CircleCheckIcon,
  "no-action": CircleSlashIcon,
}

const TEAM_SHORT: Record<Team, string> = {
  content: "Content",
  developer: "Developer",
}

/** Outline badge with an icon, so state never rests on fill colour alone. */
export function StatusBadge({
  status,
  team,
}: {
  status: Status | null
  team?: Team
}) {
  if (status === null)
    return (
      <span className="text-muted-foreground" title="Helpful, no review needed">
        –<span className="sr-only">No review needed</span>
      </span>
    )
  const Icon = statusIcon[status]
  const closed = status === "fixed" || status === "no-action"
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 gap-1.5 bg-transparent px-2 font-normal",
        closed && "text-muted-foreground",
        status === "new" && "font-medium",
      )}
    >
      <Icon aria-hidden className="text-muted-foreground" />
      {status === "flagged" && team
        ? `Flagged: ${TEAM_SHORT[team]}`
        : STATUSES[status]}
    </Badge>
  )
}

/** Short department names for tight spaces. The full name goes in a title. */
const DEPT_SHORT: Record<string, string> = {
  "Department of Immigration and Emigration": "Immigration and Emigration",
  "Department of Motor Traffic": "Motor Traffic",
  "Department of the Registrar of Companies": "Registrar of Companies",
  "Inland Revenue Department": "Inland Revenue",
  "National Transport Medical Institute": "Transport Medical Institute",
  "Provincial Department of Motor Traffic": "Provincial Motor Traffic",
  "Registrar General's Department": "Registrar General",
}
export const shortDept = (dept: string) => DEPT_SHORT[dept] ?? dept

/** Renders masked personal details as visible tokens, not silent gaps. */
export function MaskedText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+ removed\])/g)
  return (
    <>
      {parts.map((p, i) =>
        /^\[[^\]]+ removed\]$/.test(p) ? (
          <span
            key={i}
            className="bg-muted text-muted-foreground rounded px-1 py-0.5 font-mono text-xs"
            title="Personal detail removed before storage"
          >
            {p.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}
