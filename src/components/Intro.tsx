"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import SavedCard from "./SavedCard";
import { CARDS } from "../lib/content";

/* ── The opening ───────────────────────────────────────────────────────
   One saved card, alone on the grid. The camera pulls back and the rest
   of the library blooms outward from it, ring by ring, before the scene
   dissolves into the page.

   The choreography is CSS (see globals.css) so it is already running on
   the first painted frame — server-rendered, no mount flash, nothing to
   hydrate. This component only owns the scroll lock and the unmount.    */
const EXIT_AT_S = 2.15;
const EXIT_S = 0.7;
/** Seconds Nav and Hero hold still — the veil is mostly gone by then. */
export const INTRO_DELAY = EXIT_AT_S + 0.35;

type Seat = { x: number; y: number; w: number; rot: number; delay: number };

const seats: Seat[] = [{ x: 0, y: 0, w: 208, rot: 0, delay: 0 }];

const RINGS = [
  { count: 6, rx: 330, ry: 232, w: 158, phase: 0.12 },
  { count: 11, rx: 620, ry: 404, w: 142, phase: 0.4 },
  { count: 14, rx: 940, ry: 592, w: 132, phase: 0.06 },
];

const r2 = (n: number) => Math.round(n * 100) / 100;

RINGS.forEach((ring, r) => {
  for (let i = 0; i < ring.count; i++) {
    const a = ((i + ring.phase) / ring.count) * Math.PI * 2;
    // deterministic wobble so the rings never read as clock faces
    const wobble = Math.sin(a * 3.1 + r) * 0.13;
    seats.push({
      x: r2(Math.cos(a) * ring.rx * (1 + wobble)),
      y: r2(Math.sin(a) * ring.ry * (1 + wobble * 0.7)),
      w: ring.w,
      rot: r2(Math.sin(a * 2 + r * 1.7) * 3.4),
      // rings overlap heavily — a clean gap between them would read as steps
      delay: r2(0.45 + r * 0.22 + (i % 5) * 0.03),
    });
  }
});

export default function Intro() {
  const reduced = useReducedMotion();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (reduced) {
      setGone(true);
      return;
    }
    // The page must not scroll out from under the sequence.
    window.scrollTo(0, 0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(
      () => {
        document.body.style.overflow = prev;
        setGone(true);
      },
      (EXIT_AT_S + EXIT_S) * 1000,
    );
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(t);
    };
  }, [reduced]);

  if (gone) return null;

  return (
    <div
      aria-hidden
      className="intro-veil pointer-events-none fixed inset-0 z-[60] overflow-hidden bg-paper motion-reduce:hidden"
    >
      <div className="intro-camera absolute left-1/2 top-1/2">
        {/* the grid zooms with the camera — that's what sells the pull-back */}
        <div className="grid-field absolute left-1/2 top-1/2 size-[400vmax] -translate-x-1/2 -translate-y-1/2 [mask-image:radial-gradient(closest-side,#000_18%,transparent_46%)]" />

        {seats.map((s, i) => (
          <div
            key={i}
            className="intro-card absolute"
            style={
              {
                left: s.x,
                top: s.y,
                width: s.w,
                "--rot": `${s.rot}deg`,
                animationDelay: `${s.delay}s`,
              } as React.CSSProperties
            }
          >
            <SavedCard card={CARDS[i % CARDS.length]} compact={s.w < 150} />
          </div>
        ))}
      </div>

      {/* soft vignette so the bloom never ends on a hard edge */}
      <div className="absolute inset-0 [background:radial-gradient(closest-side,transparent_45%,var(--color-paper)_92%)]" />
    </div>
  );
}
