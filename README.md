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
- `components/dashboard/trend-card.tsx`: thumbs down as a share of ratings by day, week or month, with the typical range, events and ratings per point
- `components/dashboard/hover-info.tsx`: the detail behind a number (hover, tap or keyboard)
- `components/dashboard/queue.tsx`: review queue with filters, search, CSV export
- `components/dashboard/detail-sheet.tsx`: the full record for one piece of feedback, plus triage
- `lib/data.ts`: types (`FeedbackItem` is the proposed record shape) and sample data

## Decisions

- **Thumb only, no form (4 Dec 2026).** A thumbs down counts as soon as it is pressed. The record still shows the question, the answer and its source, so reviewers can read what went wrong. The earlier chat is only there when the citizen submitted the form, since the portal says submitting shares the conversation.
- **Trend chart (7 Dec 2026).** "Not-helpful ratings by week": how many thumbs down each week, one line per channel, in 7-day weeks counted back from the end of the date range. Only whole weeks are drawn, since a part week would look like a dip. It shows counts, not a rate, because there is no reliable rate: citizens mostly rate when something went wrong. A channel with no ratings in a week has no point that week. Earlier versions (a share of ratings with a typical-range band, and a plain-language rewrite of it) were tried and set aside.
- **Review queue table (4 Dec 2026).** Follows tablecn: fixed column widths with one-line cells (long text is cut and shown in full on hover), sideways scroll on narrow screens, sort and hide from each column header, a Columns menu remembered in this browser, rows per page (10, 20, 50, 100) and first/last page buttons. Departments show a short name in the table and the full name everywhere else. Status is an outline badge with an icon. Dates always include the year.
- **Reviewer note (7 Dec 2026).** An optional free-text note under Status and Cause in the detail panel, up to 1,000 characters. It saves when the field loses focus or the panel closes, goes with the item when sent to a department and is in the CSV export as `review_note`. The hint asks reviewers not to copy in personal details.
- **Status and unread (7 Dec 2026).** Status only changes when a reviewer decides something: To review, Sent to department, Fixed or No action needed. "In review" was dropped and "New" became "To review". Seeing an item is tracked separately as an unread dot per reviewer, kept in this browser, which clears on opening and can be set back with Mark as unread. This follows Productboard (Unprocessed until marked), Linear Triage (stays until accepted or declined), Zendesk (New changes on assignment or update, not on viewing) and Front (unread per teammate, apart from status). Cause gained "Other", with a nudge to explain it in the note.
- **Cause is required (7 Dec 2026).** Cause starts on "Select a cause" with no "Not classified yet" option. For a not-helpful item, changing the status, Send to department and No action needed all stop with an inline error and move focus to Cause until one is picked. Buttons stay enabled so the reason is shown, not guessed. A helpful rating needs no cause; No action needed records it as "Not an issue".
- **Departments table (7 Dec 2026).** A ranked-bars version was tried and set aside; the table stays. Its Open column is now "To review" to match the statuses.
