"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress } from "@/lib/scene3d/store";
import ChapterHeading from "./ChapterHeading";

// Chapter 2 — a central orchestrator; as you scroll, each subagent's line
// draws in and the agent lights up, in the order a real recovery runs.

type Agent = { id: string; name: string; task: string };

const AGENTS: Agent[] = [
  { id: "monitor", name: "Invoice Monitor", task: "Flags overdue invoices" },
  { id: "email", name: "Email Agent", task: "Writes & sends reminders" },
  { id: "call", name: "Call Agent", task: "Places polite follow-up calls" },
  { id: "sms", name: "SMS Agent", task: "Texts payment links" },
  { id: "payments", name: "Payment Tracker", task: "Confirms what's paid" },
];

type Point = { x: number; y: number };
type Layout = {
  width: number;
  height: number;
  hub: Point;
  nodes: Point[];
  path: (hub: Point, node: Point, i: number) => string;
};

// Desktop: agents arranged around the hub, curved connectors.
const WIDE: Layout = {
  width: 900,
  height: 460,
  hub: { x: 450, y: 200 },
  nodes: [
    { x: 130, y: 90 },
    { x: 130, y: 330 },
    { x: 770, y: 90 },
    { x: 770, y: 330 },
    { x: 450, y: 420 },
  ],
  path: (h, n) => {
    const midX = (h.x + n.x) / 2;
    return `M${h.x},${h.y} C${midX},${h.y} ${midX},${n.y} ${n.x},${n.y}`;
  },
};

// 390px: hub on top, agents stacked, connectors run down a left spine.
const NARROW: Layout = {
  width: 340,
  height: 470,
  hub: { x: 170, y: 36 },
  nodes: [0, 1, 2, 3, 4].map((i) => ({ x: 196, y: 128 + i * 82 })),
  path: (h, n) => `M${h.x},${h.y + 22} L${h.x},${h.y + 44} L26,${h.y + 44} L26,${n.y} L${n.x - 150},${n.y}`,
};

function Diagram({ layout, variant }: { layout: Layout; variant: "wide" | "narrow" }) {
  const pct = (p: Point) => ({
    left: `${(p.x / layout.width) * 100}%`,
    top: `${(p.y / layout.height) * 100}%`,
  });

  return (
    <div
      data-layout={variant}
      className={`relative mx-auto w-full ${variant === "wide" ? "hidden max-w-4xl md:block" : "max-w-[340px] md:hidden"}`}
      style={{ aspectRatio: `${layout.width} / ${layout.height}` }}
    >
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="absolute inset-0 h-full w-full overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        {layout.nodes.map((node, i) => {
          const d = layout.path(layout.hub, node, i);
          return (
            <g key={AGENTS[i].id}>
              {/* static faint track so the structure reads before it lights up */}
              <path d={d} stroke="rgba(155,108,240,0.12)" strokeWidth={1} />
              {/* wide low-opacity stroke = cheap glow (no SVG filter to re-rasterize) */}
              <path data-line-glow d={d} stroke="rgba(155,108,240,0.28)" strokeWidth={7} strokeLinecap="round" />
              <path data-line d={d} stroke="#b48cff" strokeWidth={1.5} strokeLinecap="round" />
            </g>
          );
        })}
      </svg>

      {/* Hub */}
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={pct(layout.hub)}>
        <div className="relative">
          <div
            data-hub-glow
            className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(155,108,240,0.45),transparent_70%)]"
          />
          <div className="relative flex items-center gap-2 rounded-full border border-accent/60 bg-surface-elevated px-4 py-2 shadow-[0_0_40px_-8px_rgba(155,108,240,0.7)]">
            <span className="h-2 w-2 rounded-full bg-gold" />
            <span className="whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.2em] text-foreground">
              Kortex Orchestrator
            </span>
          </div>
        </div>
      </div>

      {/* Agents */}
      {AGENTS.map((agent, i) => (
        <div
          key={agent.id}
          data-node
          className={`absolute -translate-y-1/2 ${variant === "wide" ? "-translate-x-1/2" : "-translate-x-[150px]"}`}
          style={pct(layout.nodes[i])}
        >
          <div
            className={`relative rounded-xl border border-border bg-surface px-3.5 py-2.5 ${variant === "wide" ? "w-[196px]" : "w-[280px]"}`}
          >
            {/* lit state is an overlay crossfade — opacity only */}
            <div
              data-node-lit
              className="pointer-events-none absolute inset-0 rounded-xl border border-accent/70 bg-accent/10 shadow-[0_0_32px_-6px_rgba(155,108,240,0.8)]"
            />
            <div className="relative flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{agent.name}</p>
              <span className="relative h-2 w-2 shrink-0 rounded-full bg-border">
                <span data-node-dot className="absolute inset-0 rounded-full bg-gold" />
              </span>
            </div>
            <div className="relative mt-0.5 h-4 font-mono text-[10px] uppercase tracking-widest">
              <span data-node-idle className="absolute inset-0 text-muted/70 opacity-0">
                Standby
              </span>
              <span data-node-active className="absolute inset-0 text-accent">
                {agent.task}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AgentOrchestra() {
  const sectionRef = useRef<HTMLElement>(null);

  useScrollScene(sectionRef, (section) => {
    // Only the layout that's actually displayed gets a timeline.
    const variant = window.matchMedia("(min-width: 768px)").matches ? "wide" : "narrow";
    const diagram = section.querySelector<HTMLElement>(`[data-layout="${variant}"]`);
    if (!diagram) return;

    const q = gsap.utils.selector(diagram);
    const lines = q("[data-line]");
    const glows = q("[data-line-glow]");
    const nodes = q("[data-node]");

    // Markup is the finished state (for reduced motion); rewind to the start.
    gsap.set([...lines, ...glows], { drawSVG: "0%" });
    gsap.set(q("[data-node-lit], [data-node-dot], [data-node-active]"), { opacity: 0 });
    gsap.set(q("[data-node-idle]"), { opacity: 1 });
    gsap.set(nodes, { opacity: 0.45 });
    gsap.set(q("[data-hub-glow]"), { opacity: 0, scale: 0.6 });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=160%",
        pin: true,
        scrub: true,
        onUpdate: (self) => setChapterProgress("orchestrator", self.progress),
        onLeaveBack: () => setChapterProgress("orchestrator", 0),
      },
    });

    tl.to(q("[data-hub-glow]"), { opacity: 1, scale: 1, duration: 0.6 });

    nodes.forEach((node, i) => {
      const at = 0.5 + i * 1;
      const n = gsap.utils.selector(node);
      tl.to([lines[i], glows[i]], { drawSVG: "100%", duration: 0.7, ease: "power1.inOut" }, at)
        .to(node, { opacity: 1, duration: 0.25 }, at + 0.55)
        .to(n("[data-node-lit], [data-node-dot]"), { opacity: 1, duration: 0.3 }, at + 0.6)
        .to(n("[data-node-idle]"), { opacity: 0, duration: 0.2 }, at + 0.6)
        .to(n("[data-node-active]"), { opacity: 1, duration: 0.2 }, at + 0.7);
    });

    // brief hold on the fully-lit network before the pin releases
    tl.to({}, { duration: 0.6 });
  });

  return (
    <section
      id="how-it-works"
      data-chapter="orchestrator"
      ref={sectionRef}
      className="relative z-0 flex min-h-[100svh] flex-col justify-center overflow-hidden px-4 pb-10 pt-24 sm:px-6"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_55%,rgba(109,63,199,0.18),transparent_65%)]" />
      <ChapterHeading
        index="01"
        eyebrow="The agents"
        title="One orchestrator. Five agents on your overdue invoices."
        lede="Each agent does one job. The orchestrator decides who acts next."
      />
      <div className="mt-8 md:mt-12">
        <Diagram layout={WIDE} variant="wide" />
        <Diagram layout={NARROW} variant="narrow" />
      </div>
    </section>
  );
}
