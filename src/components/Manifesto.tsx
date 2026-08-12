"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { MaskedLines, Reveal, fadeUp } from "./motion-primitives";

const COPY =
  "Capture anything. Connect everything. Let your ideas compound over time into a living system that grows smarter the longer you use it.";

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
    <section id="craft" className="relative px-4 sm:px-6 py-20 sm:py-44 overflow-hidden">
      <div className="mx-auto max-w-3xl text-center">
        <Reveal amount={0.09}>
          <motion.p
            variants={fadeUp}
            className="mb-5 sm:mb-7 text-micro font-medium uppercase tracking-[0.14em] text-ink-faint"
          >
            The idea
          </motion.p>
          <h2 className="font-display text-[1.85rem] xs:text-[2.2rem] sm:text-title text-balance">
            <MaskedLines lines={["Built for the way you think."]} />
          </h2>
        </Reveal>

        <div ref={ref} className="mt-8 sm:mt-10">
          <p className="mx-auto max-w-[34ch] sm:max-w-[46ch] text-[1rem] sm:text-lead leading-[1.6] text-ink-soft px-2 sm:px-0">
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
