"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useScrollScene } from "@/lib/useScrollScene";
import { setChapterProgress } from "@/lib/scene3d/store";
import MoneyWall, { createMoneyWallMarquees } from "@/components/MoneyWall";
import ChapterHeading from "./ChapterHeading";
import SampleBadge from "./SampleBadge";

// Chapter 5 — money flowing in over time: a cumulative "recovered" line
// draws from Day 1 to Day 60 while cash particles fly into the Recovered
// counter, and the overdue wall above flips to recovered.
// SAMPLE account — illustrative numbers, not a real client's results.

// TODO: SAMPLE curve for illustration only; not a sourced or typical result.
const DATA: [day: number, recovered: number][] = [
  [1, 0], [5, 1200], [10, 4100], [15, 6800], [20, 11000], [25, 14200], [30, 19500],
  [35, 23100], [40, 27900], [45, 31000], [50, 34600], [55, 36900], [60, 38400],
];
const MAX = 40000;
const FINAL = DATA[DATA.length - 1][1];

const W = 600;
const H = 280;
const PAD = { left: 16, right: 24, top: 30, bottom: 34 };
const plotW = W - PAD.left - PAD.right;
const plotH = H - PAD.top - PAD.bottom;
const xOf = (day: number) => PAD.left + ((day - 1) / 59) * plotW;
const yOf = (v: number) => PAD.top + plotH - (v / MAX) * plotH;
const dayOfX = (x: number) => 1 + ((x - PAD.left) / plotW) * 59;

const POINTS = DATA.map(([d, v]) => ({ x: xOf(d), y: yOf(v) }));
const LINE = POINTS.reduce((d, p, i) => {
  if (i === 0) return `M${p.x},${p.y}`;
  const prev = POINTS[i - 1];
  const mx = (prev.x + p.x) / 2;
  return `${d} C${mx},${prev.y} ${mx},${p.y} ${p.x},${p.y}`;
}, "");
const AREA = `${LINE} L${POINTS[POINTS.length - 1].x},${PAD.top + plotH} L${PAD.left},${PAD.top + plotH} Z`;
const END = POINTS[POINTS.length - 1];

// Where particles land: the Recovered counter's anchor (viewBox units).
const COUNTER = { x: 120, y: 44 };
const PARTICLE_LAUNCHES = [0.18, 0.32, 0.46, 0.6, 0.74, 0.88];

function valueAtDay(day: number) {
  for (let i = 1; i < DATA.length; i++) {
    const [d0, v0] = DATA[i - 1];
    const [d1, v1] = DATA[i];
    if (day <= d1) return v0 + ((v1 - v0) * (day - d0)) / (d1 - d0);
  }
  return FINAL;
}

const money = (v: number) => `$${(Math.round(v / 10) * 10).toLocaleString("en-US")}`;

export default function MoneyFlowChapter() {
  const sectionRef = useRef<HTMLElement>(null);

  useScrollScene(sectionRef, (section) => {
    const q = gsap.utils.selector(section);
    const line = section.querySelector<SVGPathElement>("[data-chart-line]")!;
    const clip = section.querySelector<SVGRectElement>("[data-chart-clip]")!;
    const tip = section.querySelector<SVGGElement>("[data-chart-tip]")!;
    const counter = section.querySelector<HTMLElement>("[data-counter]")!;
    const dayLabel = section.querySelector<HTMLElement>("[data-day]")!;
    const particles = q("[data-particle]");
    const layers = q("[data-recovered-layer]");

    // Sample the line once so every scrubbed frame is a table lookup:
    // the tip, the area reveal, the day and the counter all follow the
    // same point on the curve.
    const length = line.getTotalLength();
    const SAMPLES = 240;
    const lut = Array.from({ length: SAMPLES + 1 }, (_, i) => line.getPointAtLength((i / SAMPLES) * length));
    const pointAt = (f: number) => lut[Math.round(gsap.utils.clamp(0, 1, f) * SAMPLES)];

    let shownMoney = "";
    let shownDay = "";
    const render = (f: number) => {
      const p = pointAt(f);
      tip.setAttribute("transform", `translate(${p.x},${p.y})`);
      clip.setAttribute("width", String(p.x));
      const day = Math.round(dayOfX(p.x));
      const m = money(valueAtDay(day));
      if (m !== shownMoney) counter.textContent = shownMoney = m;
      const d = `Day ${day}`;
      if (d !== shownDay) dayLabel.textContent = shownDay = d;
    };

    gsap.set(line, { drawSVG: "0%" });
    gsap.set(layers, { opacity: 0 });
    gsap.set(q("[data-chart-panel]"), { opacity: 0, y: 24 });
    render(0);

    // Particle flight paths: from the tip's position at launch into the counter.
    particles.forEach((particle, i) => {
      const from = pointAt(PARTICLE_LAUNCHES[i]);
      const ctrl = { x: (from.x + COUNTER.x) / 2, y: Math.min(from.y, COUNTER.y) - 50 };
      particle.dataset.path = `M${from.x},${from.y} Q${ctrl.x},${ctrl.y} ${COUNTER.x},${COUNTER.y}`;
    });
    gsap.set(particles, { opacity: 0 });

    const marquees = createMoneyWallMarquees(section);
    const proxy = { f: 0 };
    const DRAW_AT = 0.5;
    const DRAW = 3.2;

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "+=170%",
        pin: true,
        scrub: true,
        onToggle: (self) => marquees.forEach((m) => (self.isActive ? m.play() : m.pause())),
        onUpdate: (self) => setChapterProgress("moneyFlow", self.progress),
      },
    });

    tl.to(q("[data-chart-panel]"), { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" })
      .to(line, { drawSVG: "100%", duration: DRAW }, DRAW_AT)
      .to(proxy, { f: 1, duration: DRAW, onUpdate: () => render(proxy.f) }, DRAW_AT)
      .to(layers, { opacity: 1, duration: DRAW }, DRAW_AT);

    particles.forEach((particle, i) => {
      const at = DRAW_AT + PARTICLE_LAUNCHES[i] * DRAW;
      tl.set(particle, { opacity: 1 }, at)
        .to(particle, { motionPath: { path: particle.dataset.path! }, duration: 0.55, ease: "power1.in" }, at)
        .set(particle, { opacity: 0 }, at + 0.55)
        .fromTo(counter, { scale: 1 }, { scale: 1.06, duration: 0.08, yoyo: true, repeat: 1 }, at + 0.5);
    });

    tl.to({}, { duration: 0.6 });

    return () => marquees.forEach((m) => m.kill());
  });

  return (
    <section
      id="recovery"
      data-chapter="money-flow"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pb-10 pt-20 md:pt-24"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_70%,rgba(217,184,114,0.07),transparent_55%)]" />
      <div className="px-4 sm:px-6">
        <ChapterHeading
          index="04"
          eyebrow="Recovery"
          title="Watch overdue turn into paid."
          lede="A sample account from Day 1 to Day 60."
        />
      </div>

      <div className="mt-6 md:mt-8">
        <MoneyWall />
      </div>

      <div className="mt-6 px-4 sm:px-6 md:mt-8">
        <div
          data-chart-panel
          className="mx-auto w-full max-w-4xl rounded-3xl border border-border bg-surface/60 p-3 sm:p-5"
        >
          <div className="relative" style={{ aspectRatio: `${W} / ${H}` }}>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="money-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d9b872" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#9b6cf0" stopOpacity="0" />
                </linearGradient>
                <clipPath id="money-clip">
                  <rect data-chart-clip x="0" y="0" width={END.x} height={H} />
                </clipPath>
              </defs>

              {[0.25, 0.5, 0.75, 1].map((f) => (
                <line
                  key={f}
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={PAD.top + plotH * (1 - f)}
                  y2={PAD.top + plotH * (1 - f)}
                  stroke="rgba(155,108,240,0.1)"
                  strokeDasharray="2 6"
                />
              ))}
              <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="rgba(155,108,240,0.25)" />

              <path d={AREA} fill="url(#money-area)" clipPath="url(#money-clip)" />
              <path d={LINE} stroke="rgba(217,184,114,0.25)" strokeWidth={8} fill="none" strokeLinecap="round" clipPath="url(#money-clip)" />
              <path data-chart-line d={LINE} stroke="#d9b872" strokeWidth={2} fill="none" strokeLinecap="round" />

              <g data-chart-tip transform={`translate(${END.x},${END.y})`}>
                <circle r={10} fill="rgba(217,184,114,0.2)" />
                <circle r={4} fill="#d9b872" />
              </g>

              {PARTICLE_LAUNCHES.map((_, i) => (
                <g key={i} data-particle opacity={0}>
                  <circle r={7} fill="rgba(217,184,114,0.25)" />
                  <text textAnchor="middle" dominantBaseline="central" fontSize={9} fill="#d9b872" fontFamily="var(--font-geist-mono)">
                    $
                  </text>
                </g>
              ))}

              {[1, 30, 60].map((day) => (
                <text
                  key={day}
                  x={xOf(day)}
                  y={H - 10}
                  textAnchor={day === 1 ? "start" : day === 60 ? "end" : "middle"}
                  fontSize={11}
                  fill="#ac9cc9"
                  fontFamily="var(--font-geist-mono)"
                >
                  DAY {day}
                </text>
              ))}
            </svg>

            {/* Recovered counter, anchored where the particles land */}
            <div className="absolute left-[3%] top-[2%] sm:left-[4%] sm:top-[6%]">
              <div className="flex items-center gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">Recovered</p>
                <SampleBadge />
              </div>
              <p
                data-counter
                className="mt-1 origin-left font-serif text-3xl tabular-nums text-gold sm:text-5xl"
              >
                {money(FINAL)}
              </p>
              <p data-day className="mt-1 font-mono text-[11px] uppercase tracking-widest text-muted">
                Day 60
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
