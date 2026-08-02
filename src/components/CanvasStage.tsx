"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
  type MotionStyle,
} from "motion/react";
import SavedCard from "./SavedCard";
import { CARDS } from "../lib/content";

/** The landscape stage is a fixed 1440×900 design space expressed in %, so the
 *  composition keeps its proportions instead of reflowing.
 *  Phones get a second, portrait composition (`mx`/`my`) rather than a squashed
 *  copy of the desktop one — only the six `core` nodes are laid out there. */
type Node = {
  x: number;
  y: number;
  w: number;
  rot: number;
  depth: number;
  mx?: number;
  my?: number;
};

const NODES: Node[] = [
  { x: 6, y: 14, w: 196, rot: -3.2, depth: 0.15, mx: 2, my: 5 },
  { x: 25, y: 4, w: 178, rot: 1.8, depth: 0.55 },
  { x: 44, y: 16, w: 214, rot: -1.2, depth: 1, mx: 46, my: 15 },
  { x: 66, y: 3, w: 180, rot: 2.6, depth: 0.4, mx: 8, my: 34 },
  { x: 84, y: 17, w: 188, rot: -2.4, depth: 0.2 },
  { x: 2, y: 52, w: 174, rot: 2.1, depth: 0.35 },
  { x: 21, y: 44, w: 190, rot: -1.6, depth: 0.75, mx: 52, my: 46 },
  { x: 48, y: 50, w: 200, rot: 1.1, depth: 0.9 },
  { x: 71, y: 42, w: 186, rot: -2.8, depth: 0.6, mx: 4, my: 64 },
  { x: 88, y: 55, w: 172, rot: 1.9, depth: 0.25 },
  { x: 32, y: 78, w: 182, rot: -1.4, depth: 0.45, mx: 45, my: 76 },
  { x: 60, y: 76, w: 194, rot: 2.2, depth: 0.7 },
];

const isCore = (n: Node) => n.mx !== undefined;

/** Edges reference NODES by index; curves are drawn in the same design space. */
const EDGES: [number, number][] = [
  [2, 1], [2, 3], [2, 7], [7, 6], [7, 8], [7, 11],
  [6, 5], [6, 0], [8, 9], [11, 10], [3, 4],
  [2, 6], [3, 8], [8, 10],
];

const isCoreEdge = ([a, b]: [number, number]) => isCore(NODES[a]) && isCore(NODES[b]);

const center = (n: Node) => ({ x: n.x + (n.w / 1440) * 100 * 0.5, y: n.y + 9 });
const mCenter = (n: Node) => ({ x: n.mx! + 14, y: n.my! + 11 });

/** Entrance is scroll-linked rather than viewport-triggered: the cards
 *  materialise exactly in step with the camera move, and scrubbing back up
 *  replays it instead of leaving a dead, already-finished section. */
function CanvasCard({ node, index, entry }: { node: Node; index: number; entry: MotionValue<number> }) {
  const start = Math.min(0.55, node.depth * 0.28 + (index % 4) * 0.05);
  const end = start + 0.42;
  const opacity = useTransform(entry, [start, end], [0, 1]);
  const scale = useTransform(entry, [start, end], [0.88, 1]);
  const blur = useTransform(entry, [start, end], ["blur(10px)", "blur(0px)"]);

  return (
    <motion.div
      className={`absolute [left:var(--mx)] [top:var(--my)] [width:var(--mw)] sm:[left:var(--dx)] sm:[top:var(--dy)] sm:[width:var(--dw)] ${
        isCore(node) ? "" : "hidden sm:block"
      }`}
      style={
        {
          "--mx": `${node.mx ?? node.x}%`,
          "--my": `${node.my ?? node.y}%`,
          "--mw": "clamp(104px, 31vw, 150px)",
          "--dx": `${node.x}%`,
          "--dy": `${node.y}%`,
          "--dw": `clamp(120px, ${(node.w / 1440) * 100}vw, ${node.w}px)`,
          rotate: `${node.rot}deg`,
          z: node.depth * 130,
          transformStyle: "preserve-3d",
          opacity,
          scale,
          filter: blur,
        } as MotionStyle
      }
    >
      <SavedCard card={CARDS[index % CARDS.length]} compact={node.w < 185} />
    </motion.div>
  );
}

export default function CanvasStage() {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  // Two read-heads on the same scroll: one for the entrance, one for the camera.
  const { scrollYProgress: entryRaw } = useScroll({
    target: section,
    offset: ["start end", "start 15%"],
  });
  const { scrollYProgress: camera } = useScroll({
    target: section,
    offset: ["start start", "end end"],
  });

  const entry = entryRaw;
  const edgeDraw = useTransform(entry, [0.35, 1], [0, 1]);

  const rotateX = useTransform(camera, [0, 0.72], ["42deg", "3deg"]);
  const scale = useTransform(camera, [0, 0.72, 1], [0.78, 1.04, 1.12]);
  const y = useTransform(camera, [0, 1], ["10%", "-8%"]);
  // dissolve on exit so the pinned plane never ends on a hard cut
  const exit = useTransform(camera, [0.86, 1], [1, 0]);

  // Pointer parallax, springed so it glides rather than tracking 1:1.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const spring = { stiffness: 90, damping: 22, mass: 0.6 };
  const tiltY = useSpring(useTransform(mx, [-0.5, 0.5], ["7deg", "-7deg"]), spring);
  const tiltX = useSpring(useTransform(my, [-0.5, 0.5], ["-3deg", "3deg"]), spring);

  return (
    <section
      ref={section}
      id="canvas"
      aria-label="Your canvas"
      className="relative h-[260vh]"
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* the paper the canvas is printed on */}
        <div className="grid-field absolute inset-0 [mask-image:radial-gradient(120%_85%_at_50%_45%,#000_25%,transparent_78%)]" />

        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ perspective: "1700px", perspectiveOrigin: "50% 38%" }}
        >
          <motion.div
            className="relative aspect-[3/4] w-[94%] max-w-none sm:aspect-[1440/900] sm:w-[118%] lg:w-[94%]"
            style={{
              rotateX: reduced ? "0deg" : rotateX,
              rotateY: reduced ? "0deg" : tiltY,
              scale: reduced ? 1 : scale,
              y: reduced ? 0 : y,
              opacity: reduced ? 1 : exit,
              transformStyle: "preserve-3d",
              willChange: "transform",
            }}
          >
            <motion.div
              className="absolute inset-0"
              style={{ rotateX: reduced ? "0deg" : tiltX, transformStyle: "preserve-3d" }}
            >
              {/* Two edge sets: the phone composition is a different graph,
                  not the same one squashed. Only one is ever displayed. */}
              {([true, false] as const).map((mobile) => (
                <svg
                  key={String(mobile)}
                  aria-hidden
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className={`pointer-events-none absolute inset-0 size-full ${
                    mobile ? "sm:hidden" : "hidden sm:block"
                  }`}
                >
                  {EDGES.filter((e) => !mobile || isCoreEdge(e)).map((edge, i) => {
                    const at = mobile ? mCenter : center;
                    const p = at(NODES[edge[0]]);
                    const q = at(NODES[edge[1]]);
                    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + (i % 2 ? 6 : -6) };
                    return (
                      <motion.path
                        key={i}
                        d={`M ${p.x} ${p.y} Q ${mid.x} ${mid.y} ${q.x} ${q.y}`}
                        fill="none"
                        stroke="var(--color-ink)"
                        strokeWidth={1}
                        strokeOpacity={0.3}
                        vectorEffect="non-scaling-stroke"
                        style={{ pathLength: edgeDraw }}
                      />
                    );
                  })}
                </svg>
              ))}

              {NODES.map((n, i) => (
                <CanvasCard key={i} node={n} index={i} entry={entry} />
              ))}
            </motion.div>
          </motion.div>
        </div>

        {/* horizon fades — the tilted plane never ends on a hard edge */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-paper to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-paper via-paper/85 to-transparent" />
      </div>
    </section>
  );
}
