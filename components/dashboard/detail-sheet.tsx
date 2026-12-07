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
import { Input } from "@/components/ui/input"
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
  type HistoryEntry,
  LANGS,
  gaveNoReason,
  NO_REASON,
  REASONS,
  type Team,
  TEAMS,
  TEAM_CAUSES,
  TOPIC_BY_ID,
} from "@/lib/data"

import {
  ChannelTag,
  DeptTag,
  formatDate,
  MaskedText,
  RatingMark,
  reviewStatus,
  StatusBadge,
} from "./shared"
import { REVIEW } from "@/lib/features"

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
}: {
  value: string
  onSave: (v: string) => void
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
        placeholder="What you found, or what the team should change"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-muted-foreground text-xs">
        Other reviewers and the team it is flagged for see this. Do not include
        the citizen&apos;s personal details.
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
  // Flagging needs a team, then a cause from that team's list
  const [missing, setMissing] = React.useState<{
    id: string
    what: "cause" | "team"
  } | null>(null)
  const [fixNote, setFixNote] = React.useState({ id: "", text: "" })
  const causeRef = React.useRef<HTMLButtonElement>(null)
  const teamRef = React.useRef<HTMLButtonElement>(null)
  if (!item) return null

  const status = reviewStatus(item)
  const down = item.rating === "down"
  const team = item.team
  const causes = team ? TEAM_CAUSES[team] : []
  // Only a cause from the picked team's list counts
  const cause =
    item.cause && causes.includes(item.cause) ? item.cause : undefined
  // Closed with no team: the reviewer found nothing to fix
  const notAnIssue = status === "no-action" && !team
  // Each error clears as soon as the missing value is picked
  const teamError = missing?.id === item.id && missing.what === "team" && !team
  const causeError =
    missing?.id === item.id && missing.what === "cause" && !cause
  const note = fixNote.id === item.id ? fixNote.text : ""
  // Nothing decided yet: a not-helpful item to review, or any helpful one
  const undecided = status === "new" || status === null

  const log = (entry: Omit<HistoryEntry, "at" | "by">) => [
    ...(item.history ?? []),
    { at: new Date().toISOString(), by: "You", ...entry },
  ]
  const ask = (what: "cause" | "team") => {
    setMissing({ id: item.id, what })
    ;(what === "cause" ? causeRef : teamRef).current?.focus()
  }
  const flag = () => {
    if (!team) return ask("team")
    if (!cause) return ask("cause")
    onUpdate(item.id, {
      status: "flagged",
      history: log({ action: "flagged", team }),
    })
  }
  const noFix = () =>
    onUpdate(item.id, {
      status: "no-action",
      // Closed before flagging: nothing was wrong, so no team or cause.
      // Closed after flagging: the team looked and will not change it.
      ...(item.status === "flagged"
        ? {}
        : { team: undefined, cause: "none" as const }),
      history: log({ action: "no-action" }),
    })
  const markFixed = () => {
    onUpdate(item.id, {
      status: "fixed",
      history: log({ action: "fixed", note: note.trim() || undefined }),
    })
    setFixNote({ id: "", text: "" })
  }
  const reopen = () =>
    onUpdate(item.id, {
      status: "new",
      ...(item.cause === "none" ? { cause: undefined } : {}),
      history: log({ action: "reopened" }),
    })
  const pickTeam = (t: Team) => {
    if (t === team) return
    // A new team starts its own list, so an earlier error no longer applies
    setMissing(null)
    onUpdate(item.id, {
      team: t,
      // The old cause stays only if the new team has it too (Other)
      cause:
        item.cause && TEAM_CAUSES[t].includes(item.cause)
          ? item.cause
          : undefined,
      // A flagged item handed over is logged, so the move can be traced
      ...(item.status === "flagged"
        ? { history: log({ action: "moved", team: t }) }
        : {}),
    })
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
            {REVIEW && <StatusBadge status={status} team={item.team} />}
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

          {/* Review is parked: see lib/features.ts */}
          {REVIEW && (
            <>
              <Separator />

              <Section title="Review">
                {notAnIssue ? (
                  <p className="text-sm">
                    Closed as not an issue. Reopen it to flag it for a team.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5 text-sm">
                      <span className="text-muted-foreground text-xs">
                        {undecided
                          ? down
                            ? "Team to flag for"
                            : "Team, if it needs a fix"
                          : "Flagged for"}
                      </span>
                      <Select
                        items={(Object.keys(TEAMS) as Team[]).map((t) => ({
                          value: t,
                          label: TEAMS[t],
                        }))}
                        value={team ?? null}
                        onValueChange={(v) => v && pickTeam(v as Team)}
                        disabled={status === "fixed" || status === "no-action"}
                      >
                        <SelectTrigger
                          ref={teamRef}
                          className="w-full"
                          aria-invalid={teamError || undefined}
                          aria-describedby={
                            teamError ? "review-error" : undefined
                          }
                        >
                          <SelectValue placeholder="Select a team" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {(Object.keys(TEAMS) as Team[]).map((t) => (
                              <SelectItem key={t} value={t}>
                                {TEAMS[t]}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm">
                      <span className="text-muted-foreground text-xs">
                        What went wrong
                      </span>
                      <Select
                        items={causes.map((c) => ({
                          value: c,
                          label: CAUSES[c],
                        }))}
                        value={cause ?? null}
                        onValueChange={(v) =>
                          v && onUpdate(item.id, { cause: v as Cause })
                        }
                        disabled={
                          !team || status === "fixed" || status === "no-action"
                        }
                      >
                        <SelectTrigger
                          ref={causeRef}
                          className="w-full"
                          aria-invalid={causeError || undefined}
                          aria-describedby={
                            causeError ? "review-error" : undefined
                          }
                        >
                          <SelectValue
                            placeholder={
                              team ? "Select a cause" : "Pick a team first"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {causes.map((c) => (
                              <SelectItem key={c} value={c}>
                                {CAUSES[c]}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </label>
                  </div>
                )}
                {(causeError || teamError) && (
                  <p
                    id="review-error"
                    role="alert"
                    className="text-destructive text-sm font-medium"
                  >
                    {teamError
                      ? "Select the team that should look into this."
                      : `Select what went wrong for the ${team ? TEAMS[team] : "team"}.`}
                  </p>
                )}
                {status === "flagged" && !cause && !causeError && (
                  <p className="text-sm font-medium">
                    Moved to the {team ? TEAMS[team] : "other team"}. Select
                    what went wrong from its list.
                  </p>
                )}
                {!notAnIssue && (
                  <p className="text-muted-foreground text-xs">
                    {undecided && team && cause
                      ? `Flagging adds this to the ${TEAMS[team]}\u2019s list and lets them know.`
                      : undecided && down
                        ? "Pick the team that owns the fix, then what went wrong. If nothing needs fixing, choose No fix needed: it needs no team."
                        : "The citizen\u2019s reason says what they felt. The cause says what actually went wrong."}
                  </p>
                )}
                {item.cause === "other" && !item.reviewNote && (
                  <p className="text-muted-foreground text-xs">
                    You picked Other. Say what went wrong in the note, so the
                    list of causes can grow if the same thing keeps coming up.
                  </p>
                )}
                <ReviewNote
                  key={item.id}
                  value={item.reviewNote ?? ""}
                  onSave={(reviewNote) =>
                    onUpdate(item.id, { reviewNote: reviewNote || undefined })
                  }
                />
                {item.status === "flagged" && (
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="text-muted-foreground text-xs">
                      What changed (optional)
                    </span>
                    <Input
                      value={note}
                      maxLength={300}
                      onChange={(e) =>
                        setFixNote({ id: item.id, text: e.target.value })
                      }
                      placeholder="For example, fees updated on the passport page"
                    />
                    <span className="text-muted-foreground text-xs">
                      Saved with Mark as fixed. Check the answer is right before
                      you mark it.
                    </span>
                  </label>
                )}
              </Section>
            </>
          )}

          {REVIEW && item.history && item.history.length > 0 && (
            <Section title="History">
              <ol className="flex flex-col gap-2.5">
                {[...item.history].reverse().map((h, n) => (
                  <li key={`${h.at}-${n}`} className="flex flex-col text-sm">
                    <span>
                      {h.action === "flagged"
                        ? `Flagged for ${h.team ? TEAMS[h.team] : "a team"}`
                        : h.action === "moved"
                          ? `Moved to ${h.team ? TEAMS[h.team] : "another team"}`
                          : h.action === "fixed"
                            ? "Marked as fixed"
                            : h.action === "no-action"
                              ? "Closed: no fix needed"
                              : "Reopened"}
                      {h.note && (
                        <span className="text-muted-foreground">
                          {" "}
                          &ldquo;{h.note}&rdquo;
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {h.by} · {formatDate(h.at, true)}
                    </span>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </div>

        <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
          <Button
            variant="ghost"
            className="mr-auto"
            onClick={() => onMarkUnread(item.id)}
          >
            Mark as unread
          </Button>
          {REVIEW && (
            <>
              {undecided && (
                <>
                  {down && (
                    <Button variant="outline" onClick={noFix}>
                      No fix needed
                    </Button>
                  )}
                  <Button variant={down ? "default" : "outline"} onClick={flag}>
                    {team ? `Flag for ${TEAMS[team]}` : "Flag for a team"}
                  </Button>
                </>
              )}
              {status === "flagged" && (
                <>
                  <Button variant="outline" onClick={noFix}>
                    No fix needed
                  </Button>
                  <Button onClick={markFixed}>Mark as fixed</Button>
                </>
              )}
              {(status === "fixed" || status === "no-action") && (
                <Button variant="outline" onClick={reopen}>
                  Reopen
                </Button>
              )}
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
