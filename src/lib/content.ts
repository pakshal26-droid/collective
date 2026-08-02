/* Static content for Locker Room Landing Page */

export type Card = {
  source: string;
  title: string;
  excerpt: string;
  tag: string;
  /** index into GRADIENTS — deterministic, so SSR and client agree */
  art: number;
};

/** Placeholder "thumbnails": pure CSS gradients. Zero bytes, zero layout shift. */
export const GRADIENTS = [
  "linear-gradient(135deg,#1b1b2e 0%,#3b2f6b 45%,#7a5cf0 100%)",
  "linear-gradient(135deg,#f4ede2 0%,#e8c9a0 55%,#c98d52 100%)",
  "linear-gradient(140deg,#0e2a33 0%,#1c6b6b 50%,#5fd0c0 100%)",
  "linear-gradient(135deg,#2a0f1c 0%,#7a2244 55%,#e0748f 100%)",
  "linear-gradient(150deg,#101014 0%,#2b2b33 60%,#6f7280 100%)",
  "linear-gradient(135deg,#1a2140 0%,#2f5fa8 55%,#84c1f0 100%)",
  "linear-gradient(135deg,#231a08 0%,#7a5a12 55%,#e6bf5a 100%)",
  "linear-gradient(140deg,#14231a 0%,#2f6b45 55%,#8fd6a5 100%)",
];

export const CARDS: Card[] = [
  {
    source: "YouTube",
    title: "How memory consolidates while you sleep",
    excerpt: "Hippocampal replay compresses the day into something the cortex can keep.",
    tag: "Neuroscience",
    art: 0,
  },
  {
    source: "X / Twitter",
    title: "On keeping a commonplace book in 2026",
    excerpt: "Four centuries of readers copying out the lines they refused to lose.",
    tag: "Writing",
    art: 1,
  },
  {
    source: "Substack",
    title: "The systems that outlive their builders",
    excerpt: "Durable institutions share a shape — small rules, long feedback.",
    tag: "Systems",
    art: 2,
  },
  {
    source: "YouTube",
    title: "A 40-minute tour of the visual cortex",
    excerpt: "Six layers, one job: turn photons into a prediction about the world.",
    tag: "Video",
    art: 3,
  },
  {
    source: "Reddit",
    title: "Retrieval beats recall at scale",
    excerpt: "Why indexing your own history outperforms trying to remember it.",
    tag: "Research",
    art: 4,
  },
  {
    source: "Medium",
    title: "The forgetting curve is a feature",
    excerpt: "Ebbinghaus measured decay. He also measured what survives it.",
    tag: "Essay",
    art: 5,
  },
  {
    source: "GitHub",
    title: "Note-taking after the note",
    excerpt: "The tools got better at capture and no better at connection.",
    tag: "Tools",
    art: 6,
  },
  {
    source: "LinkedIn",
    title: "Attention as currency in modern marketing",
    excerpt: "What you save says more about you than what you post.",
    tag: "Strategy",
    art: 7,
  },
  {
    source: "Substack",
    title: "Compounding is not only financial",
    excerpt: "Ideas held long enough start paying interest in other domains.",
    tag: "Ideas",
    art: 2,
  },
  {
    source: "X / Twitter",
    title: "Against the infinite inbox",
    excerpt: "Capture without a shape is just a second place to lose things.",
    tag: "Craft",
    art: 1,
  },
  {
    source: "YouTube",
    title: "The geometry of related thoughts",
    excerpt: "Concepts sit in space. Distance is the whole story.",
    tag: "Science",
    art: 0,
  },
  {
    source: "Pinterest",
    title: "Designing for the second read",
    excerpt: "Most interfaces are built for arrival, not for return.",
    tag: "Design",
    art: 5,
  },
];

export const FEATURES = [
  {
    kicker: "Capture",
    title: "One click. Anything.",
    body: "Articles, videos, tweets, threads, Reddit posts, Substacks, a half-formed thought at 2am. Locker Room captures it in one click with our Chrome extension.",
  },
  {
    kicker: "Connect",
    title: "Links you didn't draw",
    body: "Every saved link is embedded via Gemini AI vector models and quietly compared against your entire library. Visual connections appear automatically.",
  },
  {
    kicker: "Synthesize",
    title: "Lasso to Content Hooks",
    body: "Draw a lasso around saved cards and let AI synthesize them into punchy Reel scripts, Carousel outlines, or Substack topics instantly.",
  },
  {
    kicker: "Canvas",
    title: "Space & Collections",
    body: "Drag anything anywhere. Group cards into color-coded collections. Freeform spatial organization that matches how your brain thinks.",
  },
];

export const STATS = [
  { value: "0.2s", label: "to capture from Chrome extension" },
  { value: "100%", label: "AI auto-tagged & summarized" },
  { value: "768d", label: "Gemini vector similarity embeddings" },
];

export const PLANS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    line: "For getting the habit.",
    features: ["Unlimited saved items", "AI Auto-Tagging & Summaries", "Spatial Infinite Canvas", "Chrome Extension"],
    cta: "Get Started Free",
    featured: false,
  },
  {
    name: "Locker Room Pro",
    price: "$12",
    cadence: "per month",
    line: "For creators & strategists.",
    features: [
      "Everything in Free",
      "Vector Connection Graph",
      "Lasso AI Content Synthesizer",
      "Color Collections & Boards",
      "Priority Gemini AI processing",
    ],
    cta: "Start Free Trial",
    featured: true,
  },
  {
    name: "Team",
    price: "$29",
    cadence: "per member",
    line: "For marketing & research teams.",
    features: ["Everything in Pro", "Shared workspace canvases", "Team-wide vector recall", "Admin & SSO controls"],
    cta: "Contact Sales",
    featured: false,
  },
];
