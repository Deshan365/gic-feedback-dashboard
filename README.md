# Assistant feedback dashboard (example)

A back-office dashboard for citizen feedback on AI assistant answers, across Sewa,
the GIC web portal and future channels (1919 voice is shown as "not live").
All data in `lib/data.ts` is invented sample data: 18 months, with Sewa going live part way and a two-week income tax content fault.

## Stack

Next.js 16 (App Router, static export) and shadcn/ui on preset `bdKQpKl9`:
Base UI, Maia style, zinc theme, lucide icons, Geist, inverted translucent menus.

> The preset could not be fetched from ui.shadcn.com in the build sandbox, so the
> preset's settings were applied by hand (`components.json`, `app/globals.css`,
> `components/ui/*` ported from the shadcn Base UI registry with Maia classes).
> On your machine you can refresh the UI components with
> `pnpm dlx shadcn@latest add <component> --overwrite`.

## Run

```bash
pnpm install
pnpm dev                    # http://localhost:3000
pnpm build                  # static export to out/
node preview/build.mjs      # one self-contained HTML in preview/dist/
```

## Where things are

- `components/dashboard/filter-bar.tsx`: date range, channel and languages, shared by both tabs
- `components/dashboard/overview.tsx`: headline numbers, reasons, departments, language, channel
- `components/dashboard/trend-card.tsx`: not-helpful ratings by week, per channel, as counts
- `components/dashboard/hover-info.tsx`: the detail behind a number (hover, tap or keyboard)
- `components/dashboard/queue.tsx`: review queue with filters, search, CSV export
- `components/dashboard/detail-sheet.tsx`: the full record for one piece of feedback, plus review (cause, team, actions, history)
- `lib/features.ts`: switches for parked features (review is off)
- `lib/data.ts`: types (`FeedbackItem` is the proposed record shape) and sample data

## Decisions

- **Thumb only, no form (4 Dec 2026).** A thumbs down counts as soon as it is pressed. The record still shows the question, the answer and its source, so reviewers can read what went wrong. The earlier chat is only there when the citizen submitted the form, since the portal says submitting shares the conversation.
- **Trend chart (7 Dec 2026).** "Not-helpful ratings by week": how many thumbs down each week, one line per channel, in 7-day weeks counted back from the end of the date range. Only whole weeks are drawn, since a part week would look like a dip. It shows counts, not a rate, because there is no reliable rate: citizens mostly rate when something went wrong. A channel with no ratings in a week has no point that week. Earlier versions (a share of ratings with a typical-range band, and a plain-language rewrite of it) were tried and set aside.
- **Review queue table (4 Dec 2026).** Follows tablecn: fixed column widths with one-line cells (long text is cut and shown in full on hover), sideways scroll on narrow screens, sort and hide from each column header, a Columns menu remembered in this browser, rows per page (10, 20, 50, 100) and first/last page buttons. Departments show a short name in the table and the full name everywhere else. Status is an outline badge with an icon. Dates always include the year.
- **Reviewer note (7 Dec 2026).** An optional free-text note under Status and Cause in the detail panel, up to 1,000 characters. It saves when the field loses focus or the panel closes, goes with the item when it is flagged and is in the CSV export as `review_note`. The hint asks reviewers not to copy in personal details.
- **Status and unread (7 Dec 2026).** Status only changes when a reviewer decides something (the statuses themselves were replaced by the review model below). "In review" was dropped and "New" became "To review". Seeing an item is tracked separately as an unread dot per reviewer, kept in this browser, which clears on opening and can be set back with Mark as unread. This follows Productboard (Unprocessed until marked), Linear Triage (stays until accepted or declined), Zendesk (New changes on assignment or update, not on viewing) and Front (unread per teammate, apart from status). Cause gained "Other", with a nudge to explain it in the note.
- **Cause is required (7 Dec 2026).** Cause starts on "Select a cause" with no "Not classified yet" option. Flagging stops with an inline error and moves focus to the missing field until a team and a cause are picked. Buttons stay enabled so the reason is shown, not guessed. No fix needed asks for neither (see team first below).
- **Departments table (7 Dec 2026).** A ranked-bars version was tried and set aside; the table stays. Its Open column is now "To review" to match the statuses.
- **Review model: flag for a team (7 Dec 2026).** GovTech admins review the feedback. Sending items to the department in the source was dropped, since the department is often not the right owner (about a third of open items cite no source and many causes are not content). A separate team fixes the issues, so an item is flagged for the Content team (content missing, wrong or outdated) or the Developer team (retrieval, wording, language handling). Statuses are To review, Flagged, Fixed and No fix needed. GovTech admins mark an item Fixed, with an optional line on what changed, and can Reopen a closed item. The Status dropdown was removed so every change goes through these actions and their rules. Each action is kept in a history on the item (who, when, which team). Helpful ratings stay in the queue (the rating filter defaults to Not helpful) with no status until someone acts on one. The queue can be filtered by team and the CSV has a `flagged_for` column.
- **Team first, then cause (7 Dec 2026).** The reviewer picks the team before what went wrong, and the cause list only holds that team's causes, so developer causes do not clutter the content list. Content team: Content missing, Content wrong or outdated, Other. Developer team: Right content not retrieved, Answer wording, Language handling, Slow answer, Failed to answer or error, Other. Slow answer and Failed to answer are new. No fix needed is its own path: it needs no team or cause and records "Not an issue"; Reopen clears that. A flagged item can be moved to the other team, which is logged as "Moved to" in the history; the cause clears unless the new team has it too (Other), and the panel asks for a new one.
- **Not built yet.** Flagging says the team is told, but no notification is sent in this example; the real system needs it (email or the team's own tracker). Also open from the scenario run: grouping repeated questions, raising reports with personal details faster and showing when a citizen changes a rating after review.
- **Review parked (7 Dec 2026).** The review scope still felt incomplete, so it is switched off in `lib/features.ts` (`REVIEW = false`) with the code kept in place. The detail panel shows the record only, with Mark as unread. Also hidden while parked, since nothing can change them: the Status column and filter, the review fields in the CSV, the To review tile and the departments To review column. The queue tab's count shows unread items instead. The decisions above on review, teams and causes describe the parked version.
