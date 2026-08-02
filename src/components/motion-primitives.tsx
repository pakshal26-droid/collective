"use client";

import { motion, useMotionValue, useSpring, useReducedMotion, type Variants } from "motion/react";
import { useRef, type ReactNode } from "react";

/* ── Shared motion language ───────────────────────────────────────────
   Everything on the page enters the same way: up, in, and slightly
   un-blurred. Consistency is what makes motion read as a system rather
   than a pile of effects.                                             */

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE_SWIFT = [0.22, 0.61, 0.36, 1] as const;

export const riseIn: Variants = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 1.05, ease: EASE_OUT_EXPO } },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.85, ease: EASE_OUT_EXPO } },
};

export const stagger = (amount = 0.07, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: amount, delayChildren: delay } },
});

/** Viewport-triggered group. Children opt in with `variants={fadeUp}`. */
export function Reveal({
  children,
  className,
  amount = 0.07,
  delay = 0,
  once = true,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
  delay?: number;
  once?: boolean;
  as?: "div" | "section" | "ul" | "header" | "footer";
}) {
  const Cmp = motion[as];
  return (
    <Cmp
      className={className}
      variants={stagger(amount, delay)}
      initial="hidden"
      whileInView="show"
      viewport={{ once, margin: "-12% 0px -12% 0px" }}
    >
      {children}
    </Cmp>
  );
}

/** Line-by-line masked reveal — the text climbs out of a clipped window. */
export function MaskedLines({
  lines,
  className,
  lineClassName,
}: {
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
}) {
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <span key={i} className="reveal-mask">
          <motion.span className={`block ${lineClassName ?? ""}`} variants={riseIn}>
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * Magnetic hover. The element leans toward the cursor on a spring and
 * snaps home when you leave. Pointer-fine only — it's noise on touch.
 */
export function Magnetic({
  children,
  strength = 0.35,
  radius = 90,
  className,
}: {
  children: ReactNode;
  strength?: number;
  radius?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 240, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 240, damping: 18, mass: 0.4 });

  if (reduced) return <span className={className}>{children}</span>;

  return (
    <motion.span
      ref={ref}
      className={`inline-block ${className ?? ""}`}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        x.set(Math.max(-radius, Math.min(radius, dx)) * strength);
        y.set(Math.max(-radius, Math.min(radius, dy)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}
