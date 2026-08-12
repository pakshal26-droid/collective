"use client";

import { motion } from "motion/react";
import { FEATURES, STATS } from "../lib/content";
import { MaskedLines, Reveal, fadeUp } from "./motion-primitives";

const SPAN = [
  "lg:col-span-4 lg:row-span-2",
  "lg:col-span-2",
  "lg:col-span-2",
  "lg:col-span-6",
];

export default function Features() {
  return (
    <section className="relative px-4 sm:px-6 pb-20 sm:pb-44 overflow-hidden">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mb-10 sm:mb-20 flex flex-col gap-4 sm:gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-[1.85rem] xs:text-[2.2rem] sm:text-title max-w-[14ch] text-balance">
            <MaskedLines lines={["Four moves.", <em key="i" className="italic text-accent">One habit.</em>]} />
          </h2>
          <motion.p variants={fadeUp} className="max-w-[38ch] text-[0.9rem] sm:text-body text-ink-muted">
            Everything else the app does is in service of these. Nothing was added because a
            competitor had it.
          </motion.p>
        </Reveal>

        <Reveal className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6" amount={0.09}>
          {FEATURES.map((f, i) => (
            <motion.article
              key={f.kicker}
              variants={fadeUp}
              className={`group relative flex flex-col overflow-hidden rounded-[20px] bg-white p-5 sm:p-8 ring-1 ring-black/[0.055] shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] ${SPAN[i]}`}
            >
              <span className="text-micro font-medium uppercase tracking-[0.14em] text-accent">
                {f.kicker}
              </span>
              <h3 className="mt-3 sm:mt-4 font-display text-[1.4rem] sm:text-head text-balance">{f.title}</h3>
              <p className="mt-2 sm:mt-3 max-w-[42ch] text-[0.875rem] sm:text-body text-ink-muted">{f.body}</p>

              {i === 0 && <CaptureArt />}
              {i === 3 && <CanvasArt />}

              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 [background:radial-gradient(60%_80%_at_50%_0%,var(--color-accent-wash),transparent_70%)]"
              />
            </motion.article>
          ))}
        </Reveal>

        <Reveal className="mt-3 grid gap-3 grid-cols-1 sm:grid-cols-3" amount={0.08}>
          {STATS.map((s) => (
            <motion.div
              key={s.label}
              variants={fadeUp}
              className="rounded-[20px] bg-paper-sunk p-5 sm:p-7 ring-1 ring-black/[0.035]"
            >
              <div className="font-display text-[2.1rem] sm:text-[2.5rem] leading-none tracking-[-0.02em]">
                {s.value}
              </div>
              <p className="mt-2 text-[0.875rem] sm:text-body text-ink-muted">{s.label}</p>
            </motion.div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function CaptureArt() {
  return (
    <div aria-hidden className="relative mt-7 sm:mt-9 flex-1 min-h-36 sm:min-h-44">
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-2 sm:gap-3">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-24 w-20 sm:h-32 sm:w-28 rounded-[12px] sm:rounded-[14px] bg-paper ring-1 ring-black/[0.06] shadow-[var(--shadow-card)]"
            style={{ rotate: `${(i - 1) * 7}deg`, transformOrigin: "bottom center" }}
            whileHover={{ y: -8 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <div
              className="h-9 sm:h-11 rounded-t-[11px] sm:rounded-t-[13px]"
              style={{
                background: [
                  "linear-gradient(135deg,#1b1b2e,#7a5cf0)",
                  "linear-gradient(135deg,#f4ede2,#c98d52)",
                  "linear-gradient(140deg,#0e2a33,#5fd0c0)",
                ][i],
              }}
            />
            <div className="space-y-1.5 p-2 sm:p-2.5">
              <div className="h-1.5 w-4/5 rounded-full bg-line" />
              <div className="h-1.5 w-3/5 rounded-full bg-line-soft" />
            </div>
          </motion.div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-8 sm:h-10 bg-gradient-to-t from-white to-transparent" />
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
      className="grid-field relative mt-6 sm:mt-8 h-32 sm:h-40 overflow-hidden rounded-[14px] ring-1 ring-black/[0.05] [--dot-gap:20px] [mask-image:linear-gradient(to_bottom,#000_35%,transparent)]"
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
          className="absolute size-7 sm:size-9 -translate-x-1/2 -translate-y-1/2 rounded-[8px] bg-white ring-1 ring-black/[0.06] shadow-[var(--shadow-card)] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-110"
          style={{ left: `${n.x}%`, top: `${n.y}%`, transitionDelay: `${i * 40}ms` }}
        />
      ))}
    </div>
  );
}
