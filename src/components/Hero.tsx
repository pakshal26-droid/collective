"use client";

import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT_EXPO, MaskedLines, Magnetic, fadeUp, stagger } from "./motion-primitives";
import { INTRO_DELAY } from "./Intro";

export default function Hero({ onOpenAuth }: { onOpenAuth?: (opts: { mode: 'signin' | 'signup' }) => void }) {
  const wait = useReducedMotion() ? 0 : INTRO_DELAY;

  return (
    <section
      id="top"
      className="relative flex min-h-[86svh] flex-col items-center justify-center px-6 pb-16 pt-36 text-center sm:pt-40"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[46rem] w-[62rem] -translate-x-1/2 -translate-y-1/2 opacity-70 [background:radial-gradient(closest-side,var(--color-accent-wash),transparent_72%)]"
      />

      <motion.div
        variants={stagger(0.09, wait)}
        initial="hidden"
        animate="show"
        className="flex flex-col items-center "
      >
        <motion.a
          variants={fadeUp}
          href="#craft"
          className="mb-8 inline-flex items-center gap-2 rounded-full bg-white/70 py-1.5 pl-2 pr-3.5 text-[12px] text-ink-soft ring-1 ring-black/[0.06] backdrop-blur transition-colors duration-300 hover:bg-white"
        >
          <span className="rounded-full bg-accent-wash px-2 py-0.5 text-[10px] font-medium tracking-[0.04em] text-accent">
            NEW
          </span>
          Vector embedding graph & AI synthesis
          <span aria-hidden className="text-ink-faint">→</span>
        </motion.a>

        <h1 className="max-w-[16ch]  font-minister text-display text-balance leading-[0.82]">
          <MaskedLines
            lines={[
              "Second brain for",
              <>
                what you <span className="text-accent font-minister">read</span>
              </>,
            ]}
          />
        </h1>

        <motion.p
          variants={fadeUp}
          className="mt-10 max-w-[46ch] text-lead text-ink-muted text-pretty"
        >
          Your Locker saves everything you read and topics you wanna go down the rabit hole for and then quietly draws the
          connections you didn&apos;t know existed.
        </motion.p>

        <motion.form
          variants={fadeUp}
          id="waitlist-form"
          className="mt-10 flex w-full max-w-[300px] flex-col items-stretch gap-4"
          onSubmit={(e) => { e.preventDefault(); onOpenAuth?.({ mode: 'signup' }); }}
        >
          <input
            type="email"
            placeholder="Enter your email"
            required
            className="w-full rounded-md border mt-[-15px] border-line-soft bg-white/60 backdrop-blur-sm px-4 py-3 text-[14px] text-center text-ink placeholder:text-ink-muted shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all"
          />
          <div className="w-full [&>div]:w-full">
            <Magnetic strength={0.4} radius={70}>
              <button
                type="submit"
                className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-md bg-ink px-7 py-3 text-[14px] font-medium text-paper shadow-[var(--shadow-lift)] transition-transform duration-500 ease-[var(--ease-out-expo)] hover:scale-[1.035] active:scale-[0.985] cursor-pointer"
              >
                Join the waitlist
                <span
                  aria-hidden
                  className="absolute inset-0 -translate-x-full bg-[linear-gradient(100deg,transparent,rgb(255_255_255/0.22),transparent)] transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover:translate-x-full"
                />
              </button>
            </Magnetic>
          </div>

          <button
            type="button"
            onClick={() => onOpenAuth?.({ mode: 'signin' })}
            className="mt-1 text-[12px] text-ink-muted underline-offset-4 transition-colors duration-300 hover:text-ink hover:underline cursor-pointer text-center"
          >
            Already have an account? Sign In
          </button>
        </motion.form>

        <motion.p variants={fadeUp} className="mt-5 text-[12px] text-ink-faint">
          Free tier included · Chrome extension & web app
        </motion.p>
      </motion.div>

      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: wait + 1.4, duration: 0.8, ease: EASE_OUT_EXPO }}
        className="absolute bottom-7 left-1/2 -translate-x-1/2"
      >
        <motion.span
          className="block h-8 w-px bg-gradient-to-b from-transparent via-ink-faint to-transparent"
          animate={{ scaleY: [0.4, 1, 0.4], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>
    </section>
  );
}
