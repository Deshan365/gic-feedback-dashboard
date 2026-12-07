"use client"

import * as React from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  ChevronsUpDownIcon,
  DownloadIcon,
  EyeOffIcon,
  MessageSquareTextIcon,
  SearchIcon,
  Settings2Icon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useStored } from "@/lib/use-stored"
import { cn } from "@/lib/utils"
import {
  CHANNELS,
  DEPARTMENTS,
  deptOf,
  type FeedbackItem,
  NO_SOURCE,
  gaveNoReason,
  LANGS,
  NO_REASON,
  REASONS,
  type Reason,
  STATUSES,
  type Status,
  type Team,
  TEAMS,
  TOPIC_BY_ID,
} from "@/lib/data"

import {
  ChannelTag,
  fmt,
  RatingMark,
  reviewStatus,
  shortDept,
  StatusBadge,
} from "./shared"
import { REVIEW } from "@/lib/features"

export interface QueueFilters {
  rating: "all" | "up" | "down"
  reason: Reason | "all" | "none"
  dept: string | "all"
  topicId: string | "all"
  /** A status, or Flagged for one team: "flagged:content" */
  status: Status | `flagged:${Team}` | "all"
  hasComment: boolean
  unread: boolean
  q: string
}

export const DEFAULT_QUEUE: QueueFilters = {
  rating: "down",
  reason: "all",
  dept: "all",
  topicId: "all",
  // With review parked there are no statuses to filter on
  status: REVIEW ? "new" : "all",
  hasComment: false,
  unread: false,
  q: "",
}

const PAGE_SIZES = [10, 20, 50, 100]
const HIDDEN_KEY = "queue-hidden-columns"
const NONE_HIDDEN: string[] = []

/** Always with the year: the data runs across more than one year. */
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Colombo",
  })

const STATUS_ORDER = Object.keys(STATUSES) as Status[]
/** Helpful ratings with no review status sort after everything else. */
const statusRank = (i: FeedbackItem) => {
  const s = reviewStatus(i)
  return s ? STATUS_ORDER.indexOf(s) : STATUS_ORDER.length
}
const text = (a: string, b: string) => a.localeCompare(b, "en")

type Sort = { id: string; desc: boolean }
type CellContext = { onOpen: (id: string) => void; unread: boolean }

interface Column {
  id: string
  label: string
  /** Width class for the <col>. Leave out for the column that takes the rest. */
  width?: string
  headClass?: string
  cellClass?: string
  /** Labels for ascending and descending, in plain words. */
  sortLabels?: [string, string]
  compare?: (a: FeedbackItem, b: FeedbackItem) => number
  hideable?: boolean
  srOnly?: boolean
  cell: (i: FeedbackItem, ctx: CellContext) => React.ReactNode
}

const COLUMNS = (
  [
    {
      id: "received",
      label: "Received",
      width: "w-32",
      headClass: "pl-6",
      cellClass: "text-muted-foreground pl-6 tabular-nums whitespace-nowrap",
      sortLabels: ["Oldest first", "Newest first"],
      compare: (a, b) => text(a.createdAt, b.createdAt),
      cell: (i) => day(i.createdAt),
    },
    {
      id: "rating",
      label: "Rating",
      width: "w-12",
      srOnly: true,
      hideable: true,
      cell: (i) => <RatingMark rating={i.rating} />,
    },
    {
      id: "question",
      label: "Question and feedback",
      cell: (i, { onOpen, unread }) => (
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            {unread && (
              <span
                aria-hidden
                className="bg-primary size-2 shrink-0 rounded-full"
              />
            )}
            <button
              type="button"
              title={i.question}
              className={cn(
                "truncate text-left outline-none focus-visible:underline",
                unread ? "font-semibold" : "font-normal",
              )}
              onClick={(e) => {
                e.stopPropagation()
                onOpen(i.id)
              }}
            >
              {unread && <span className="sr-only">Unread: </span>}
              {i.question}
            </button>
          </div>
          <span className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
            {i.reason && <span className="shrink-0">{REASONS[i.reason]}</span>}
            {gaveNoReason(i) && <span className="shrink-0">{NO_REASON}</span>}
            {i.comment && (
              <>
                {i.rating === "down" && <span aria-hidden>·</span>}
                <MessageSquareTextIcon
                  className="size-3.5 shrink-0"
                  aria-label="Comment"
                />
                <span className="truncate" title={i.comment}>
                  {i.comment}
                </span>
              </>
            )}
            {i.rating === "up" && !i.comment && <span>No comment</span>}
          </span>
        </div>
      ),
    },
    {
      id: "dept",
      label: "Department",
      width: "w-56",
      sortLabels: ["A to Z", "Z to A"],
      compare: (a, b) => text(shortDept(deptOf(a)), shortDept(deptOf(b))),
      hideable: true,
      cell: (i) => {
        const dept = deptOf(i)
        return (
          <span
            title={dept}
            className={cn("block truncate", dept === NO_SOURCE && "text-bad")}
          >
            {shortDept(dept)}
          </span>
        )
      },
    },
    {
      id: "channel",
      label: "Channel",
      width: "w-36",
      sortLabels: ["A to Z", "Z to A"],
      compare: (a, b) =>
        text(CHANNELS[a.channel].label, CHANNELS[b.channel].label),
      hideable: true,
      cell: (i) => <ChannelTag channel={i.channel} />,
    },
    {
      id: "lang",
      label: "Language",
      width: "w-24",
      sortLabels: ["A to Z", "Z to A"],
      compare: (a, b) => text(LANGS[a.lang], LANGS[b.lang]),
      hideable: true,
      cell: (i) => LANGS[i.lang],
    },
    {
      id: "status",
      label: "Status",
      width: "w-44",
      headClass: "pr-6",
      cellClass: "pr-6",
      sortLabels: ["To review first", "Closed first"],
      compare: (a, b) => statusRank(a) - statusRank(b),
      hideable: true,
      cell: (i) => <StatusBadge status={reviewStatus(i)} team={i.team} />,
    },
  ] satisfies Column[] as Column[]
).filter((c) => REVIEW || c.id !== "status")

/** A header that opens a menu to sort or hide, as tablecn does. */
function ColumnHeader({
  col,
  sort,
  setSort,
  onHide,
}: {
  col: Column
  sort: Sort
  setSort: (s: Sort) => void
  onHide: () => void
}) {
  if (col.srOnly) return <span className="sr-only">{col.label}</span>
  if (!col.compare && !col.hideable)
    return (
      <span className="text-muted-foreground block truncate font-medium">
        {col.label}
      </span>
    )
  const active = sort.id === col.id
  const Icon = !active
    ? ChevronsUpDownIcon
    : sort.desc
      ? ArrowDownIcon
      : ArrowUpIcon
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "-ml-2.5 h-8 px-2.5 font-medium",
              active ? "text-foreground" : "text-muted-foreground",
            )}
          />
        }
      >
        {col.label}
        {col.compare && (
          <Icon data-icon="inline-end" className="text-muted-foreground" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        {col.compare && col.sortLabels && (
          <DropdownMenuGroup>
            {col.sortLabels.map((label, n) => {
              const desc = n === 1
              const on = active && sort.desc === desc
              return (
                <DropdownMenuCheckboxItem
                  key={label}
                  checked={on}
                  onCheckedChange={() =>
                    setSort(on ? DEFAULT_SORT : { id: col.id, desc })
                  }
                >
                  {desc ? <ArrowDownIcon /> : <ArrowUpIcon />}
                  {label}
                </DropdownMenuCheckboxItem>
              )
            })}
          </DropdownMenuGroup>
        )}
        {col.compare && col.hideable && <DropdownMenuSeparator />}
        {col.hideable && (
          <DropdownMenuItem onClick={onHide}>
            <EyeOffIcon />
            Hide column
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Column visibility, kept in this browser between visits. */
function ViewOptions({
  hidden,
  setHidden,
}: {
  hidden: string[]
  setHidden: (h: string[]) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
        <Settings2Icon data-icon="inline-start" />
        Columns
        {hidden.length > 0 && (
          <span className="text-muted-foreground tabular-nums">
            ({COLUMNS.length - hidden.length}/{COLUMNS.length})
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Show columns</DropdownMenuLabel>
          {COLUMNS.filter((c) => c.hideable).map((c) => (
            <DropdownMenuCheckboxItem
              key={c.id}
              checked={!hidden.includes(c.id)}
              onCheckedChange={(on) =>
                setHidden(
                  on ? hidden.filter((h) => h !== c.id) : [...hidden, c.id],
                )
              }
            >
              {c.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const DEFAULT_SORT: Sort = { id: "received", desc: true }

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled,
  className,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  disabled?: boolean
  className?: string
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(v) => onChange(v as T)}
      disabled={disabled}
    >
      <SelectTrigger size="sm" aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      {/* Grows past the trigger so longer options are not cut off */}
      <SelectContent className="w-auto min-w-(--anchor-width)">
        <SelectGroup>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

export function Queue({
  items,
  filters,
  setFilters,
  onOpen,
  isUnread,
}: {
  items: FeedbackItem[]
  filters: QueueFilters
  setFilters: (f: QueueFilters) => void
  onOpen: (id: string) => void
  /** Per reviewer: cleared when this reviewer opens the item. */
  isUnread: (i: FeedbackItem) => boolean
}) {
  const unreadCount = React.useMemo(
    () => items.filter(isUnread).length,
    [items, isUnread],
  )
  const [page, setPage] = React.useState(0)
  const [pageSize, setPageSize] = React.useState(20)
  const [sort, setSort] = React.useState<Sort>(DEFAULT_SORT)
  const [hidden, saveHidden] = useStored(HIDDEN_KEY, NONE_HIDDEN)
  const [exportNote, setExportNote] = React.useState("")
  const set = (patch: Partial<QueueFilters>) => {
    setPage(0)
    setFilters({ ...filters, ...patch })
  }

  const rows = React.useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return items.filter((i) => {
      if (filters.rating !== "all" && i.rating !== filters.rating) return false
      if (filters.reason === "none" && !gaveNoReason(i)) return false
      if (
        filters.reason !== "all" &&
        filters.reason !== "none" &&
        i.reason !== filters.reason
      )
        return false
      if (filters.topicId !== "all" && i.topicId !== filters.topicId)
        return false
      if (filters.dept !== "all" && deptOf(i) !== filters.dept) return false
      if (filters.status.startsWith("flagged:")) {
        if (i.status !== "flagged" || `flagged:${i.team}` !== filters.status)
          return false
      } else if (filters.status !== "all" && reviewStatus(i) !== filters.status)
        return false
      if (filters.hasComment && !i.comment) return false
      if (filters.unread && !isUnread(i)) return false
      if (
        q &&
        !(
          i.question.toLowerCase().includes(q) ||
          (i.questionEn ?? "").toLowerCase().includes(q) ||
          (i.comment ?? "").toLowerCase().includes(q) ||
          i.id.toLowerCase().includes(q)
        )
      )
        return false
      return true
    })
  }, [items, filters, isUnread])

  const sorted = React.useMemo(() => {
    const col = COLUMNS.find((c) => c.id === sort.id)
    if (!col?.compare) return rows
    const by = col.compare
    // Ties fall back to newest first so the order is stable
    return [...rows].sort(
      (a, b) =>
        (sort.desc ? by(b, a) : by(a, b)) || text(b.createdAt, a.createdAt),
    )
  }, [rows, sort])

  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  // The bar above can shrink the list while a later page is open
  const current = Math.min(page, pages - 1)
  const shown = sorted.slice(current * pageSize, (current + 1) * pageSize)
  const isDefault = JSON.stringify(filters) === JSON.stringify(DEFAULT_QUEUE)

  function exportCsv() {
    const head = [
      "id",
      "received",
      "channel",
      "language",
      "rating",
      "reason",
      "department",
      "topic",
      "question",
      "question_en",
      "comment",
      ...(REVIEW ? ["status", "flagged_for", "cause", "review_note"] : []),
      "assistant_version",
    ]
    const esc = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`
    const lines = sorted.map((i) =>
      [
        i.id,
        i.createdAt,
        i.channel,
        i.lang,
        i.rating,
        i.reason ? REASONS[i.reason] : gaveNoReason(i) ? NO_REASON : "",
        deptOf(i),
        TOPIC_BY_ID[i.topicId].name,
        i.question,
        i.questionEn,
        i.comment,
        ...(REVIEW
          ? [
              reviewStatus(i) ? STATUSES[i.status] : "",
              // A team picked but not yet flagged is not "flagged for"
              i.team && i.status !== "new" ? TEAMS[i.team] : "",
              i.cause,
              i.reviewNote,
            ]
          : []),
        i.assistantVersion,
      ]
        .map(esc)
        .join(","),
    )
    const csv = [head.join(","), ...lines].join("\n")
    // Sandboxed previews block downloads, so copy instead and say so
    if (window.self !== window.top) {
      navigator.clipboard
        .writeText(csv)
        .then(() =>
          setExportNote("Downloads are blocked in this preview. CSV copied."),
        )
        .catch(() => setExportNote("Export is not available in this preview."))
      return
    }
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8",
    })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "assistant-feedback.csv"
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const visible = COLUMNS.filter((c) => !hidden.includes(c.id))
  const from = rows.length ? current * pageSize + 1 : 0
  const to = Math.min(rows.length, (current + 1) * pageSize)

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar: search and filters on the left, view and export on the right */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-60">
          <SearchIcon
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <Input
            value={filters.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Search questions and comments"
            aria-label="Search questions and comments"
            className="h-8 pl-9"
          />
        </div>
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[filters.rating]}
          onValueChange={(v: string[]) => {
            const next = (v[0] ?? "all") as QueueFilters["rating"]
            set({
              rating: next,
              reason: next === "up" ? "all" : filters.reason,
            })
          }}
          aria-label="Rating"
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="down">
            <RatingMark rating="down" /> Not helpful
          </ToggleGroupItem>
          <ToggleGroupItem value="up">
            <RatingMark rating="up" /> Helpful
          </ToggleGroupItem>
        </ToggleGroup>
        <FilterSelect
          label="Reason"
          value={filters.reason}
          onChange={(reason) => set({ reason })}
          disabled={filters.rating === "up"}
          options={[
            { value: "all", label: "All reasons" },
            ...(Object.keys(REASONS) as Reason[]).map((r) => ({
              value: r,
              label: REASONS[r],
            })),
            { value: "none", label: NO_REASON },
          ]}
        />
        <FilterSelect
          label="Department"
          value={filters.dept}
          onChange={(dept) => set({ dept, topicId: "all" })}
          options={[
            { value: "all", label: "All departments" },
            ...DEPARTMENTS.map((d) => ({ value: d, label: d })),
            { value: NO_SOURCE, label: NO_SOURCE },
          ]}
        />
        {REVIEW && (
          <FilterSelect
            label="Status"
            value={filters.status}
            onChange={(status) => set({ status })}
            options={[
              ...(Object.keys(STATUSES) as Status[]).flatMap((s) => [
                { value: s, label: STATUSES[s] },
                // Each team's own list sits under Flagged
                ...(s === "flagged"
                  ? (Object.keys(TEAMS) as Team[]).map((t) => ({
                      value: `flagged:${t}` as const,
                      label: `Flagged: ${TEAMS[t]}`,
                    }))
                  : []),
              ]),
              { value: "all", label: "Any status" },
            ]}
          />
        )}
        <label className="flex h-8 items-center gap-2 px-1 text-sm">
          <Checkbox
            checked={filters.hasComment}
            onCheckedChange={(c) => set({ hasComment: Boolean(c) })}
          />
          Has a comment
        </label>
        <label className="flex h-8 items-center gap-2 px-1 text-sm">
          <Checkbox
            checked={filters.unread}
            onCheckedChange={(c) => set({ unread: Boolean(c) })}
          />
          Unread only
          <span className="text-muted-foreground tabular-nums">
            ({fmt(unreadCount)})
          </span>
        </label>
        {filters.topicId !== "all" && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => set({ topicId: "all" })}
            aria-label={`Remove topic filter: ${TOPIC_BY_ID[filters.topicId].name}`}
          >
            {TOPIC_BY_ID[filters.topicId].name}
            <XIcon data-icon="inline-end" />
          </Button>
        )}
        {!isDefault && (
          <Button variant="ghost" size="sm" onClick={() => set(DEFAULT_QUEUE)}>
            Reset
            <XIcon data-icon="inline-end" />
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2">
          {exportNote && (
            <span className="text-muted-foreground text-xs" role="status">
              {exportNote}
            </span>
          )}
          <ViewOptions hidden={hidden} setHidden={saveHidden} />
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={!rows.length}
          >
            <DownloadIcon data-icon="inline-start" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card className="py-0">
        <CardContent className="px-0">
          {/* Fixed layout: every column keeps its width and long text is
              cut to one line, so rows stay the same height. Narrow screens
              scroll sideways instead of wrapping. */}
          <Table className="w-[max(100%,72rem)] table-fixed">
            <colgroup>
              {visible.map((c) => (
                <col key={c.id} className={c.width} />
              ))}
            </colgroup>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {visible.map((c) => (
                  <TableHead
                    key={c.id}
                    className={cn("h-11", c.headClass)}
                    aria-sort={
                      sort.id === c.id
                        ? sort.desc
                          ? "descending"
                          : "ascending"
                        : undefined
                    }
                  >
                    <ColumnHeader
                      col={c}
                      sort={sort}
                      setSort={(next) => {
                        setPage(0)
                        setSort(next)
                      }}
                      onHide={() => saveHidden([...hidden, c.id])}
                    />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={visible.length}
                    className="text-muted-foreground h-40 text-center"
                  >
                    Nothing matches these filters.{" "}
                    <button
                      className="underline"
                      onClick={() => set(DEFAULT_QUEUE)}
                    >
                      Reset filters
                    </button>
                  </TableCell>
                </TableRow>
              )}
              {shown.map((i) => (
                <TableRow
                  key={i.id}
                  className="cursor-pointer"
                  onClick={() => onOpen(i.id)}
                >
                  {visible.map((c) => (
                    <TableCell
                      key={c.id}
                      className={cn("h-16 py-2", c.cellClass)}
                    >
                      {c.cell(i, { onOpen, unread: isUnread(i) })}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex flex-col-reverse items-center justify-between gap-3 text-sm sm:flex-row">
        <p className="text-muted-foreground tabular-nums" aria-live="polite">
          {rows.length
            ? `${fmt(from)} to ${fmt(to)} of ${fmt(rows.length)} ${rows.length === 1 ? "item" : "items"}`
            : "0 items"}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6">
          <div className="flex items-center gap-2">
            <span id="rows-per-page" className="whitespace-nowrap">
              Rows per page
            </span>
            <Select
              items={PAGE_SIZES.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
              value={String(pageSize)}
              onValueChange={(v) => {
                setPage(0)
                setPageSize(Number(v))
              }}
            >
              <SelectTrigger
                size="sm"
                aria-labelledby="rows-per-page"
                className="w-18"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {PAGE_SIZES.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <span className="whitespace-nowrap tabular-nums">
            Page {current + 1} of {pages}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              className="hidden sm:inline-flex"
              onClick={() => setPage(0)}
              disabled={current === 0}
              aria-label="First page"
            >
              <ChevronsLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setPage(Math.max(0, current - 1))}
              disabled={current === 0}
              aria-label="Previous page"
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setPage(Math.min(pages - 1, current + 1))}
              disabled={current >= pages - 1}
              aria-label="Next page"
            >
              <ChevronRightIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="hidden sm:inline-flex"
              onClick={() => setPage(pages - 1)}
              disabled={current >= pages - 1}
              aria-label="Last page"
            >
              <ChevronsRightIcon />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
