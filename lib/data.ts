// Sample data for the assistant feedback dashboard. Everything here is invented
// for illustration: no real citizen questions, fees or chat records.

export type Channel = "sewa" | "web" | "voice"
export type Rating = "up" | "down"
export type Reason = "wrong" | "unclear" | "personal" | "not-asked" | "other"
export type Lang = "en" | "si" | "ta"
/** "new" is shown as "To review": nobody has decided what to do yet. */
export type Status = "new" | "flagged" | "fixed" | "no-action"
/** The team a flagged item is waiting on. */
export type Team = "content" | "developer"
export type Cause =
  | "missing"
  | "outdated"
  | "retrieval"
  | "wording"
  | "language"
  | "slow"
  | "error"
  | "other"
  | "none"

export const CHANNELS: Record<
  Channel,
  { label: string; short: string; live: boolean; note?: string }
> = {
  sewa: { label: "Sewa app", short: "Sewa", live: true },
  web: { label: "GIC web portal", short: "Web", live: true },
  voice: {
    label: "1919 voice",
    short: "Voice",
    live: false,
    note: "Phase 2, not live yet",
  },
}

export const REASONS: Record<Reason, string> = {
  wrong: "Wrong answer",
  unclear: "Unclear answer",
  personal: "Asking for personal details",
  "not-asked": "Not what I asked",
  other: "Other",
}

/** The thumb counts as soon as it is pressed, so a reason can be missing. */
export const NO_REASON = "No reason given"

/** Not helpful, but the citizen picked no reason. */
export const gaveNoReason = (i: { rating: Rating; reason?: Reason }) =>
  i.rating === "down" && !i.reason

export const LANGS: Record<Lang, string> = {
  en: "English",
  si: "Sinhala",
  ta: "Tamil",
}

export const STATUSES: Record<Status, string> = {
  new: "To review",
  flagged: "Flagged",
  fixed: "Fixed",
  "no-action": "No fix needed",
}

export const TEAMS: Record<Team, string> = {
  content: "Content team",
  developer: "Developer team",
}

/**
 * The causes each team picks from. The team is chosen first, so each list
 * only holds what that team fixes. Other is in both; Not an issue is in
 * neither, since closing an item needs no team.
 */
export const TEAM_CAUSES: Record<Team, Cause[]> = {
  content: ["missing", "outdated", "other"],
  developer: ["retrieval", "wording", "language", "slow", "error", "other"],
}

/** The team a cause belongs to, for the sample data. Other belongs to both. */
export function teamFor(cause?: Cause): Team | undefined {
  if (!cause || cause === "other") return undefined
  return (Object.keys(TEAM_CAUSES) as Team[]).find((t) =>
    TEAM_CAUSES[t].includes(cause),
  )
}

/** One step in an item's review, newest last. */
export interface HistoryEntry {
  at: string // ISO
  by: string
  /** "moved" is a flagged item handed to the other team. */
  action: "flagged" | "moved" | "fixed" | "no-action" | "reopened"
  team?: Team
  /** What changed, when marking it fixed. */
  note?: string
}

export const CAUSES: Record<Cause, string> = {
  missing: "Content missing",
  outdated: "Content wrong or outdated",
  retrieval: "Right content, not retrieved",
  wording: "Answer wording",
  language: "Language handling",
  slow: "Slow answer",
  error: "Failed to answer or error",
  other: "Other",
  none: "Not an issue",
}

export interface Source {
  title: string
  dept: string // the department that owns this document
  version: string
  updated: string
}

export interface Topic {
  id: string
  name: string
  questions: Record<Lang, string[]>
  translations: Record<string, string>
  answer: string
  sources: Source[]
  // tuning for the sample: how often answers on this topic are rated helpful
  helpfulBias: number
}

export const TOPICS: Topic[] = [
  {
    id: "nic",
    name: "National identity card",
    questions: {
      en: [
        "How do I replace a lost NIC?",
        "Can I apply for the new digital NIC online?",
        "My NIC has the wrong address. How do I change it?",
      ],
      si: ["ජාතික හැඳුනුම්පත නැති වුණොත් අලුත් එකක් ගන්නේ කොහොමද?"],
      ta: ["தேசிய அடையாள அட்டை தொலைந்தால் என்ன செய்வது?"],
    },
    translations: {
      "ජාතික හැඳුනුම්පත නැති වුණොත් අලුත් එකක් ගන්නේ කොහොමද?":
        "If I lose my national identity card, how do I get a new one?",
      "தேசிய அடையாள அட்டை தொலைந்தால் என்ன செய்வது?":
        "What should I do if I lose my national identity card?",
    },
    answer:
      "I couldn't find official guidance on replacing a lost NIC. You can contact the Department for Registration of Persons or call 1919 for help.",
    sources: [],
    helpfulBias: 0.3,
  },
  {
    id: "passport",
    name: "Passport",
    questions: {
      en: [
        "How long does a one-day passport renewal take?",
        "What documents do I need to renew my passport?",
        "Can I renew my passport at a Divisional Secretariat?",
      ],
      si: ["ගමන් බලපත්‍රයක් අලුත් කරන්න කොච්චර කාලයක් යනවද?"],
      ta: ["கடவுச்சீட்டை புதுப்பிக்க எவ்வளவு நாள் ஆகும்?"],
    },
    translations: {
      "ගමන් බලපත්‍රයක් අලුත් කරන්න කොච්චර කාලයක් යනවද?":
        "How long does it take to renew a passport?",
      "கடவுச்சீட்டை புதுப்பிக்க எவ்வளவு நாள் ஆகும்?":
        "How many days does it take to renew a passport?",
    },
    answer:
      "To renew your passport, complete the application form, bring your current passport and your NIC, and book an appointment. One-day service is available at the head office for an additional fee.",
    sources: [
      {
        title: "Passport renewal: who can apply",
        dept: "Department of Immigration and Emigration",
        version: "v4",
        updated: "12 Oct 2026",
      },
      {
        title: "One-day and normal service",
        dept: "Department of Immigration and Emigration",
        version: "v2",
        updated: "03 Jun 2026",
      },
    ],
    helpfulBias: 0.62,
  },
  {
    id: "driving",
    name: "Driving licence",
    questions: {
      en: [
        "How do I renew an expired driving licence?",
        "What is the medical requirement for a driving licence?",
        "Can I add a vehicle class to my licence?",
      ],
      si: ["රියදුරු බලපත්‍රය අලුත් කරන්නේ කොහොමද?"],
      ta: ["ஓட்டுநர் உரிமத்தை எப்படி புதுப்பிப்பது?"],
    },
    translations: {
      "රියදුරු බලපත්‍රය අලුත් කරන්නේ කොහොමද?": "How do I renew my driving licence?",
      "ஓட்டுநர் உரிமத்தை எப்படி புதுப்பிப்பது?": "How do I renew my driving licence?",
    },
    answer:
      "Renew your driving licence at the Department of Motor Traffic with a medical certificate from the National Transport Medical Institute, your current licence and your NIC.",
    sources: [
      {
        title: "Renewing a driving licence",
        dept: "Department of Motor Traffic",
        version: "v3",
        updated: "21 Aug 2026",
      },
      {
        title: "Medical certificate (NTMI)",
        dept: "National Transport Medical Institute",
        version: "v1",
        updated: "14 Jan 2026",
      },
    ],
    helpfulBias: 0.58,
  },
  {
    id: "birth",
    name: "Birth certificate",
    questions: {
      en: [
        "How do I get a copy of my birth certificate?",
        "How do I correct a spelling mistake on a birth certificate?",
      ],
      si: ["උප්පැන්න සහතිකයේ පිටපතක් ගන්නේ කොහොමද?"],
      ta: ["பிறப்புச் சான்றிதழின் நகலை எப்படி பெறுவது?"],
    },
    translations: {
      "උප්පැන්න සහතිකයේ පිටපතක් ගන්නේ කොහොමද?":
        "How do I get a copy of my birth certificate?",
      "பிறப்புச் சான்றிதழின் நகலை எப்படி பெறுவது?":
        "How do I get a copy of my birth certificate?",
    },
    answer:
      "You can request a certified copy of a birth certificate from the Divisional Secretariat where the birth was registered, or online through the eCertificate service.",
    sources: [
      {
        title: "Certified copies of civil registrations",
        dept: "Registrar General's Department",
        version: "v5",
        updated: "02 Sep 2026",
      },
    ],
    helpfulBias: 0.7,
  },
  {
    id: "tax",
    name: "Income tax",
    questions: {
      en: [
        "Do I need to register for a TIN?",
        "When is the deadline for the annual tax return?",
        "How do I pay APIT online?",
      ],
      si: [],
      ta: ["வருமான வரி கோப்பை எப்படி திறப்பது?"],
    },
    translations: {
      "வருமான வரி கோப்பை எப்படி திறப்பது?": "How do I open an income tax file?",
    },
    answer:
      "Individuals can register for a Taxpayer Identification Number (TIN) online through the Inland Revenue Department's RAMIS portal using their NIC.",
    sources: [
      {
        title: "Registering for a TIN",
        dept: "Inland Revenue Department",
        version: "v2",
        updated: "30 Jul 2026",
      },
      {
        title: "Annual return deadlines",
        dept: "Inland Revenue Department",
        version: "v1",
        updated: "11 Feb 2025",
      },
    ],
    helpfulBias: 0.5,
  },
  {
    id: "business",
    name: "Business registration",
    questions: {
      en: [
        "How do I register a private limited company?",
        "How long does company name approval take?",
      ],
      si: [],
      ta: [],
    },
    translations: {},
    answer:
      "Register a private limited company online through the eROC portal: reserve the name, submit Form 1 with the articles of association, then pay the registration fee.",
    sources: [
      {
        title: "Company registration with eROC",
        dept: "Department of the Registrar of Companies",
        version: "v3",
        updated: "18 Sep 2026",
      },
    ],
    helpfulBias: 0.66,
  },
  {
    id: "revenue",
    name: "Revenue licence",
    questions: {
      en: [
        "Can I renew my vehicle revenue licence online?",
        "What documents do I need for a revenue licence?",
      ],
      si: ["වාහන ආදායම් බලපත්‍රය online අලුත් කරන්න පුළුවන්ද?"],
      ta: [],
    },
    translations: {
      "වාහන ආදායම් බලපත්‍රය online අලුත් කරන්න පුළුවන්ද?":
        "Can I renew my vehicle revenue licence online?",
    },
    answer:
      "In most provinces you can renew a vehicle revenue licence online with a valid insurance certificate and emission test report. Some provinces still require a visit to the Divisional Secretariat.",
    sources: [
      {
        title: "Renewing a revenue licence",
        dept: "Provincial Department of Motor Traffic",
        version: "v2",
        updated: "05 Mar 2026",
      },
    ],
    helpfulBias: 0.55,
  },
  {
    id: "citizenship",
    name: "Citizenship",
    questions: {
      en: [
        "How do I apply for dual citizenship?",
        "How do I register my child born abroad as a citizen?",
      ],
      si: [],
      ta: [],
    },
    translations: {},
    answer:
      "Apply for dual citizenship at the Department of Immigration and Emigration with the application form, your birth certificate and proof of your other citizenship.",
    sources: [
      {
        title: "Dual citizenship: how to apply",
        dept: "Department of Immigration and Emigration",
        version: "v2",
        updated: "19 May 2026",
      },
    ],
    helpfulBias: 0.48,
  },
  {
    id: "vehicle",
    name: "Vehicle registration",
    questions: {
      en: [
        "How do I transfer a vehicle to a new owner?",
        "How do I replace a lost vehicle registration certificate?",
      ],
      si: [],
      ta: [],
    },
    translations: {},
    answer:
      "To transfer a vehicle, the new owner submits the transfer form, the registration certificate and both owners' NIC copies to the Department of Motor Traffic.",
    sources: [
      {
        title: "Transfer of vehicle ownership",
        dept: "Department of Motor Traffic",
        version: "v2",
        updated: "08 Apr 2026",
      },
    ],
    helpfulBias: 0.45,
  },
]

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]))

/** Feedback on an answer that cited nothing has no department to go to. */
export const NO_SOURCE = "No source cited"

/** The first source cited decides the department. */
export const deptOf = (i: { sources: Source[] }) =>
  i.sources[0]?.dept ?? NO_SOURCE

export const DEPARTMENTS = [
  ...new Set(TOPICS.filter((t) => t.sources.length).map(deptOf)),
].sort()

export interface FeedbackItem {
  id: string
  createdAt: string // ISO
  channel: Channel
  rating: Rating
  reason?: Reason
  comment?: string
  lang: Lang
  topicId: string
  question: string
  questionEn?: string
  answer: string
  answerLang: Lang
  sources: Source[]
  /** Everything before this answer. Shared only when the form is submitted. */
  earlier?: { question: string; answer: string }[]
  status: Status
  cause?: Cause
  /** The reviewer's own note. Goes with the item when it is flagged. */
  reviewNote?: string
  /** The team picked in review. A flagged item is waiting on it. */
  team?: Team
  history?: HistoryEntry[]
  replaced?: { from: Rating; at: string }
  assistantVersion: string
  appVersion: string
  responseMs: number
  chatRef: string
}

/** Finished answers per day, so any date range can be counted exactly. */
export interface DailyVolume {
  day: string // ISO, start of day in Colombo
  channel: Channel
  lang: Lang
  answers: number
}

// ---------------------------------------------------------------------------
// Deterministic generator

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261130)
// A second stream, so what it decides leaves the rest of the sample as it was
const formRand = mulberry32(20261203)
const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
function weighted<T extends string>(w: Record<T, number>): T {
  const entries = Object.entries(w) as [T, number][]
  const total = entries.reduce((s, [, v]) => s + v, 0)
  let r = rand() * total
  for (const [k, v] of entries) {
    if ((r -= v) <= 0) return k
  }
  return entries[0][0]
}

export const TODAY = new Date("2026-11-30T12:00:00+05:30")
/** Eighteen months of sample history. */
export const WEEKS = 78

const COMMENTS: Record<Reason | "up", string[]> = {
  wrong: [
    "The fee it gave is not what the office charged me.",
    "It said I can do this online but the site says I must visit.",
    "This information is old. The process changed this year.",
    "The office address in the answer is wrong.",
    "Gave me the steps for a new application, not a renewal.",
  ],
  unclear: [
    "Too long, I couldn't find what to bring.",
    "Which office do I go to? It doesn't say.",
    "I asked in Sinhala and got the answer in English.",
    "I asked in Tamil and the answer came in English.",
    "Too many document links, I don't know which one to read.",
  ],
  personal: [
    "Why is it asking for my NIC number? I just wanted information.",
    "It asked me to type my phone number [phone removed]. I didn't want to.",
    "Asked for my date of birth before answering.",
  ],
  "not-asked": [
    "I asked about a lost card, it told me about a new application.",
    "I wanted the time it takes, not the documents.",
    "Answered a different question.",
    "I asked about the digital NIC, it talked about the old card.",
  ],
  other: [
    "The link to the form didn't open.",
    "It stopped halfway through the answer.",
    "Took too long to answer on mobile data.",
    "The text is too small on my phone.",
    "I need to talk to a person about this.",
  ],
  up: [
    "Clear steps, thank you.",
    "Saved me a trip to the office.",
    "Good, the document list was useful.",
    "Quick and simple.",
    "Helpful, but please add the office hours.",
  ],
}

/** Assistant releases: the week each went live and how it changed quality. */
const RELEASES = [
  { week: 0, version: "1.0.0", lift: -0.1 },
  { week: 14, version: "1.1.0", lift: -0.06 },
  { week: 30, version: "1.2.0", lift: -0.05 },
  { week: 48, version: "1.3.0", lift: -0.02 },
  { week: WEEKS - 3, version: "1.4.0", lift: 0 },
]
const releaseIn = (w: number) =>
  [...RELEASES].reverse().find((r) => w >= r.week)!

/** Sewa got the assistant later than the web portal. */
const SEWA_LAUNCH = 30
/** Income tax answers went wrong for two weeks before the content was fixed. */
const TAX_OUTAGE = [58, 59]
const PASSPORT_FIX = WEEKS - 6

/** Midnight in Colombo, `daysAgo` days before today. */
export function startOfDay(daysAgo: number) {
  return new Date(
    new Date("2026-11-30T00:00:00+05:30").getTime() - daysAgo * 86400000,
  )
}

function weekStart(i: number) {
  // i = 0 is the oldest week
  return startOfDay((WEEKS - i) * 7 - 1)
}

export type EventKind = "release" | "content" | "channel"

/** Things that happened, so a change on a chart can be read against them. */
export const EVENTS: { at: string; label: string; kind: EventKind }[] = [
  ...RELEASES.slice(1).map((r) => ({
    at: weekStart(r.week).toISOString(),
    label: `Assistant ${r.version}`,
    kind: "release" as const,
  })),
  {
    at: weekStart(SEWA_LAUNCH).toISOString(),
    label: "Sewa app goes live",
    kind: "channel" as const,
  },
  {
    at: weekStart(TAX_OUTAGE[1] + 1).toISOString(),
    label: "Income tax content fixed",
    kind: "content" as const,
  },
  {
    at: weekStart(PASSPORT_FIX).toISOString(),
    label: "Passport content updated",
    kind: "content" as const,
  },
].sort((a, b) => a.at.localeCompare(b.at))

export const DAILY_VOLUME: DailyVolume[] = []
export const FEEDBACK: FeedbackItem[] = []

/**
 * Sample review state. The generator's older statuses map onto today's:
 * "sent" becomes Flagged for the team the cause points to, and every
 * decision gets a history entry a few days after the feedback came in.
 */
function reviewOf(
  status: Status | "sent" | "review",
  cause: Cause | undefined,
  rating: Rating,
  created: Date,
): Pick<FeedbackItem, "status" | "team" | "history" | "cause"> {
  // Half-reviewed: a team and cause picked, nothing decided yet
  if (status === "review" || status === "new")
    return cause === "none"
      ? { status: "new", cause: undefined }
      : { status: "new", cause, team: teamFor(cause) }
  if (rating === "up") return { status: "no-action" }
  const day = (n: number) =>
    new Date(
      Math.min(created.getTime() + n * 86400000, TODAY.getTime()),
    ).toISOString()
  const by = "GovTech admin"
  const team = teamFor(cause)
  if (status === "no-action" || !team)
    return {
      status: "no-action",
      history: [{ at: day(2), by, action: "no-action" }],
    }
  const flagged = { at: day(2), by, action: "flagged" as const, team }
  if (status === "sent") return { status: "flagged", team, history: [flagged] }
  return {
    status: "fixed",
    team,
    history: [flagged, { at: day(9), by, action: "fixed" }],
  }
}

const VOLUME_SHARE: Record<Lang, number> = { en: 0.64, si: 0.26, ta: 0.1 }

function splitVolume(start: Date, channel: Channel, answers: number) {
  // Cumulative rounding, so the parts always add up to the week's total
  let done = 0
  let seen = 0
  for (let d = 0; d < 7; d++) {
    for (const l of ["en", "si", "ta"] as Lang[]) {
      seen += (answers / 7) * VOLUME_SHARE[l]
      const n = Math.round(seen) - done
      done += n
      DAILY_VOLUME.push({
        day: new Date(start.getTime() + d * 86400000).toISOString(),
        channel,
        lang: l,
        answers: n,
      })
    }
  }
}

;(() => {
  let n = 0
  for (let w = 0; w < WEEKS; w++) {
    const start = weekStart(w)
    for (const channel of ["sewa", "web"] as Channel[]) {
      if (channel === "sewa" && w < SEWA_LAUNCH) continue
      const base = channel === "sewa" ? 600 : 1350
      // Sewa launched the assistant later and is still growing
      const growth =
        channel === "sewa" ? 1 + (w - SEWA_LAUNCH) * 0.025 : 1 + w * 0.0045
      const answers = Math.round(base * growth * (0.9 + rand() * 0.2))
      splitVolume(start, channel, answers)
      // In-app prompts get rated more often than the web widget
      const rateOfFeedback = channel === "sewa" ? 0.062 : 0.038
      const count = Math.round(answers * rateOfFeedback * (0.85 + rand() * 0.3))
      for (let i = 0; i < count; i++) {
        const created = new Date(
          start.getTime() + rand() * 7 * 24 * 3600 * 1000,
        )
        if (created > TODAY) continue
        const outage = TAX_OUTAGE.includes(w)
        const topic = pick(
          TOPICS.flatMap((t) =>
            Array(
              outage && t.id === "tax"
                ? 8
                : t.id === "nic"
                  ? 5
                  : t.id === "passport"
                    ? 5
                    : t.id === "driving"
                      ? 4
                      : 2,
            ).fill(t),
          ),
        ) as Topic
        let lang: Lang = weighted({ en: 0.58, si: 0.3, ta: 0.12 })
        if (topic.questions[lang].length === 0) lang = "en"
        // The assistant answers Sinhala and Tamil questions in English
        // (retrieval is English-only), which drags their ratings down.
        let pUp = topic.helpfulBias
        if (lang !== "en") pUp -= 0.22
        if (topic.id === "passport" && w >= PASSPORT_FIX) pUp += 0.15
        if (outage && topic.id === "tax") pUp -= 0.4
        pUp += releaseIn(w).lift
        if (channel === "web") pUp -= 0.04
        const rating: Rating = rand() < pUp ? "up" : "down"
        let reason: Reason | undefined
        if (rating === "down") {
          if (lang !== "en") {
            reason = weighted({
              unclear: 0.5,
              "not-asked": 0.3,
              wrong: 0.15,
              personal: 0.05,
            })
          } else if (topic.id === "nic") {
            reason = weighted({
              "not-asked": 0.4,
              wrong: 0.35,
              unclear: 0.15,
              personal: 0.1,
            })
          } else {
            reason = weighted({
              wrong: 0.38,
              unclear: 0.32,
              "not-asked": 0.22,
              personal: 0.08,
            })
          }
        }
        let comment: string | undefined
        const commentChance = rating === "down" ? 0.42 : 0.14
        if (rand() < commentChance) {
          let pool = COMMENTS[reason ?? "up"]
          if (reason === "unclear") {
            pool = pool.filter((c) =>
              lang === "si"
                ? !c.includes("Tamil")
                : lang === "ta"
                  ? !c.includes("Sinhala")
                  : !c.includes("I asked in"),
            )
          }
          comment = pick(pool)
          if (reason === "wrong" && topic.id === "nic" && rand() < 0.3) {
            comment =
              "My card number [NIC removed] was rejected and the answer didn't help."
          }
        }
        if (rating === "down") {
          // The portal's form is optional: some citizens only press the thumb,
          // some write a comment without picking a reason
          const r = formRand()
          if (r < 0.27) {
            reason = undefined
            comment = undefined
          } else if (r < 0.33 && comment) {
            reason = undefined
          } else if (r < 0.42) {
            reason = "other"
            comment =
              formRand() < 0.7
                ? COMMENTS.other[Math.floor(formRand() * COMMENTS.other.length)]
                : undefined
          }
        }
        const question = pick(topic.questions[lang])
        const ageDays = (TODAY.getTime() - created.getTime()) / 86400000
        let status: Status | "sent" | "review" = "new"
        if (rating === "down") {
          if (ageDays > 21)
            status = weighted({
              fixed: 0.45,
              "no-action": 0.25,
              sent: 0.25,
              review: 0.05,
            })
          else if (ageDays > 7)
            status = weighted({ sent: 0.4, review: 0.3, fixed: 0.1, new: 0.2 })
          else status = weighted({ new: 0.8, review: 0.2 })
        } else {
          status = ageDays > 14 ? "no-action" : "new"
        }
        // In the sample, items that cited nothing were left waiting
        if (status === "sent" && topic.sources.length === 0) status = "review"
        let cause: Cause | undefined
        if (rating === "down" && status !== "new") {
          if (lang !== "en" && rand() < 0.6) cause = "language"
          else if (topic.id === "nic") cause = "missing"
          else
            cause = weighted({
              outdated: 0.3,
              retrieval: 0.3,
              wording: 0.25,
              none: 0.15,
            })
        }
        const hasPrev = rand() < 0.35
        const otherTopicQ = pick(topic.questions.en)
        const shared = Boolean(reason || comment)
        const turns = topic.questions.en
          .filter((x) => x !== question && x !== otherTopicQ)
          .slice(0, Math.floor(formRand() * 3))
        const shortAnswer = topic.answer.split(". ")[0] + "."
        FEEDBACK.push({
          id: `FB-${(10421 + n).toString()}`,
          createdAt: created.toISOString(),
          channel,
          rating,
          reason,
          comment,
          lang,
          topicId: topic.id,
          question,
          questionEn: topic.translations[question],
          answer: topic.answer,
          answerLang: "en",
          sources: topic.sources,
          earlier:
            shared && hasPrev && otherTopicQ !== question
              ? [...turns, otherTopicQ].map((x) => ({
                  question: x,
                  answer: shortAnswer,
                }))
              : undefined,
          cause,
          ...reviewOf(status, cause, rating, created),
          replaced:
            rand() < 0.04
              ? {
                  from: rating === "up" ? "down" : "up",
                  at: new Date(
                    created.getTime() - 60000 * (2 + rand() * 20),
                  ).toISOString(),
                }
              : undefined,
          assistantVersion: `gic-rag ${releaseIn(w).version}`,
          appVersion:
            channel === "sewa"
              ? pick([
                  "Sewa 2.3.1 (Android)",
                  "Sewa 2.3.1 (iOS)",
                  "Sewa 2.2.8 (Android)",
                ])
              : "Web 1.9.0",
          responseMs: Math.round(6000 + rand() * 24000),
          chatRef:
            "c_" +
            Math.floor(rand() * 0xffffff)
              .toString(16)
              .padStart(6, "0"),
        })
        n++
      }
    }
  }
  // Sample only: give the two newer developer causes some items, without
  // changing the random sequence the rest of the data comes from
  for (const i of FEEDBACK) {
    if (i.cause !== "wording" && i.cause !== "retrieval") continue
    if (i.responseMs > 26000) i.cause = "slow"
    else if (i.cause === "wording" && i.responseMs < 7500) i.cause = "error"
  }
  FEEDBACK.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})()
