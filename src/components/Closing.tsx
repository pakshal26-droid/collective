"use client";

import { motion } from "motion/react";
import { MaskedLines, Magnetic, Reveal, fadeUp } from "./motion-primitives";

const COLUMNS = [
  { title: "Product", links: ["Canvas", "Collections", "Recall", "Extension"] },
  { title: "Features", links: ["AI Summaries", "Vector Graph", "Idea Synthesis", "Storage"] },
  { title: "Legal", links: ["Privacy", "Terms", "Security", "Contact"] },
];

export default function Closing({ onOpenAuth }: { onOpenAuth?: (opts: { mode: 'signin' | 'signup' }) => void }) {
  return (
    <>
      <section className="relative overflow-hidden px-4 sm:px-6 pb-16 pt-6 sm:pb-32">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[24px] sm:rounded-[40px] bg-ink px-5 sm:px-6 py-16 sm:py-32 text-center text-paper">
          <div
            aria-hidden
            className="grid-field absolute inset-0 [--dot:rgb(255_255_255/0.09)] [mask-image:radial-gradient(80%_70%_at_50%_40%,#000,transparent_75%)]"
          />
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-full size-[28rem] sm:size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full [background:radial-gradient(closest-side,rgb(106_63_224/0.55),transparent)]"
            animate={{ scale: [1, 1.12, 1], opacity: [0.6, 0.9, 0.6] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />

          <Reveal className="relative">
            <h2 className="mx-auto max-w-[18ch] font-display text-[1.8rem] xs:text-[2.2rem] sm:text-title text-balance">
              <MaskedLines
                lines={[
                  "Start keeping what",
                  <>
                    you <em className="italic text-accent-soft">already</em> read.
                  </>,
                ]}
              />
            </h2>
            <motion.p variants={fadeUp} className="mx-auto mt-4 sm:mt-6 max-w-[42ch] text-[0.95rem] sm:text-lead text-white/55 px-2 sm:px-0">
              It takes about four minutes to set up and roughly a week before you stop
              opening anything else.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-8 sm:mt-10">
              <Magnetic strength={0.4} radius={80}>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.({ mode: 'signup' })}
                  className="inline-block rounded-full bg-paper px-7 py-3.5 text-[14px] font-medium text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] hover:scale-[1.04] active:scale-[0.98] cursor-pointer"
                >
                  Get Started for Free
                </button>
              </Magnetic>
            </motion.div>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-line px-4 sm:px-6 py-10 sm:py-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 sm:flex-row sm:justify-between">
          <div>
            <div className="font-display text-[1.5rem] tracking-[-0.02em]">Locker Room</div>
            <p className="mt-2 max-w-[28ch] text-[0.9rem] sm:text-body text-ink-muted">
              A quieter place for everything you were going to forget.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-16">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <h2 className="text-micro font-medium uppercase tracking-[0.12em] text-ink-faint">
                  {c.title}
                </h2>
                <ul className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5">
                  {c.links.map((l) => (
                    <li key={l}>
                      <a
                        href="#top"
                        className="text-[0.875rem] sm:text-body text-ink-soft transition-colors duration-200 hover:text-ink"
                      >
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mx-auto mt-10 sm:mt-14 flex max-w-6xl flex-col gap-2 border-t border-line pt-6 sm:pt-7 text-[11px] sm:text-[12px] text-ink-faint sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} Locker Room</span>
          <span>Designed & built for content thinkers.</span>
        </div>
      </footer>
    </>
  );
}
