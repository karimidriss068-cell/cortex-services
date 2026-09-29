"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import LogoMark from "@/components/LogoMark";
import SampleBadge from "@/components/home/SampleBadge";

// Product-shot hero for /how-it-works: the Kortex dashboard on a laptop with
// the mobile app floating in front. Pure HTML/CSS device frames (no images,
// no WebGL). Every figure, name and invoice here is SAMPLE data, labeled with
// SampleBadge on each surface, and consistent with the stage logs below
// ($52,100 flagged / $38,400 recovered, invoices #4821 and #3318, …).

// ---------------------------------------------------------------------------
// Icons: the same thin line-art style as StageChapter.tsx's StageIcon (24px
// viewBox, 1.4 stroke, round caps). Reminders / Call Log / Payments / Reports
// are traced from StageIcon's email / call / payment / reporting glyphs.
// ---------------------------------------------------------------------------
type IconName = "overview" | "invoices" | "customers" | "reminders" | "calls" | "payments" | "reports" | "check" | "sms";

const ICON_PATHS: Record<IconName, ReactNode> = {
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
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
// SAMPLE data.
// ---------------------------------------------------------------------------
const NAV: { label: string; icon: IconName; active?: boolean }[] = [
  { label: "Overview", icon: "overview" },
  { label: "Invoices", icon: "invoices", active: true },
  { label: "Customers", icon: "customers" },
  { label: "Reminders", icon: "reminders" },
  { label: "Call Log", icon: "calls" },
  { label: "Payments", icon: "payments" },
  { label: "Reports", icon: "reports" },
];

// TODO: SAMPLE figures for illustration only; not sourced results.
const STATS = [
  { label: "Total overdue", short: "Overdue", value: "$52,100", note: "37 invoices" },
  { label: "Recovered this month", short: "Recovered", value: "$38,400", note: "+$6,700 today" },
  { label: "Active follow-ups", short: "Follow-ups", value: "14", note: "5 due today" },
];

type Status = "reminder" | "call" | "plan";
const STATUS: Record<Status, { label: string; className: string }> = {
  reminder: { label: "Reminder sent", className: "border-accent/40 text-accent" },
  call: { label: "Call scheduled", className: "border-accent/50 bg-accent/15 text-foreground" },
  plan: { label: "Plan agreed", className: "border-gold/50 bg-gold/10 text-gold" },
};

const INVOICES: { client: string; invoice: string; amount: string; days: number; status: Status }[] = [
  { client: "Rosa A.", invoice: "#4821", amount: "$6,700", days: 42, status: "reminder" },
  { client: "Dan K.", invoice: "#3318", amount: "$4,280", days: 38, status: "plan" },
  { client: "Marcus T.", invoice: "#5102", amount: "$11,000", days: 61, status: "call" },
  { client: "Lena P.", invoice: "#4977", amount: "$2,400", days: 29, status: "reminder" },
  { client: "Oakline Builders", invoice: "#5230", amount: "$18,400", days: 45, status: "call" },
];

const ACTIVITY: { icon: IconName; text: string; time: string }[] = [
  { icon: "sms", text: "Dan K. replied: paying first half", time: "2m" },
  { icon: "reminders", text: "Reminder sent: Rosa A. #4821", time: "18m" },
  { icon: "calls", text: "Call scheduled: Marcus T.", time: "1h" },
  { icon: "payments", text: "Plan agreed: two installments", time: "3h" },
];

// How many invoice rows fit depends on the laptop screen's size (a 16:10
// box), so each extra row only appears once the screen is wide — and so
// tall — enough to show it whole rather than cut off at the bottom edge.
const ROW_VISIBILITY = ["grid", "grid", "hidden @md:grid", "hidden @2xl:grid", "hidden @3xl:grid"];

// ---------------------------------------------------------------------------
// Laptop: bezel + screen (browser chrome + dashboard) on a flat deck.
// The screen is a size container, so the dashboard reflows to whatever width
// the laptop ends up (collapsing its nav and table columns on a phone)
// instead of being scaled down into unreadable text.
// ---------------------------------------------------------------------------
function Dashboard() {
  return (
    <div className="@container flex min-h-0 flex-1 bg-background text-left">
      {/* Sidebar: icons only when the screen is narrow. */}
      <nav aria-label="Sample dashboard navigation" className="flex w-10 shrink-0 flex-col gap-0.5 border-r border-border bg-surface/70 px-1.5 py-2 @2xl:w-40 @2xl:gap-1 @2xl:px-3 @2xl:py-3">
        <div className="mb-1.5 flex items-center gap-2 px-0.5 @2xl:mb-3 @2xl:px-1">
          <LogoMark size={20} />
          <span className="hidden font-serif text-sm text-foreground @2xl:inline">Kortex</span>
        </div>
        {NAV.map((item) => (
          <span
            key={item.label}
            className={`flex items-center gap-2.5 rounded-md px-1 py-1 text-[12px] @2xl:px-1.5 @2xl:py-1.5 ${
              item.active ? "bg-accent/15 text-foreground" : "text-muted"
            }`}
          >
            <Icon name={item.icon} className={`h-4 w-4 shrink-0 ${item.active ? "text-accent" : ""}`} />
            <span className="hidden @2xl:inline">{item.label}</span>
          </span>
        ))}
      </nav>

      <div className="min-w-0 flex-1 p-2.5 @2xl:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-sm leading-tight text-foreground @2xl:text-xl">Overdue Invoices</p>
            <p className="mt-0.5 hidden font-mono text-[10px] uppercase tracking-widest text-muted @2xl:block">Updated 2 min ago</p>
          </div>
          <SampleBadge />
        </div>

        {/* Insight tiles: gold = the key number. Short labels when narrow. */}
        <div className="mt-2 grid grid-cols-3 gap-1.5 @2xl:mt-4 @2xl:gap-3">
          {STATS.map((stat) => (
            <div key={stat.label} className="rounded-md border border-border bg-surface px-2 py-1.5 @2xl:rounded-lg @2xl:px-3 @2xl:py-2.5">
              <p className="truncate font-mono text-[8px] uppercase tracking-wider text-muted @2xl:text-[10px]">
                <span className="@2xl:hidden">{stat.short}</span>
                <span className="hidden @2xl:inline">{stat.label}</span>
              </p>
              <p className="mt-0.5 font-serif text-sm tabular-nums text-gold @2xl:mt-1 @2xl:text-2xl">{stat.value}</p>
              <p className="mt-0.5 hidden text-[10px] text-muted @2xl:block">{stat.note}</p>
            </div>
          ))}
        </div>

        {/* Invoice table: the days column drops out on narrow screens, and
            only the first rows show until there's room for all five. */}
        <div className="mt-2 overflow-hidden rounded-md border border-border @2xl:mt-4 @2xl:rounded-lg">
          <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-border bg-surface/60 px-2.5 py-1 font-mono text-[8px] uppercase tracking-wider text-muted @2xl:grid-cols-[1.4fr_0.8fr_0.7fr_1fr] @2xl:px-3 @2xl:text-[10px]">
            <span>Client</span>
            <span className="text-right">Amount</span>
            <span className="hidden text-right @2xl:block">Overdue</span>
            <span className="text-right">Status</span>
          </div>
          {INVOICES.map((row, i) => (
            <div
              key={row.invoice}
              className={`${ROW_VISIBILITY[i] ?? "hidden @3xl:grid"} grid-cols-[1fr_auto_auto] items-center gap-3 px-2.5 py-1 @2xl:grid-cols-[1.4fr_0.8fr_0.7fr_1fr] @2xl:px-3 @2xl:py-2 ${
                i > 0 ? "border-t border-border" : ""
              }`}
            >
              <span className="min-w-0 truncate text-[11px] text-foreground @2xl:text-[13px]">
                {row.client} <span className="font-mono text-[9px] text-muted @2xl:text-[11px]">{row.invoice}</span>
              </span>
              <span className="text-right font-mono text-[10px] tabular-nums text-foreground @2xl:text-[12px]">{row.amount}</span>
              <span className="hidden text-right font-mono text-[12px] tabular-nums text-muted @2xl:block">{row.days} days</span>
              <span className="text-right">
                <span
                  className={`inline-block whitespace-nowrap rounded-full border px-1.5 py-px font-mono text-[8px] uppercase tracking-wide @2xl:px-2 @2xl:text-[10px] ${STATUS[row.status].className}`}
                >
                  {STATUS[row.status].label}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Laptop() {
  return (
    <div className="relative">
      {/* Bezel + screen. */}
      <div className="rounded-t-[18px] rounded-b-md border border-white/10 bg-[#07050c] p-2 shadow-[0_40px_120px_-40px_rgba(109,63,199,0.55)] sm:p-3">
        {/* 3:2 on phones (still a real laptop ratio) buys the narrow
            dashboard enough height for its rows; 16:10 from sm up. */}
        <div className="flex aspect-[3/2] flex-col overflow-hidden rounded-md border border-white/5 sm:aspect-[16/10]">
          {/* Browser chrome. */}
          <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface-elevated px-3 py-2">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-muted/40" />
              <span className="h-2 w-2 rounded-full bg-muted/40" />
              <span className="h-2 w-2 rounded-full bg-muted/40" />
            </span>
            <span className="mx-auto w-full max-w-72 truncate rounded-md border border-border bg-background/70 px-3 py-0.5 text-center font-mono text-[9px] text-muted sm:text-[10px]">
              app.kortexrecover.com/invoices
            </span>
            <span className="w-[42px]" aria-hidden="true" />
          </div>
          <Dashboard />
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
// Phone: rounded frame, dynamic-island cutout, the mobile app view.
// ---------------------------------------------------------------------------
function Phone() {
  return (
    <div className="rounded-[2.4rem] border border-white/12 bg-[#07050c] p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),0_0_0_1px_rgba(155,108,240,0.12)]">
      <div className="relative overflow-hidden rounded-[1.95rem] bg-background px-3.5 pb-5 pt-3 text-left">
        {/* Dynamic island. */}
        <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" aria-hidden="true" />
        <div className="flex items-center justify-between px-1 font-mono text-[10px] text-foreground/80">
          <span>9:41</span>
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2 w-3 rounded-[2px] border border-foreground/70" />
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <LogoMark size={22} />
            <span className="font-serif text-sm text-foreground">Kortex</span>
          </span>
          <SampleBadge />
        </div>

        {/* Push notification. */}
        <div className="mt-4 rounded-2xl border border-gold/30 bg-surface-elevated p-3 shadow-[0_10px_30px_-12px_rgba(217,184,114,0.35)]">
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-muted">
            <Icon name="check" className="h-3.5 w-3.5 text-gold" />
            Payment received · now
          </div>
          <p className="mt-1.5 font-serif text-2xl tabular-nums text-gold">$2,140</p>
          <p className="text-[11px] text-muted">Invoice #3318 · Dan K. · 1 of 2</p>
        </div>

        <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted">Recent activity</p>
        <ul className="mt-2 flex flex-col">
          {ACTIVITY.map((item, i) => (
            <li key={item.text} className={`flex items-center gap-2.5 py-2 ${i > 0 ? "border-t border-border" : ""}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-accent">
                <Icon name={item.icon} className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-foreground/90">{item.text}</span>
              <span className="font-mono text-[9px] text-muted">{item.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function DeviceMockup() {
  const sectionRef = useRef<HTMLElement>(null);

  // One-shot reveal (like BusinessCards/FinalCta) plus a small scroll
  // parallax between the two devices. useScrollScene skips both entirely
  // under prefers-reduced-motion; the markup is already the final state.
  useScrollScene(sectionRef, (section) => {
    const q = gsap.utils.selector(section);
    gsap.fromTo(
      q("[data-device]"),
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.15,
        scrollTrigger: { trigger: section, start: "top 80%" },
      },
    );
    // Parallax on inner wrappers, so it never fights the reveal's y tween.
    const range = { trigger: section, start: "top bottom", end: "bottom top", scrub: true };
    gsap.fromTo(q("[data-parallax='laptop']"), { yPercent: 2 }, { yPercent: -2, ease: "none", scrollTrigger: range });
    gsap.fromTo(q("[data-parallax='phone']"), { yPercent: 8 }, { yPercent: -8, ease: "none", scrollTrigger: range });
  });

  return (
    <section
      ref={sectionRef}
      aria-label="Sample Kortex Recover dashboard on laptop and phone"
      className="relative overflow-x-clip px-4 pb-24 pt-4 sm:px-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[820px] max-w-full -translate-x-1/2 rounded-full bg-accent/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl">
        {/* lg+: laptop with the phone floating in front of its right edge,
            overlapping only the bezel strip so the table's status column
            stays visible. Below lg there isn't room for both without the
            phone covering the dashboard: laptop full width, phone below. */}
        <div className="relative lg:pr-[19%]">
          <div data-device>
            <div data-parallax="laptop">
              <Laptop />
            </div>
          </div>
          <div
            data-device
            className="relative mx-auto mt-10 w-[240px] lg:absolute lg:bottom-[-8%] lg:right-0 lg:mt-0 lg:w-[22%] lg:max-w-[260px]"
          >
            <div data-parallax="phone">
              <Phone />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
