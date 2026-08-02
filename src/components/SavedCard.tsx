import { GRADIENTS, type Card } from "../lib/content";

/**
 * The atom of the whole product: one saved thing.
 * Presentational + server-renderable — motion is applied by the parent.
 */
export default function SavedCard({
  card,
  compact = false,
  className,
}: {
  card: Card;
  compact?: boolean;
  className?: string;
}) {
  return (
    <article
      className={`w-full overflow-hidden rounded-[14px] bg-white ring-1 ring-black/[0.055] shadow-[var(--shadow-card)] ${className ?? ""}`}
    >
      <div
        aria-hidden
        className={`relative w-full max-sm:h-12 ${compact ? "h-14" : "h-[86px]"}`}
        style={{ background: GRADIENTS[card.art % GRADIENTS.length] }}
      >
        {/* a faint specular sweep keeps flat gradients from looking like swatches */}
        <div className="absolute inset-0 bg-[linear-gradient(105deg,transparent_35%,rgb(255_255_255/0.16)_50%,transparent_65%)]" />
      </div>

      <div className={compact ? "p-2.5" : "p-3.5"}>
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-[9px] shrink-0 rounded-[3px]"
            style={{ background: GRADIENTS[(card.art + 3) % GRADIENTS.length] }}
          />
          <span className="truncate text-[10px] font-medium tracking-[0.02em] text-ink-muted">
            {card.source}
          </span>
        </div>

        <h3
          className={`mt-1.5 font-medium leading-[1.28] tracking-[-0.012em] text-ink ${
            compact ? "text-[11px] line-clamp-2" : "text-[13px] line-clamp-2"
          }`}
        >
          {card.title}
        </h3>

        {!compact && (
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-[1.45] text-ink-muted max-sm:hidden">
            {card.excerpt}
          </p>
        )}

        <div className="mt-2.5 flex items-center gap-2 border-t border-line-soft pt-2">
          <span className="rounded-full bg-paper-sunk px-1.5 py-0.5 text-[9px] font-medium tracking-[0.03em] text-ink-soft">
            {card.tag}
          </span>
          <span className="ml-auto text-[9px] tabular-nums text-ink-faint">saved</span>
        </div>
      </div>
    </article>
  );
}
