"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT_EXPO, MaskedLines, Magnetic, fadeUp, stagger } from "./motion-primitives";
import { INTRO_DELAY } from "./Intro";

const WAITLIST_URL = import.meta.env.VITE_WAITLIST_URL;

type FormStatus = "idle" | "loading" | "success" | "error";

export default function Hero({ onOpenAuth }: { onOpenAuth?: (opts: { mode: 'signin' | 'signup' }) => void }) {
  const wait = useReducedMotion() ? 0 : INTRO_DELAY;
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!WAITLIST_URL) {
      // Fallback: open signup if no waitlist URL configured
      onOpenAuth?.({ mode: 'signup' });
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch(WAITLIST_URL, {
        method: "POST",
        body: JSON.stringify({ email, source: "landing-page" }),
        headers: { "Content-Type": "text/plain" }, // text/plain avoids CORS preflight
      });

      const data = await res.json();

      if (data.status === "ok") {
        setStatus("success");
        setEmail("");
      } else {
        setStatus("error");
        setErrorMsg(data.message || "Something went wrong");
      }
    } catch {
      setStatus("error");
      setErrorMsg("Network error — please try again");
    }
  };

  return (
    <section
      id="top"
      className="relative flex min-h-[86svh] flex-col items-center justify-center px-4 sm:px-6 pb-16 pt-28 sm:pt-40 text-center overflow-hidden"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[32rem] w-[90vw] sm:h-[46rem] sm:w-[62rem] -translate-x-1/2 -translate-y-1/2 opacity-70 [background:radial-gradient(closest-side,var(--color-accent-wash),transparent_72%)]"
      />

      <motion.div
        variants={stagger(0.09, wait)}
        initial="hidden"
        animate="show"
        className="flex flex-col items-center w-full max-w-4xl"
      >
        <motion.a
          variants={fadeUp}
          href="#craft"
          className="mb-6 sm:mb-8 inline-flex items-center gap-2 rounded-full bg-white/70 py-1.5 pl-2 pr-3.5 text-[11px] sm:text-[12px] text-ink-soft ring-1 ring-black/[0.06] backdrop-blur transition-colors duration-300 hover:bg-white max-w-[90vw] truncate"
        >
          <span className="rounded-full bg-accent-wash px-2 py-0.5 text-[10px] font-medium tracking-[0.04em] text-accent shrink-0">
            NEW
          </span>
          <span className="truncate">Vector embedding graph & AI synthesis</span>
          <span aria-hidden className="text-ink-faint shrink-0">→</span>
        </motion.a>

        <h1 className="w-full max-w-[18ch] sm:max-w-[16ch] font-minister text-[2.25rem] xs:text-[2.75rem] sm:text-display text-balance leading-[0.95] sm:leading-[0.82]">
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
          className="mt-6 sm:mt-10 max-w-[46ch] text-[0.95rem] sm:text-lead text-ink-muted text-pretty px-2 sm:px-0"
        >
          Your Locker saves everything you read and topics you wanna go down the rabbit hole for and then draws the
          connections you didn&apos;t know existed.
        </motion.p>

        {status === "success" ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            className="mt-8 sm:mt-10 flex flex-col items-center gap-2"
          >
            <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2.5 ring-1 ring-emerald-200">
              <svg viewBox="0 0 16 16" className="size-4 text-emerald-600" fill="none">
                <path d="M3 8.4 6.2 11.6 13 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[13px] font-medium text-emerald-700">You&apos;re on the list!</span>
            </div>
            <p className="text-[12px] text-ink-muted">We&apos;ll reach out when it&apos;s your turn.</p>
          </motion.div>
        ) : (
          <motion.form
            variants={fadeUp}
            id="waitlist-form"
            className="mt-8 sm:mt-10 flex w-full max-w-[300px] sm:max-w-[340px] flex-col items-stretch gap-3.5 px-2 sm:px-0"
            onSubmit={handleSubmit}
          >
            <input
              type="email"
              placeholder="Enter your email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={status === "loading"}
              className="w-full rounded-xl border border-line-soft bg-white/70 backdrop-blur-sm px-4 py-3 text-[14px] text-center text-ink placeholder:text-ink-muted shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all disabled:opacity-50"
            />
            <div className="w-full [&>div]:w-full">
              <Magnetic strength={0.4} radius={70}>
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full bg-ink px-7 py-3.5 text-[14px] font-medium text-paper shadow-[var(--shadow-lift)] transition-transform duration-500 ease-[var(--ease-out-expo)] hover:scale-[1.035] active:scale-[0.985] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {status === "loading" ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin size-4" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.25" />
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                      Joining…
                    </span>
                  ) : (
                    "Join the waitlist"
                  )}
                  <span
                    aria-hidden
                    className="absolute inset-0 -translate-x-full bg-[linear-gradient(100deg,transparent,rgb(255_255_255/0.22),transparent)] transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover:translate-x-full"
                  />
                </button>
              </Magnetic>
            </div>

            {status === "error" && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[12px] text-red-500 text-center"
              >
                {errorMsg}
              </motion.p>
            )}

            <button
              type="button"
              onClick={() => onOpenAuth?.({ mode: 'signin' })}
              className="mt-1 text-[12px] text-ink-muted underline-offset-4 transition-colors duration-300 hover:text-ink hover:underline cursor-pointer text-center"
            >
              Already have an account? Sign In
            </button>
          </motion.form>
        )}

        <motion.p variants={fadeUp} className="mt-4 sm:mt-5 text-[11px] sm:text-[12px] text-ink-faint">
          Free tier included · Chrome extension & web app
        </motion.p>
      </motion.div>

      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: wait + 1.4, duration: 0.8, ease: EASE_OUT_EXPO }}
        className="absolute bottom-5 sm:bottom-7 left-1/2 -translate-x-1/2"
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
