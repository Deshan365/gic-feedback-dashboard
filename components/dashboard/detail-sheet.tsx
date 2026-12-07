"use client"

import * as React from "react"
import {
  FileTextIcon,
  LanguagesIcon,
  RepeatIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  CAUSES,
  type Cause,
  CHANNELS,
  deptOf,
  type FeedbackItem,
  LANGS,
  NO_SOURCE,
  gaveNoReason,
  NO_REASON,
  REASONS,
  STATUSES,
  type Status,
  TOPIC_BY_ID,
} from "@/lib/data"

import {
  ChannelTag,
  DeptTag,
  formatDate,
  MaskedText,
  RatingMark,
  StatusBadge,
} from "./shared"

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Meta({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  )
}

/** Kept locally while typing and saved when the field loses focus. */
function ReviewNote({
  value,
  onSave,
  sendable,
}: {
  value: string
  onSave: (v: string) => void
  sendable: boolean
}) {
  const [draft, setDraft] = React.useState(value)
  const id = React.useId()
  // Closing the panel straight from the field skips the blur, so save on close too
  const latest = React.useRef({ draft, value, onSave })
  React.useEffect(() => {
    latest.current = { draft, value, onSave }
  })
  React.useEffect(
    () => () => {
      const { draft, value, onSave } = latest.current
      if (draft.trim() !== value) onSave(draft.trim())
    },
    [],
  )
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-muted-foreground text-xs">
        Note (optional)
      </label>
      <Textarea
        id={id}
        value={draft}
        maxLength={1000}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft.trim() !== value) onSave(draft.trim())
        }}
        placeholder="What you found, or what the department should change"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-muted-foreground text-xs">
        {sendable
          ? "Other reviewers see this, and it goes with the item if you send it to the department."
          : "Other reviewers see this."}{" "}
        Do not include the citizen&apos;s personal details.
      </p>
    </div>
  )
}

export function DetailSheet({
  item,
  open,
  onOpenChange,
  onUpdate,
  onMarkUnread,
}: {
  item: FeedbackItem | undefined
  open: boolean
  onOpenChange: (o: boolean) => void
  onUpdate: (id: string, patch: Partial<FeedbackItem>) => void
  onMarkUnread: (id: string) => void
}) {
  // A not-helpful item needs a cause before anything else can happen to it
  const [missingCauseFor, setMissingCauseFor] = React.useState<string | null>(
    null,
  )
  const causeRef = React.useRef<HTMLButtonElement>(null)
  if (!item) return null
  const needsCause = item.rating === "down" && !item.cause
  const causeError = needsCause && missingCauseFor === item.id
  const decide = (patch: Partial<FeedbackItem>) => {
    if (needsCause) {
      setMissingCauseFor(item.id)
      causeRef.current?.focus()
      return
    }
    onUpdate(item.id, patch)
  }
  const topic = TOPIC_BY_ID[item.topicId]
  const dept = deptOf(item)
  const langMismatch = item.answerLang !== item.lang

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b pr-14">
          <div className="flex flex-wrap items-center gap-2">
            <RatingMark
              rating={item.rating}
              withLabel
              className="font-medium"
            />
            {(item.reason || gaveNoReason(item)) && (
              <>
                <span className="text-muted-foreground" aria-hidden>
                  ·
                </span>
                <span className="text-sm font-medium">
                  {item.reason ? REASONS[item.reason] : NO_REASON}
                </span>
              </>
            )}
            <StatusBadge status={item.status} />
          </div>
          <SheetTitle className="sr-only">Feedback {item.id}</SheetTitle>
          <SheetDescription>
            {item.id} · {formatDate(item.createdAt, true)} ·{" "}
            {CHANNELS[item.channel].label} · Asked in {LANGS[item.lang]}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-7 overflow-y-auto p-6">
          <Section title="What the citizen said">
            {item.comment ? (
              <blockquote className="border-foreground/20 border-l-2 pl-3 text-sm">
                <MaskedText text={item.comment} />
              </blockquote>
            ) : (
              <p className="text-muted-foreground text-sm">
                {item.reason
                  ? "No comment left."
                  : `Only pressed thumbs ${item.rating}. The form was not submitted.`}
              </p>
            )}
            {item.replaced && (
              <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <RepeatIcon className="size-3.5" aria-hidden />
                Changed from{" "}
                {item.replaced.from === "up" ? "helpful" : "not helpful"} (
                {formatDate(item.replaced.at, true)}). Only the latest is
                counted.
              </p>
            )}
          </Section>

          <Section title="The exchange">
            {item.earlier && (
              <details className="text-muted-foreground group rounded-2xl border p-3 text-sm">
                <summary className="cursor-pointer select-none">
                  Earlier in this chat ({item.earlier.length}{" "}
                  {item.earlier.length === 1 ? "question" : "questions"})
                </summary>
                <ol className="mt-2 flex flex-col gap-3">
                  {item.earlier.map((turn) => (
                    <li key={turn.question} className="flex flex-col gap-1.5">
                      <p>
                        <span className="font-medium">Q:</span> {turn.question}
                      </p>
                      <p>
                        <span className="font-medium">A:</span> {turn.answer}
                      </p>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            <div className="bg-muted rounded-2xl p-4">
              <p className="text-muted-foreground mb-1 text-xs">Question</p>
              <p className="text-sm font-medium" lang={item.lang}>
                {item.question}
              </p>
              {item.questionEn && (
                <p className="text-muted-foreground mt-2 flex items-start gap-1.5 text-xs">
                  <LanguagesIcon
                    className="mt-px size-3.5 shrink-0"
                    aria-hidden
                  />
                  <span>
                    Machine translation:{" "}
                    <span className="text-foreground">{item.questionEn}</span>
                  </span>
                </p>
              )}
            </div>

            <div className="rounded-2xl border p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-muted-foreground text-xs">
                  Answer · {item.assistantVersion}
                </p>
                {langMismatch && (
                  <Badge
                    variant="outline"
                    className="text-bad gap-1 font-normal"
                  >
                    <TriangleAlertIcon aria-hidden />
                    Answered in {LANGS[item.answerLang]}
                  </Badge>
                )}
              </div>
              <p className="text-sm leading-relaxed">{item.answer}</p>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground text-xs">Sources cited</p>
              {item.sources.length === 0 ? (
                <p className="text-bad flex items-center gap-1.5 text-sm">
                  <TriangleAlertIcon className="size-4" aria-hidden />
                  No approved content found for this question
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {item.sources.map((s) => (
                    <li
                      key={s.title}
                      className="flex items-center gap-2 text-sm"
                    >
                      <FileTextIcon
                        className="text-muted-foreground size-4 shrink-0"
                        aria-hidden
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        {s.title}
                        <span className="text-muted-foreground text-xs">
                          {s.dept}
                        </span>
                      </span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {s.version} · updated {s.updated}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>

          <Section title="Context">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
              <Meta label="Channel">
                <ChannelTag channel={item.channel} />
              </Meta>
              <Meta label="App">{item.appVersion}</Meta>
              <Meta label="Topic">{topic.name}</Meta>
              <Meta label="Department">
                <DeptTag dept={dept} className="mt-0.5" />
              </Meta>
              <Meta label="Response time">
                {(item.responseMs / 1000).toFixed(1)} s
              </Meta>
              <Meta label="Chat reference">
                <span className="font-mono text-xs">{item.chatRef}</span>
              </Meta>
            </dl>
            <p className="text-muted-foreground flex items-start gap-1.5 text-xs">
              <ShieldCheckIcon
                className="mt-px size-3.5 shrink-0"
                aria-hidden
              />
              Personal details are removed before storage. The chat reference is
              not linked to a citizen account.
            </p>
          </Section>

          <Separator />

          <Section title="Review">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-muted-foreground text-xs">Status</span>
                <Select
                  items={(Object.keys(STATUSES) as Status[]).map((s) => ({
                    value: s,
                    label: STATUSES[s],
                  }))}
                  value={item.status}
                  onValueChange={(v) => decide({ status: v as Status })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(Object.keys(STATUSES) as Status[]).map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUSES[s]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="text-muted-foreground text-xs">
                  Cause (reviewer&apos;s call)
                </span>
                <Select
                  items={(Object.keys(CAUSES) as Cause[]).map((c) => ({
                    value: c,
                    label: CAUSES[c],
                  }))}
                  value={item.cause ?? null}
                  onValueChange={(v) =>
                    v && onUpdate(item.id, { cause: v as Cause })
                  }
                >
                  <SelectTrigger
                    ref={causeRef}
                    className="w-full"
                    aria-invalid={causeError || undefined}
                    aria-describedby={causeError ? "cause-error" : undefined}
                  >
                    <SelectValue placeholder="Select a cause" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(Object.keys(CAUSES) as Cause[]).map((c) => (
                        <SelectItem key={c} value={c}>
                          {CAUSES[c]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </label>
            </div>
            {causeError && (
              <p
                id="cause-error"
                role="alert"
                className="text-destructive text-sm font-medium"
              >
                Select a cause before you change the status, send this to the
                department or close it.
              </p>
            )}
            <p className="text-muted-foreground text-xs">
              The citizen&apos;s reason says what they felt. The cause says what
              actually went wrong, so fixes go to the right team.
            </p>
            {item.cause === "other" && !item.reviewNote && (
              <p className="text-muted-foreground text-xs">
                You picked Other. Say what went wrong in the note, so the list
                of causes can grow if the same thing keeps coming up.
              </p>
            )}
            <ReviewNote
              key={item.id}
              value={item.reviewNote ?? ""}
              onSave={(reviewNote) =>
                onUpdate(item.id, { reviewNote: reviewNote || undefined })
              }
              sendable={item.rating === "down" && dept !== NO_SOURCE}
            />
            {dept === NO_SOURCE && item.rating === "down" && (
              <p className="text-muted-foreground text-xs">
                The answer cited no source, so there is no department to send
                this to.
              </p>
            )}
          </Section>
        </div>

        <SheetFooter className="flex-row justify-end gap-2 border-t">
          <Button
            variant="ghost"
            className="mr-auto"
            onClick={() => onMarkUnread(item.id)}
          >
            Mark as unread
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              decide({
                status: "no-action",
                // A helpful rating needs no cause, so record it as not an issue
                ...(item.rating === "up" && !item.cause
                  ? { cause: "none" as const }
                  : {}),
              })
            }
            disabled={item.status === "no-action"}
          >
            No action needed
          </Button>
          <Button
            onClick={() => decide({ status: "sent" })}
            disabled={
              item.status === "sent" ||
              item.rating === "up" ||
              dept === NO_SOURCE
            }
          >
            Send to department
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
