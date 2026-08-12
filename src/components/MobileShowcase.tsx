/**
 * Mobile-only showcase section — replaces CanvasStage on small screens.
 * Two full-width screenshots with centered descriptive text beneath each.
 */
export default function MobileShowcase() {
  return (
    <section className="sm:hidden px-6 pt-4 pb-14 flex flex-col gap-14">
      {/* ── Card 1: Canvas UI ── */}
      <div className="flex flex-col items-center gap-5">
        <div className="w-full overflow-hidden rounded-[12px] ring-1 ring-black/[0.08] shadow-[0_2px_20px_-4px_rgb(0_0_0/0.1)]">
          <img
            src="/images/canvasUI.png"
            alt="Locker Room canvas view with saved cards"
            className="w-full h-auto block"
            loading="lazy"
          />
        </div>
        <p
          className="text-center max-w-[42ch] px-2"
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: '13px',
            lineHeight: '15px',
            letterSpacing: '0.01em',
            color: '#3a3a3e',
          }}
        >
          Drop links of whatever you want to save <br /> or save via the chrome extension <br />
          (instagram-to-save coming soon)
        </p>
      </div>

      {/* ── Card 2: Graph UI ── */}
      <div className="flex flex-col items-center gap-5">
        <div className="w-full overflow-hidden rounded-[12px] ring-1 ring-black/[0.08] shadow-[0_2px_20px_-4px_rgb(0_0_0/0.1)]">
          <img
            src="/images/graphUI.png"
            alt="Locker Room graph view with connected nodes"
            className="w-full h-auto block"
            loading="lazy"
          />
        </div>
        <p
          className="text-center max-w-[42ch] px-2"
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: '13px',
            lineHeight: '15px',
            letterSpacing: '0.01em',
            color: '#3a3a3e',
          }}
        >
          The content is read to identify similar ideas and underlying patterns represented by
          nodes and graphs (super coooool)
        </p>
      </div>
    </section>
  );
}
