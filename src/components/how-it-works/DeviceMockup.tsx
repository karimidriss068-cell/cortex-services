"use client";

import { useEffect, useRef, type ReactNode } from "react";
import LogoMark from "@/components/LogoMark";
import SampleBadge from "@/components/home/SampleBadge";
import { getActiveStage, subscribeActiveStage } from "@/lib/howItWorks/activeStage";

// The Kortex dashboard on a laptop with the mobile app beside it — the one
// visual for all seven /how-it-works stages. Pure HTML/CSS device frames
// (no images, no WebGL). Every figure, name and invoice here is SAMPLE data,
// labeled with a SampleBadge inside each screen state.
//
// Each stage has its own dashboard view and phone view. The sticky desktop
// mockup renders all seven of each, stacked, and shows one by setting
// data-stage on its root (group/mock): the views and the sidebar highlight
// key off that attribute in CSS, so a stage change is a single DOM write
// with a short crossfade — no React re-render. The fade collapses to an
// instant swap under prefers-reduced-motion (motion-reduce:transition-none).

// ---------------------------------------------------------------------------
// Icons: the same thin line-art style as StageChapter.tsx's StageIcon (24px
// viewBox, 1.4 stroke, round caps). Connections / Reminders / Call Log /
// Payments / Reports are traced from StageIcon's connect / email / call /
// payment / reporting glyphs.
// ---------------------------------------------------------------------------
type IconName =
  | "overview"
  | "connections"
  | "invoices"
  | "customers"
  | "reminders"
  | "calls"
  | "payments"
  | "reports"
  | "check"
  | "sms"
  | "flag";

const ICON_PATHS: Record<IconName, ReactNode> = {
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  connections: (
    <>
      <path d="M8 12h8" />
      <path d="M9.5 6.5 7 4 4 7l2.5 2.5" />
      <path d="M14.5 17.5 17 20l3-3-2.5-2.5" />
    </>
  ),
  invoices: (
    <>
      <path d="M6.5 3.5h7.5l3.5 3.5v13.5h-11z" />
      <path d="M14 3.5V7h3.5" />
      <path d="M9 12h6M9 15.5h4.5" />
    </>
  ),
  customers: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5" />
    </>
  ),
  reminders: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="M4 7l8 6 8-6" />
    </>
  ),
  calls: (
    <path d="M5 4.5c1.2 0 2.4.3 2.7 1.2l.9 2.5c.2.6 0 1.3-.5 1.7l-1.4 1.2a11 11 0 0 0 5.2 5.2l1.2-1.4c.4-.5 1.1-.7 1.7-.5l2.5.9c.9.3 1.2 1.5 1.2 2.7 0 1.6-1.3 2.9-2.9 2.6C9.6 19.9 4.1 14.4 3.4 8.4 3.1 6.8 4.4 4.5 5 4.5z" />
  ),
  payments: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="1.5" />
      <path d="M3 10h18" />
      <path d="M7 14.5h4" />
    </>
  ),
  reports: <path d="M4 20V10M10 20V6M16 20v-8M20 20V4" />,
  check: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.2l2.4 2.4 4.6-5" />
    </>
  ),
  sms: (
    <>
      <path d="M4 5.5h16v10H9l-3.5 3v-3H4z" />
      <path d="M7.5 9.5h9M7.5 12.5h5.5" />
    </>
  ),
  flag: (
    <>
      <path d="M5.5 20.5V4" />
      <path d="M5.5 4.5h11l-2.5 4 2.5 4h-11" />
    </>
  ),
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Stage switching. Tailwind only generates classes it finds written out in
// full, so the per-stage variants are listed literally.
// ---------------------------------------------------------------------------
const VIEW_ON = [
  "group-data-[stage=0]/mock:visible group-data-[stage=0]/mock:opacity-100",
  "group-data-[stage=1]/mock:visible group-data-[stage=1]/mock:opacity-100",
  "group-data-[stage=2]/mock:visible group-data-[stage=2]/mock:opacity-100",
  "group-data-[stage=3]/mock:visible group-data-[stage=3]/mock:opacity-100",
  "group-data-[stage=4]/mock:visible group-data-[stage=4]/mock:opacity-100",
  "group-data-[stage=5]/mock:visible group-data-[stage=5]/mock:opacity-100",
  "group-data-[stage=6]/mock:visible group-data-[stage=6]/mock:opacity-100",
];
const NAV_ON = [
  "group-data-[stage=0]/mock:bg-accent/15 group-data-[stage=0]/mock:text-foreground",
  "group-data-[stage=1]/mock:bg-accent/15 group-data-[stage=1]/mock:text-foreground",
  "group-data-[stage=2]/mock:bg-accent/15 group-data-[stage=2]/mock:text-foreground",
  "group-data-[stage=3]/mock:bg-accent/15 group-data-[stage=3]/mock:text-foreground",
  "group-data-[stage=4]/mock:bg-accent/15 group-data-[stage=4]/mock:text-foreground",
  "group-data-[stage=5]/mock:bg-accent/15 group-data-[stage=5]/mock:text-foreground",
  "group-data-[stage=6]/mock:bg-accent/15 group-data-[stage=6]/mock:text-foreground",
];

/** "all" = every stage's view stacked (sticky mockup); a number = just that one. */
type Show = "all" | number;

const STACKED = "invisible opacity-0 transition-[opacity,visibility] duration-300 motion-reduce:transition-none";

/** Stack the views for `show` in one grid cell. */
// One minmax(0,1fr) track: the cell is exactly the screen's width, so a view
// wraps/truncates to fit instead of widening the grid to its content.
function Views({ views, show, className = "" }: { views: ReactNode[]; show: Show; className?: string }) {
  if (show !== "all") return <div className={`grid min-h-0 grid-cols-[minmax(0,1fr)] ${className}`}>{views[show]}</div>;
  return (
    <div className={`grid min-h-0 grid-cols-[minmax(0,1fr)] ${className}`}>
      {views.map((view, i) => (
        <div key={i} className={`col-start-1 row-start-1 min-h-0 ${STACKED} ${VIEW_ON[i]}`}>
          {view}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dashboard (laptop screen). The screen is a size container, so each view
// reflows to the laptop's width — compact below @xl (phones, 1024px
// desktops), roomy above — instead of being scaled into unreadable text.
// ---------------------------------------------------------------------------
// Sidebar: which stage highlights each item (Overview is never "active").
const NAV: { label: string; icon: IconName; stage?: number }[] = [
  { label: "Overview", icon: "overview" },
  { label: "Connections", icon: "connections", stage: 0 },
  { label: "Invoices", icon: "invoices", stage: 1 },
  { label: "Customers", icon: "customers", stage: 4 },
  { label: "Reminders", icon: "reminders", stage: 2 },
  { label: "Call Log", icon: "calls", stage: 3 },
  { label: "Payments", icon: "payments", stage: 5 },
  { label: "Reports", icon: "reports", stage: 6 },
];
const URLS = ["connections", "invoices", "reminders/4821", "calls", "customers/dan-k", "payments", "reports/weekly"];

const card = "rounded-md border border-border bg-surface @xl:rounded-lg";
const label = "font-mono text-[8px] uppercase tracking-wider text-muted @xl:text-[10px]";
const pill = "inline-block whitespace-nowrap rounded-full border px-1.5 py-px font-mono text-[8px] uppercase tracking-wide @xl:px-2 @xl:text-[10px]";
const PILL = {
  violet: "border-accent/40 text-accent",
  solid: "border-accent/50 bg-accent/15 text-foreground",
  gold: "border-gold/50 bg-gold/10 text-gold",
  muted: "border-border text-muted",
};

function ViewHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate font-serif text-sm leading-tight text-foreground @xl:text-xl">{title}</p>
        <p className="mt-0.5 truncate font-mono text-[8px] uppercase tracking-widest text-muted @xl:text-[10px]">{sub}</p>
      </div>
      <SampleBadge />
    </div>
  );
}

function Screen({ children }: { children: ReactNode }) {
  return <div className="h-full bg-background p-2.5 @xl:p-5">{children}</div>;
}

// SAMPLE data throughout — consistent across views and with the stage copy.
const DASHBOARD_VIEWS: ReactNode[] = [
  // 1 · Connect
  <Screen key="connect">
    <ViewHeader title="Connections" sub="Import open invoices" />
    <div className="mt-2 grid grid-cols-3 gap-1.5 @xl:mt-4 @xl:gap-3">
      {[
        { name: "QuickBooks", status: "Connecting…", on: true },
        { name: "Xero", status: "Available" },
        { name: "CSV upload", status: "Drop a file" },
      ].map((p) => (
        <div
          key={p.name}
          className={`rounded-md border px-2 py-2 @xl:rounded-lg @xl:px-3 @xl:py-3 ${p.on ? "border-gold/50 bg-gold/5" : "border-border bg-surface"}`}
        >
          <p className="truncate text-[10px] text-foreground @xl:text-[13px]">{p.name}</p>
          <p className={`mt-0.5 truncate ${label} ${p.on ? "text-gold" : ""}`}>{p.status}</p>
          {p.on && (
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-border">
              <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-accent to-gold" />
            </div>
          )}
        </div>
      ))}
    </div>
    <div className={`mt-2 flex flex-col gap-1 px-2.5 py-2 font-mono text-[9px] text-foreground/85 @xl:mt-4 @xl:gap-2 @xl:px-3 @xl:py-3 @xl:text-[11px] ${card}`}>
      <p className="flex items-center gap-1.5">
        <Icon name="check" className="h-3 w-3 shrink-0 text-gold @xl:h-3.5 @xl:w-3.5" /> Handshake established
      </p>
      <p className="truncate text-muted">Importing open invoices… 182 found</p>
      <p className="hidden truncate text-muted @xl:block">3 accounts linked · sync every 6 hours</p>
    </div>
  </Screen>,

  // 2 · Monitor
  <Screen key="monitor">
    <ViewHeader title="Overdue Invoices" sub="14 in active follow-up" />
    <div className="mt-2 overflow-hidden rounded-md border border-border @xl:mt-4 @xl:rounded-lg">
      <div className={`grid grid-cols-[1fr_auto_auto] gap-3 border-b border-border bg-surface/60 px-2.5 py-1 @xl:grid-cols-[1.3fr_0.8fr_0.7fr_1fr] @xl:px-3 @xl:py-1.5 ${label}`}>
        <span>Client</span>
        <span className="text-right">Amount</span>
        <span className="hidden text-right @xl:block">Overdue</span>
        <span className="text-right">Status</span>
      </div>
      {[
        { client: "Rosa A.", inv: "#4821", amount: "$6,700", days: "1 day", status: "Newly overdue", tone: PILL.gold, flag: true },
        { client: "Dan K.", inv: "#3318", amount: "$4,280", days: "38 days", status: "Tier 2", tone: PILL.solid },
        { client: "Marcus T.", inv: "#5102", amount: "$11,000", days: "61 days", status: "Call next", tone: PILL.violet },
        { client: "Lena P.", inv: "#5190", amount: "$2,400", days: "—", status: "Paid early", tone: PILL.muted },
      ].map((row, i) => (
        <div
          key={row.inv}
          className={`${i === 3 ? "hidden @md:grid" : "grid"} grid-cols-[1fr_auto_auto] items-center gap-3 border-t border-border px-2.5 py-1 first-of-type:border-t-0 @xl:grid-cols-[1.3fr_0.8fr_0.7fr_1fr] @xl:px-3 @xl:py-2 ${
            row.flag ? "border-l-2 border-l-gold bg-gold/[0.07]" : ""
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate text-[10px] text-foreground @xl:text-[13px]">
            {row.flag && <Icon name="flag" className="h-3 w-3 shrink-0 text-gold" />}
            {row.client} <span className="font-mono text-[8px] text-muted @xl:text-[11px]">{row.inv}</span>
          </span>
          <span className="text-right font-mono text-[9px] tabular-nums text-foreground @xl:text-[12px]">{row.amount}</span>
          <span className="hidden text-right font-mono text-[12px] tabular-nums text-muted @xl:block">{row.days}</span>
          <span className="text-right">
            <span className={`${pill} ${row.tone}`}>{row.status}</span>
          </span>
        </div>
      ))}
    </div>
  </Screen>,

  // 3 · Email agent
  <Screen key="email">
    <ViewHeader title="Reminders" sub="Invoice #4821 · attempt 1 of 3" />
    <div className={`mt-2 overflow-hidden @xl:mt-4 ${card}`}>
      <div className="border-b border-border px-2.5 py-1.5 @xl:px-4 @xl:py-2.5">
        <p className="truncate text-[9px] text-muted @xl:text-[11px]">
          To <span className="text-foreground/90">rosa.a@example.com</span>
        </p>
        <p className="truncate text-[10px] text-foreground @xl:text-[13px]">Invoice #4821 — a quick reminder</p>
      </div>
      <div className="px-2.5 py-2 @xl:px-4 @xl:py-3">
        <p className="line-clamp-2 text-[9px] leading-snug text-foreground/80 @xl:line-clamp-3 @xl:text-[12px]">
          Hi Rosa — a quick note that invoice #4821 for $6,700 is now past due. You can pay securely with the link below, or
          reply if a payment plan would help.
        </p>
        <span className="mt-1.5 inline-block rounded-full bg-accent px-2.5 py-0.5 text-[9px] font-semibold text-background @xl:mt-3 @xl:px-3 @xl:py-1 @xl:text-[11px]">
          Pay invoice #4821
        </span>
      </div>
    </div>
    <div className="mt-2 flex flex-wrap gap-1.5 @xl:mt-3">
      <span className={`${pill} ${PILL.violet}`}>Tone: friendly</span>
      <span className={`${pill} ${PILL.gold}`}>Sent</span>
      <span className={`${pill} ${PILL.solid}`}>Link opened</span>
    </div>
  </Screen>,

  // 4 · Call agent
  <Screen key="call">
    <ViewHeader title="Call Log" sub="Outbound · today" />
    <div className={`mt-2 px-2.5 py-2 @xl:mt-4 @xl:px-4 @xl:py-3 ${card} border-accent/40`}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[10px] text-foreground @xl:text-[13px]">
          Dan K. <span className="font-mono text-[8px] text-muted @xl:text-[11px]">#3318</span>
        </p>
        <span className="font-mono text-[9px] tabular-nums text-muted @xl:text-[11px]">1:58</span>
      </div>
      <div className="mt-1.5 flex h-5 items-center gap-[2px] @xl:mt-2.5 @xl:h-8" aria-hidden="true">
        {[3, 6, 9, 5, 8, 12, 7, 10, 6, 4, 9, 13, 8, 5, 10, 7, 11, 6, 4, 8, 12, 9, 5, 7, 10, 6, 3, 5].map((h, i) => (
          <span key={i} className="flex-1 rounded-full bg-gradient-to-t from-accent-secondary to-accent" style={{ height: `${h * 7}%` }} />
        ))}
      </div>
      <p className="mt-1.5 truncate text-[9px] text-gold @xl:mt-2.5 @xl:text-[12px]">Plan proposed: two installments · agreed</p>
    </div>
    <div className={`mt-1.5 flex flex-col @xl:mt-3 ${card}`}>
      {[
        { who: "Marcus T. #5102", what: "Scheduled 3:30 PM" },
        { who: "Lena P. #4977", what: "Voicemail left" },
      ].map((c, i) => (
        <div key={c.who} className={`items-center justify-between gap-2 px-2.5 py-1.5 @xl:px-4 @xl:py-2 ${i ? "hidden border-t border-border @md:flex" : "flex"}`}>
          <span className="truncate text-[9px] text-foreground/85 @xl:text-[12px]">{c.who}</span>
          <span className={label}>{c.what}</span>
        </div>
      ))}
    </div>
  </Screen>,

  // 5 · SMS agent — the customer's full thread across channels.
  <Screen key="sms">
    <ViewHeader title="Dan K." sub="Invoice #3318 · $4,280" />
    <ol className="relative mt-2 flex flex-col gap-1.5 border-l border-border pl-3 @xl:mt-4 @xl:gap-3 @xl:pl-4">
      {[
        { icon: "reminders" as const, text: "Email reminder sent", when: "Day 30" },
        { icon: "calls" as const, text: "Call · plan proposed", when: "Day 36" },
        { icon: "sms" as const, text: "Text · payment link", when: "Day 38" },
        { icon: "check" as const, text: "“Paying the first half now”", when: "Day 38", gold: true },
      ].map((e) => (
        <li key={e.text} className="relative flex items-center gap-2">
          <span
            className={`absolute -left-[19px] flex h-3.5 w-3.5 items-center justify-center rounded-full border bg-background @xl:-left-[25px] @xl:h-4.5 @xl:w-4.5 ${
              e.gold ? "border-gold/60 text-gold" : "border-border text-accent"
            }`}
          >
            <span className="h-1 w-1 rounded-full bg-current" />
          </span>
          <Icon name={e.icon} className={`h-3 w-3 shrink-0 @xl:h-4 @xl:w-4 ${e.gold ? "text-gold" : "text-muted"}`} />
          <span className={`min-w-0 flex-1 truncate text-[9px] @xl:text-[12px] ${e.gold ? "text-gold" : "text-foreground/85"}`}>{e.text}</span>
          <span className={label}>{e.when}</span>
        </li>
      ))}
    </ol>
  </Screen>,

  // 6 · Payment tracking
  <Screen key="payments">
    <ViewHeader title="Payments" sub="Matched to invoices automatically" />
    <div className="mt-2 grid grid-cols-2 gap-1.5 @xl:mt-4 @xl:gap-3">
      <div className={`px-2 py-1.5 @xl:px-3 @xl:py-2.5 ${card}`}>
        <p className={label}>Matched today</p>
        <p className="font-serif text-sm tabular-nums text-gold @xl:text-2xl">$8,840</p>
      </div>
      <div className={`px-2 py-1.5 @xl:px-3 @xl:py-2.5 ${card}`}>
        <p className={label}>Unmatched</p>
        <p className="font-serif text-sm tabular-nums text-foreground @xl:text-2xl">0</p>
      </div>
    </div>
    <div className={`mt-1.5 flex flex-col @xl:mt-3 ${card}`}>
      {[
        { amount: "$6,700", who: "Rosa A. #4821", status: "Paid in full", tone: PILL.gold },
        { amount: "$2,140", who: "Dan K. #3318", status: "Plan 1 of 2", tone: PILL.solid },
      ].map((p, i) => (
        <div key={p.who} className={`flex items-center gap-2 px-2.5 py-1.5 @xl:px-4 @xl:py-2 ${i ? "border-t border-border" : ""}`}>
          <Icon name="check" className="h-3 w-3 shrink-0 text-gold @xl:h-4 @xl:w-4" />
          <span className="font-mono text-[9px] tabular-nums text-foreground @xl:text-[12px]">{p.amount}</span>
          <span className="min-w-0 flex-1 truncate text-[9px] text-muted @xl:text-[12px]">{p.who}</span>
          <span className={`${pill} ${p.tone}`}>{p.status}</span>
        </div>
      ))}
    </div>
  </Screen>,

  // 7 · Reporting
  <Screen key="reports">
    <ViewHeader title="Weekly Report" sub="Exported to dashboard" />
    <div className="mt-2 grid grid-cols-3 gap-1.5 @xl:mt-4 @xl:gap-3">
      {[
        { l: "Recovered", v: "$38,400", gold: true },
        { l: "Flagged", v: "$52,100" },
        { l: "Avg to pay", v: "11 days" },
      ].map((s) => (
        <div key={s.l} className={`px-2 py-1.5 @xl:px-3 @xl:py-2.5 ${card}`}>
          <p className={`truncate ${label}`}>{s.l}</p>
          <p className={`font-serif text-sm tabular-nums @xl:text-2xl ${s.gold ? "text-gold" : "text-foreground"}`}>{s.v}</p>
        </div>
      ))}
    </div>
    <div className={`mt-1.5 px-2.5 pb-2 pt-1.5 @xl:mt-3 @xl:px-4 @xl:pb-3 @xl:pt-2.5 ${card}`}>
      <p className={label}>Recovered by week</p>
      <div className="mt-1.5 flex h-10 items-end gap-1.5 @xl:mt-2 @xl:h-24 @xl:gap-3" aria-hidden="true">
        {[22, 38, 31, 56, 70, 88].map((h, i) => (
          <span key={i} className={`flex-1 rounded-t-sm ${i === 5 ? "bg-gold" : "bg-accent/60"}`} style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  </Screen>,
];

function Laptop({ show }: { show: Show }) {
  return (
    <div className="relative">
      {/* Bezel + screen. */}
      <div className="rounded-t-[18px] rounded-b-md border border-white/10 bg-[#07050c] p-2 shadow-[0_40px_120px_-40px_rgba(109,63,199,0.55)] sm:p-3">
        {/* 3:2 on phones (still a real laptop ratio) buys the narrow
            dashboard enough height; 16:10 from sm up. */}
        <div className="flex aspect-[3/2] flex-col overflow-hidden rounded-md border border-white/5 sm:aspect-[16/10]">
          {/* Browser chrome. */}
          <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface-elevated px-3 py-2">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-muted/40" />
              <span className="h-2 w-2 rounded-full bg-muted/40" />
              <span className="h-2 w-2 rounded-full bg-muted/40" />
            </span>
            <div className="mx-auto flex w-full max-w-72 justify-center overflow-hidden whitespace-nowrap rounded-md border border-border bg-background/70 px-3 py-0.5 font-mono text-[9px] text-muted sm:text-[10px]">
              <span>app.kortexrecover.com/</span>
              <Views views={URLS.map((u) => <span key={u}>{u}</span>)} show={show} />
            </div>
            <span className="w-[42px]" aria-hidden="true" />
          </div>

          <div className="@container flex min-h-0 flex-1 bg-background text-left">
            {/* Sidebar: icons only when the screen is narrow. */}
            <nav
              aria-label="Sample dashboard navigation"
              className="flex w-10 shrink-0 flex-col gap-0.5 overflow-hidden border-r border-border bg-surface/70 px-1.5 py-2 @xl:w-36 @xl:gap-1 @xl:px-2.5 @xl:py-3"
            >
              <div className="mb-1.5 flex items-center gap-2 px-0.5 @xl:mb-3 @xl:px-1">
                <LogoMark size={20} />
                <span className="hidden font-serif text-sm text-foreground @xl:inline">Kortex</span>
              </div>
              {NAV.map((item) => (
                <span
                  key={item.label}
                  className={`flex items-center gap-2.5 rounded-md px-1 py-1 text-[12px] text-muted transition-colors duration-300 motion-reduce:transition-none @xl:px-1.5 @xl:py-1.5 ${
                    item.stage === undefined ? "" : NAV_ON[item.stage]
                  }`}
                >
                  <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                  <span className="hidden truncate @xl:inline">{item.label}</span>
                </span>
              ))}
            </nav>
            <Views views={DASHBOARD_VIEWS} show={show} className="min-w-0 flex-1" />
          </div>
        </div>
      </div>
      {/* Keyboard deck: a flat slab a little wider than the screen, with the
          thumb-notch cut into its front edge. */}
      <div className="relative -mx-[2.5%] h-3 rounded-b-2xl border border-t-0 border-white/10 bg-gradient-to-b from-[#1c1433] to-[#0b0712] sm:h-4">
        <div className="absolute left-1/2 top-0 h-1.5 w-[14%] -translate-x-1/2 rounded-b-md bg-[#07050c]" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Phone: the mobile app, one screen per stage.
// ---------------------------------------------------------------------------
function PhoneScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-background px-3.5 pb-4">
      <div className="mt-2 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <LogoMark size={20} />
          <span className="font-serif text-sm text-foreground">Kortex</span>
        </span>
        <SampleBadge />
      </div>
      {children}
    </div>
  );
}

function Notification({ icon, title, value, detail }: { icon: IconName; title: string; value?: string; detail: string }) {
  return (
    <div className="mt-3.5 rounded-2xl border border-gold/30 bg-surface-elevated p-3 shadow-[0_10px_30px_-12px_rgba(217,184,114,0.35)]">
      <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-muted">
        <Icon name={icon} className="h-3.5 w-3.5 shrink-0 text-gold" />
        {title}
      </div>
      {value && <p className="mt-1.5 font-serif text-2xl tabular-nums text-gold">{value}</p>}
      <p className={`text-[11px] text-muted ${value ? "" : "mt-1.5"}`}>{detail}</p>
    </div>
  );
}

function Activity({ items }: { items: { icon: IconName; text: string; time: string }[] }) {
  return (
    <>
      <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.2em] text-muted">Recent activity</p>
      <ul className="mt-1.5 flex flex-col">
        {items.map((item, i) => (
          <li key={item.text} className={`flex items-center gap-2.5 py-2 ${i > 0 ? "border-t border-border" : ""}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-accent">
              <Icon name={item.icon} className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1 truncate text-[11px] text-foreground/90">{item.text}</span>
            <span className="font-mono text-[9px] text-muted">{item.time}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const SMS_THREAD: { from: "agent" | "customer"; text: string }[] = [
  { from: "agent", text: "Hi Dan, it's Kortex for Brightline Electric. Invoice #3318 ($4,280) is 38 days past due: pay.link/3318" },
  { from: "customer", text: "Tight month. Can I split it?" },
  { from: "agent", text: "Of course: $2,140 today and $2,140 on the 15th." },
  { from: "customer", text: "Paying the first half now." },
];

const PHONE_VIEWS: ReactNode[] = [
  // 1 · Connect
  <PhoneScreen key="connect">
    <Notification icon="connections" title="Connected · now" detail="QuickBooks linked · 182 invoices synced" />
    <Activity
      items={[
        { icon: "invoices", text: "Importing open invoices", time: "now" },
        { icon: "check", text: "3 accounts linked", time: "1m" },
      ]}
    />
  </PhoneScreen>,
  // 2 · Monitor
  <PhoneScreen key="monitor">
    <Notification icon="flag" title="Overdue · now" detail="Invoice #4821 crossed its due date. Follow-up started." />
    <Activity
      items={[
        { icon: "invoices", text: "#3318 · 38 days · tier 2", time: "1h" },
        { icon: "check", text: "#5190 paid before due", time: "3h" },
      ]}
    />
  </PhoneScreen>,
  // 3 · Email agent
  <PhoneScreen key="email">
    <Notification icon="reminders" title="Reminder sent · now" detail="Rosa A. · invoice #4821 · $6,700" />
    <Activity
      items={[
        { icon: "reminders", text: "Payment link opened", time: "2m" },
        { icon: "flag", text: "#4821 flagged overdue", time: "1h" },
      ]}
    />
  </PhoneScreen>,
  // 4 · Call agent — in-call screen.
  <PhoneScreen key="call">
    <div className="flex flex-1 flex-col items-center pt-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-accent/50 bg-accent/10 font-serif text-lg text-foreground">
        DK
      </span>
      <p className="mt-3 text-sm text-foreground">Dan K.</p>
      <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Call agent · 1:58</p>
      <div className="mt-4 flex h-8 w-full items-center gap-[2px]" aria-hidden="true">
        {[4, 7, 10, 6, 12, 8, 5, 11, 9, 6, 13, 7, 4, 9, 12, 6, 8, 5].map((h, i) => (
          <span key={i} className="flex-1 rounded-full bg-gradient-to-t from-accent-secondary to-accent" style={{ height: `${h * 7}%` }} />
        ))}
      </div>
      <p className="mt-4 rounded-full border border-gold/50 bg-gold/10 px-3 py-1 text-[10px] text-gold">Plan proposed: 2 installments</p>
      <span className="mt-auto flex h-10 w-10 items-center justify-center rounded-full bg-accent-secondary text-foreground" aria-hidden="true">
        <Icon name="calls" className="h-4 w-4 rotate-[135deg]" />
      </span>
    </div>
  </PhoneScreen>,
  // 5 · SMS agent — the text thread.
  <PhoneScreen key="sms">
    <p className="mt-3 border-b border-border pb-2 text-center text-[11px] text-foreground">Dan K.</p>
    <div className="mt-2.5 flex flex-col gap-1.5">
      {SMS_THREAD.map((m, i) => (
        <p
          key={i}
          className={`max-w-[88%] rounded-2xl px-2.5 py-1.5 text-[10px] leading-snug ${
            m.from === "agent"
              ? "self-end rounded-br-md bg-accent text-background"
              : "self-start rounded-bl-md border border-border bg-surface text-foreground"
          }`}
        >
          {m.text}
        </p>
      ))}
    </div>
  </PhoneScreen>,
  // 6 · Payment tracking
  <PhoneScreen key="payments">
    <Notification icon="check" title="Payment received · now" value="$2,140" detail="Invoice #3318 · Dan K. · 1 of 2" />
    <Activity
      items={[
        { icon: "payments", text: "#4821 paid in full · $6,700", time: "1h" },
        { icon: "sms", text: "Dan K.: paying first half", time: "2h" },
      ]}
    />
  </PhoneScreen>,
  // 7 · Reporting
  <PhoneScreen key="reports">
    <Notification icon="reports" title="Weekly summary" value="$38,400" detail="recovered of $52,100 flagged" />
    <Activity
      items={[
        { icon: "reports", text: "Avg time to payment: 11 days", time: "now" },
        { icon: "check", text: "Report exported to dashboard", time: "now" },
      ]}
    />
  </PhoneScreen>,
];

function Phone({ show }: { show: Show }) {
  return (
    <div className="rounded-[2.4rem] border border-white/12 bg-[#07050c] p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),0_0_0_1px_rgba(155,108,240,0.12)]">
      <div className="relative flex aspect-[9/18.5] flex-col overflow-hidden rounded-[1.95rem] bg-background pt-3 text-left">
        {/* Dynamic island + status bar. */}
        <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" aria-hidden="true" />
        <div className="flex items-center justify-between px-4.5 font-mono text-[10px] text-foreground/80" aria-hidden="true">
          <span>9:41</span>
          <span className="h-2 w-3 rounded-[2px] border border-foreground/70" />
        </div>
        <Views views={PHONE_VIEWS} show={show} className="flex-1" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Public components.
// ---------------------------------------------------------------------------

/**
 * Desktop: laptop + phone showing whichever stage is active
 * (lib/howItWorks/activeStage.ts). Rendered inside a sticky column by
 * StageSequence.tsx.
 */
export function StickyDeviceMockup() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const apply = (stage: number) => root.setAttribute("data-stage", String(stage));
    apply(getActiveStage());
    return subscribeActiveStage(apply);
  }, []);

  return (
    <div ref={rootRef} data-stage="0" data-sticky-mockup className="group/mock relative w-full">
      {/* The phone overlaps only the laptop's bezel edge, never its screen
          content (the table's status column sits at the far right). */}
      <div className="mr-[166px] xl:mr-[186px]">
        <Laptop show="all" />
      </div>
      <div className="absolute -bottom-[10%] right-0 w-[190px] xl:w-[210px]">
        <Phone show="all" />
      </div>
    </div>
  );
}

// Which device best shows each stage when there's only room for one.
const MOBILE_DEVICE: ("laptop" | "phone")[] = ["laptop", "laptop", "laptop", "phone", "phone", "laptop", "laptop"];

/** Phones / narrow screens: one static device per stage, above its text. */
export function StageDeviceMockup({ stage }: { stage: number }) {
  return (
    <div data-stage={stage} className="group/mock">
      {MOBILE_DEVICE[stage] === "laptop" ? (
        <Laptop show={stage} />
      ) : (
        <div className="mx-auto w-[240px]">
          <Phone show={stage} />
        </div>
      )}
    </div>
  );
}
