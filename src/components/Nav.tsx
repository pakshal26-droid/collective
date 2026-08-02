"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { EASE_OUT_EXPO, Magnetic } from "./motion-primitives";
import { INTRO_DELAY } from "./Intro";

const LINKS = [
  { label: "Canvas", href: "#canvas" },
  { label: "Features", href: "#craft" },
  { label: "Pricing", href: "#pricing" },
];

export default function Nav({ onOpenAuth }: { onOpenAuth?: (opts: { mode: 'signin' | 'signup' }) => void }) {
  const wait = useReducedMotion() ? 0 : INTRO_DELAY;
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [ready, setReady] = useState(wait === 0);

  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setReady(true), wait * 1000);
    return () => clearTimeout(t);
  }, [ready, wait]);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setLifted(y > 24);
    setHidden(y > 160 && y > prev + 4);
  });

  return (
    <motion.header
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 sm:pt-5"
      initial={{ y: -28, opacity: 0 }}
      animate={{ y: ready && !hidden ? 0 : -84, opacity: ready ? 1 : 0 }}
      transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
    >
      <nav
        aria-label="Primary"
        className={`flex items-center gap-1 rounded-full py-1.5 pl-2.5 pr-1.5 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${
          lifted
            ? "bg-white/72 shadow-[var(--shadow-card)] ring-1 ring-black/[0.06] backdrop-blur-xl backdrop-saturate-150"
            : "bg-transparent"
        }`}
      >
        <a
          href="#top"
          aria-label="Locker Room, home"
          className="mr-1 flex items-center gap-2 rounded-full px-1.5 py-1"
        >
          <Mark />
          <span className="hidden text-[13px] font-medium tracking-[-0.01em] sm:inline">Locker Room</span>
        </a>

        <ul className="flex items-center">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Magnetic strength={0.22} radius={40}>
                <a
                  href={l.href}
                  className="block rounded-full px-3 py-1.5 text-[13px] text-ink-soft transition-colors duration-200 hover:text-ink"
                >
                  {l.label}
                </a>
              </Magnetic>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1 ml-1">
          <button
            type="button"
            onClick={() => onOpenAuth?.({ mode: 'signin' })}
            className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-soft transition-colors duration-200 hover:text-ink cursor-pointer"
          >
            Sign In
          </button>
          <Magnetic strength={0.3} radius={50}>
            <button
              type="button"
              onClick={() => onOpenAuth?.({ mode: 'signup' })}
              className="block rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-medium text-paper transition-transform duration-300 ease-[var(--ease-out-expo)] hover:scale-[1.04] active:scale-[0.98] cursor-pointer"
            >
              Get Started
            </button>
          </Magnetic>
        </div>
      </nav>
    </motion.header>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden>
      <circle cx="10" cy="4.4" r="2.5" fill="var(--color-ink)" />
      <circle cx="4.2" cy="14.4" r="2.5" fill="var(--color-accent)" />
      <circle cx="15.8" cy="14.4" r="2.5" fill="var(--color-ink)" />
      <path
        d="M10 4.4 4.2 14.4M10 4.4l5.8 10M4.2 14.4h11.6"
        stroke="var(--color-ink)"
        strokeOpacity="0.28"
        strokeWidth="1"
        fill="none"
      />
    </svg>
  );
}
