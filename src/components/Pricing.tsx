"use client";

import { motion } from "motion/react";
import { PLANS } from "../lib/content";
import { MaskedLines, Magnetic, Reveal, fadeUp } from "./motion-primitives";

export default function Pricing({ onOpenAuth }: { onOpenAuth?: (opts: { mode: 'signin' | 'signup' }) => void }) {
  return (
    <section id="pricing" className="relative px-4 sm:px-6 py-20 sm:py-44 overflow-hidden">
      <div
        aria-hidden
        className="grid-field pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(90%_60%_at_50%_50%,#000,transparent_75%)] opacity-60"
      />

      <div className="mx-auto max-w-5xl">
        <Reveal className="mb-10 text-center sm:mb-20">
          <motion.p
            variants={fadeUp}
            className="mb-4 sm:mb-6 text-micro font-medium uppercase tracking-[0.14em] text-ink-faint"
          >
            Pricing
          </motion.p>
          <h2 className="font-display text-[1.85rem] xs:text-[2.2rem] sm:text-title text-balance">
            <MaskedLines lines={["Simple, transparent pricing."]} />
          </h2>
          <motion.p variants={fadeUp} className="mx-auto mt-4 sm:mt-5 max-w-[42ch] text-[0.95rem] sm:text-lead text-ink-muted px-2 sm:px-0">
            Start free, scale as your library grows. No credit card required.
          </motion.p>
        </Reveal>

        <Reveal className="grid items-start gap-4 sm:gap-3 grid-cols-1 lg:grid-cols-3" amount={0.09}>
          {PLANS.map((p) => (
            <motion.article
              key={p.name}
              variants={fadeUp}
              className={`relative flex flex-col rounded-[24px] p-6 sm:p-8 transition-[transform,box-shadow] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 ${
                p.featured
                  ? "bg-ink text-paper shadow-[var(--shadow-float)] lg:-my-4 lg:py-12"
                  : "bg-white ring-1 ring-black/[0.055] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-lift)]"
              }`}
            >
              {p.featured && (
                <span className="absolute right-6 top-6 sm:right-8 sm:top-8 rounded-full bg-accent px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.08em] text-white">
                  Popular
                </span>
              )}

              <h3 className={`text-body font-medium ${p.featured ? "text-paper" : "text-ink"}`}>
                {p.name}
              </h3>
              <p className={`mt-1 text-body ${p.featured ? "text-white/55" : "text-ink-muted"}`}>
                {p.line}
              </p>

              <div className="mt-6 sm:mt-7 flex items-baseline gap-1.5">
                <span className="font-display text-[2.6rem] sm:text-[3rem] leading-none tracking-[-0.03em]">
                  {p.price}
                </span>
                <span className={`text-[12px] ${p.featured ? "text-white/50" : "text-ink-faint"}`}>
                  {p.cadence}
                </span>
              </div>

              <ul className="mt-6 sm:mt-8 flex-1 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-body text-[0.875rem] sm:text-body">
                    <Check featured={p.featured} />
                    <span className={p.featured ? "text-white/80" : "text-ink-soft"}>{f}</span>
                  </li>
                ))}
              </ul>

              <Magnetic strength={0.25} radius={60} className="mt-8 sm:mt-9 w-full">
                <button
                  type="button"
                  onClick={() => onOpenAuth?.({ mode: 'signup' })}
                  className={`block w-full rounded-full py-3 text-center text-[14px] font-medium transition-transform duration-300 ease-[var(--ease-out-expo)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                    p.featured
                      ? "bg-paper text-ink"
                      : "bg-paper-sunk text-ink ring-1 ring-black/[0.05] hover:bg-line-soft"
                  }`}
                >
                  {p.cta}
                </button>
              </Magnetic>
            </motion.article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Check({ featured }: { featured: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="mt-[5px] size-3.5 shrink-0" aria-hidden fill="none">
      <path
        d="M3 8.4 6.2 11.6 13 4.8"
        stroke={featured ? "var(--color-accent-soft)" : "var(--color-accent)"}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
