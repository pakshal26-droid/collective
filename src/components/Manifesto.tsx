"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { MaskedLines, Reveal, fadeUp } from "./motion-primitives";

const COPY =
  "Capture anything. Connect everything. Let your ideas compound over time into a living system that grows smarter the longer you use it.";

/** Each word brightens as the paragraph passes through the middle of the screen —
 *  reading and scrolling become the same gesture. */
function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  const blur = useTransform(progress, range, ["blur(3px)", "blur(0px)"]);
  return (
    <motion.span style={{ opacity, filter: blur }} className="inline-block will-change-[opacity,filter]">
      {children}&nbsp;
    </motion.span>
  );
}

export default function Manifesto() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });

  const words = COPY.split(" ");

  return (
    <section id="craft" className="relative px-6 py-32 sm:py-44">
      <div className="mx-auto max-w-3xl text-center">
        <Reveal amount={0.09}>
          <motion.p
            variants={fadeUp}
            className="mb-7 text-micro font-medium uppercase tracking-[0.14em] text-ink-faint"
          >
            The idea
          </motion.p>
          <h2 className="font-display text-title text-balance">
            <MaskedLines lines={["Built for the way you think."]} />
          </h2>
        </Reveal>

        <div ref={ref} className="mt-10">
          <p className="mx-auto max-w-[38ch] text-lead leading-[1.6] text-ink-soft sm:max-w-[46ch]">
            {words.map((w, i) => {
              const start = i / words.length;
              const end = start + 1 / words.length;
              return (
                <Word key={i} progress={scrollYProgress} range={[start, end]}>
                  {w}
                </Word>
              );
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
