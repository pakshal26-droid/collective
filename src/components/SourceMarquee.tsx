const SOURCES = [
  "Safari",
  "YouTube",
  "Kindle",
  "Substack",
  "arXiv",
  "Podcasts",
  "Apple Notes",
  "Figma",
  "Slack",
  "PDF",
  "Screenshots",
  "Voice memos",
];

/**
 * Pure-CSS marquee — no JS, no scroll listener, pauses on hover and
 * disappears for reduced-motion users (the list stays readable either way).
 */
export default function SourceMarquee() {
  return (
    <section aria-label="Works with" className="relative overflow-hidden py-8">
      <p className="mb-7 text-center text-micro font-medium uppercase tracking-[0.14em] text-ink-faint">
        Takes in everything
      </p>

      <div className="group relative [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        <div className="flex w-max animate-[marquee_46s_linear_infinite] gap-3 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 gap-3" aria-hidden={copy === 1}>
              {SOURCES.map((s) => (
                <li
                  key={s}
                  className="rounded-full bg-white px-5 py-2.5 text-body text-ink-soft ring-1 ring-black/[0.05] shadow-[var(--shadow-card)]"
                >
                  {s}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <style>{`@keyframes marquee{to{transform:translateX(calc(-50% - 0.375rem))}}`}</style>
    </section>
  );
}
