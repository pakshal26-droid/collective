"use client";

import { motion } from "motion/react";
import { FEATURES, STATS } from "../lib/content";
import { MaskedLines, Reveal, fadeUp } from "./motion-primitives";

/** Bento spans — deliberate rhythm, not four equal boxes. */
const SPAN = [
  "lg:col-span-4 lg:row-span-2",
  "lg:col-span-2",
  "lg:col-span-2",
  "lg:col-span-6",
];

export default function Features() {
  return (
    <section className="relative px-6 pb-32 sm:pb-44">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mb-14 flex flex-col gap-5 sm:mb-20 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-title max-w-[14ch] text-balance">
            <MaskedLines lines={["Four moves.", <em key="i" className="italic text-accent">One habit.</em>]} />
          </h2>
          <motion.p variants={fadeUp} className="max-w-[38ch] text-body text-ink-muted">
            Everything else the app does is in service of these. Nothing was added because a
            competitor had it.
          </motion.p>
        </Reveal>

        <Reveal className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6" amount={0.09}>
          {FEATURES.map((f, i) => (
            <motion.article
              key={f.kicker}
              variants={fadeUp}
              className={`group relative flex flex-col overflow-hidden rounded-[20px] bg-white p-7 ring-1 ring-black/[0.055] shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] sm:p-8 ${SPAN[i]}`}
            >
              <span className="text-micro font-medium uppercase tracking-[0.14em] text-accent">
                {f.kicker}
              </span>
              <h3 className="mt-4 font-display text-head text-balance">{f.title}</h3>
              <p className="mt-3 max-w-[42ch] text-body text-ink-muted">{f.body}</p>

              {i === 0 && <CaptureArt />}
              {i === 3 && <CanvasArt />}

              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 [background:radial-gradient(60%_80%_at_50%_0%,var(--color-accent-wash),transparent_70%)]"
              />
            </motion.article>
          ))}
        </Reveal>

        <Reveal className="mt-3 grid gap-3 sm:grid-cols-3" amount={0.08}>
          {STATS.map((s) => (
            <motion.div
              key={s.label}
              variants={fadeUp}
              className="rounded-[20px] bg-paper-sunk p-7 ring-1 ring-black/[0.035]"
            >
              <div className="font-display text-[2.5rem] leading-none tracking-[-0.02em]">
                {s.value}
              </div>
              <p className="mt-2.5 text-body text-ink-muted">{s.label}</p>
            </motion.div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* Illustrations are CSS/SVG only: no image requests, no layout shift. */

function CaptureArt() {
  return (
    <div aria-hidden className="relative mt-9 flex-1 min-h-44">
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-3">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-28 w-24 rounded-[14px] bg-paper ring-1 ring-black/[0.06] shadow-[var(--shadow-card)] sm:h-32 sm:w-28"
            style={{ rotate: `${(i - 1) * 7}deg`, transformOrigin: "bottom center" }}
            whileHover={{ y: -8 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <div
              className="h-11 rounded-t-[13px]"
              style={{
                background: [
                  "linear-gradient(135deg,#1b1b2e,#7a5cf0)",
                  "linear-gradient(135deg,#f4ede2,#c98d52)",
                  "linear-gradient(140deg,#0e2a33,#5fd0c0)",
                ][i],
              }}
            />
            <div className="space-y-1.5 p-2.5">
              <div className="h-1.5 w-4/5 rounded-full bg-line" />
              <div className="h-1.5 w-3/5 rounded-full bg-line-soft" />
            </div>
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
    </div>
  );
}

function CanvasArt() {
  const nodes = [
    { x: 14, y: 30 },
    { x: 33, y: 62 },
    { x: 50, y: 26 },
    { x: 68, y: 58 },
    { x: 86, y: 34 },
  ];
  return (
    <div
      aria-hidden
      className="grid-field relative mt-8 h-40 overflow-hidden rounded-[14px] ring-1 ring-black/[0.05] [--dot-gap:20px] [mask-image:linear-gradient(to_bottom,#000_35%,transparent)]"
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {nodes.slice(0, -1).map((n, i) => {
          const m = nodes[i + 1];
          return (
            <path
              key={i}
              d={`M ${n.x} ${n.y} Q ${(n.x + m.x) / 2} ${i % 2 ? 20 : 76} ${m.x} ${m.y}`}
              fill="none"
              stroke="var(--color-ink)"
              strokeOpacity={0.16}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      {nodes.map((n, i) => (
        <span
          key={i}
          className="absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-[8px] bg-white ring-1 ring-black/[0.06] shadow-[var(--shadow-card)] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-110"
          style={{ left: `${n.x}%`, top: `${n.y}%`, transitionDelay: `${i * 40}ms` }}
        />
      ))}
    </div>
  );
}
