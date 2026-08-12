"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, AnimatePresence } from "motion/react";
import { Menu, X } from "lucide-react";
import { EASE_OUT_EXPO, Magnetic } from "./motion-primitives";
import { INTRO_DELAY } from "./Intro";

const LINKS = [
  { label: "Canvas", href: "#canvas" },
  { label: "Features", href: "#craft" },

];

export default function Nav({ onOpenAuth }: { onOpenAuth?: (opts: { mode: 'signin' | 'signup' }) => void }) {
  const wait = useReducedMotion() ? 0 : INTRO_DELAY;
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [ready, setReady] = useState(wait === 0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setReady(true), wait * 1000);
    return () => clearTimeout(t);
  }, [ready, wait]);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setLifted(y > 24);
    if (!mobileMenuOpen) {
      setHidden(y > 160 && y > prev + 4);
    }
  });

  return (
    <motion.header
      className="fixed inset-x-0 top-0 z-50 px-5 pt-5 sm:flex sm:justify-center sm:px-4 sm:pt-5"
      initial={{ y: -28, opacity: 0 }}
      animate={{ y: ready && !hidden ? 0 : -84, opacity: ready ? 1 : 0 }}
      transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
    >
      {/* ─── Mobile Nav: stacked logo + hamburger ─── */}
      <nav
        aria-label="Primary mobile"
        className="sm:hidden flex items-start justify-between w-full"
      >
        <a
          href="#top"
          aria-label="Locker Room, home"
          onClick={() => setMobileMenuOpen(false)}
          className="block leading-[0.9]"
          style={{
            fontFamily: "'Arial Narrow', 'Arial Condensed', Arial, sans-serif",
            fontSize: '28px',
            fontWeight: 'bold',
            lineHeight: '0.9',
            letterSpacing: '-0.03em',
            textTransform: 'lowercase' as const,
          }}
        >
          locker<br />room
        </a>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          className="flex items-center justify-center p-1 mt-1 text-ink hover:text-ink-soft transition-colors"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* ─── Mobile Dropdown Panel ─── */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="sm:hidden absolute left-0 right-0 top-full mt-2 mx-5 p-4 rounded-2xl bg-white/95 shadow-xl ring-1 ring-black/[0.08] backdrop-blur-2xl flex flex-col gap-3 z-50"
          >
            <ul className="flex flex-col gap-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-[14px] font-medium text-ink-soft hover:text-ink hover:bg-black/[0.04] rounded-xl transition-colors"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="h-px bg-black/[0.06] my-1" />

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth?.({ mode: 'signin' });
                }}
                className="w-full py-2.5 text-[14px] font-medium text-ink hover:bg-black/[0.04] rounded-xl transition-colors text-center cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth?.({ mode: 'signup' });
                }}
                className="w-full py-2.5 text-[14px] font-medium bg-ink text-paper rounded-full shadow-sm active:scale-[0.98] transition-transform text-center cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Desktop Nav: floating pill ─── */}
      <div className="hidden sm:flex relative flex-col items-center">
        <nav
          aria-label="Primary"
          className={`flex items-center gap-1 rounded-full py-1.5 pl-2.5 pr-1.5 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${lifted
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
            <span className="text-[13px] font-medium tracking-[-0.01em]">Locker Room</span>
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
      </div>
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
