# LinkCanvas — Content Curation Canvas App

A React web app where you drop links from any platform (X, Instagram, Reddit, Substack, etc.), and they appear as cards on a freeform infinite canvas. AI auto-tags each card with topics & a summary. Search filters cards in-place by fading non-matches.

## User Review Required

> [!IMPORTANT]
> **AI Tagging** — The plan uses the **Gemini API** for auto-tagging (summary + topic tags). You'll need a Gemini API key. If you'd prefer OpenAI or another provider, let me know.

> [!NOTE]
> **Storage** — MVP uses `localStorage` for card data & positions. No database needed for v1, but data won't sync across devices.

---

## Proposed Changes

### Project Scaffolding

#### [NEW] Vite + React project at `/Users/pakshaljain/.gemini/antigravity/scratch/linkcavas/`

- Scaffold with `create-vite` (React + JS template)
- Install dependencies:
  - **Frontend**: `react-draggable` (drag cards), `@radix-ui/react-dialog` (modals), `lucide-react` (icons)
  - **Backend**: `express`, `cors`, `open-graph-scraper` (OG metadata), `@google/generative-ai` (Gemini)
  - **Dev**: `concurrently` (run frontend + backend together)

---

### Backend — Link Unfurling & AI Proxy

#### [NEW] `server/index.js`

Tiny Express server (runs on port 3001) with two endpoints:

1. **`POST /api/unfurl`** — Takes `{ url }`, fetches OG metadata via `open-graph-scraper`, detects platform from domain, returns `{ title, description, image, siteName, platform, platformColor, url }`.

2. **`POST /api/tag`** — Takes `{ title, description, url }`, calls Gemini API to generate 2–3 topic tags + a one-line summary. Returns `{ tags: string[], summary: string }`.

Platform detection maps domains → platform names & brand colors:
- `twitter.com / x.com` → X (black)
- `instagram.com` → Instagram (gradient pink)
- `pinterest.com` → Pinterest (red)
- `reddit.com` → Reddit (orange)
- `linkedin.com` → LinkedIn (blue)
- `substack.com` → Substack (orange)
- Everything else → Web (neutral)

---

### Frontend — Core App Shell

#### [NEW] `src/App.jsx`

Root component orchestrating:
- `<LinkInput />` — floating input bar at top
- `<SearchBar />` — search/filter bar
- `<Canvas />` — the infinite dot-grid canvas
- State management via `useReducer` for cards array
- Load/save to `localStorage` on every change

#### [NEW] `src/index.css`

Dark theme design system:
- Background: deep dark (`#0a0a0f`)
- Dot-grid pattern via CSS radial-gradient
- Card glassmorphism: `backdrop-filter: blur`, subtle borders
- Platform-specific accent colors
- Smooth fade transitions for search filtering
- Premium typography via Google Fonts (Inter)

---

### Frontend — Canvas & Cards

#### [NEW] `src/components/Canvas.jsx`

Infinite canvas with:
- Dot-grid background (CSS pattern)
- Pan via mouse drag on empty space (translate transform)
- Zoom via scroll wheel (scale transform)
- Renders all `<Card />` components at their saved positions

#### [NEW] `src/components/Card.jsx`

Each card displays:
- Platform icon + colored accent bar on left edge
- Thumbnail image (from OG data)
- Title (clickable → opens source URL)
- One-line AI summary
- Tag pills (editable — click to edit, enter to save)
- Source domain text
- Subtle hover glow + lift animation
- Wrapped in `<Draggable>` from `react-draggable`
- Reports position changes back to parent for persistence

---

### Frontend — Link Ingestion

#### [NEW] `src/components/LinkInput.jsx`

Floating input bar pinned to top-center:
- Paste/type a URL, press Enter or click "Add"
- Shows loading spinner while unfurling
- On success: creates card at a random visible position on canvas
- Triggers AI tagging in background (card shows "tagging..." state)
- Validates URL format before sending

---

### Frontend — Search & Filter

#### [NEW] `src/components/SearchBar.jsx`

Floating search bar pinned to top-right:
- Real-time filtering as you type
- Matches against card title, tags, platform, and summary
- Non-matching cards get `opacity: 0.08` + `pointer-events: none` (fade out, still in place)
- Matching cards stay fully visible
- Clear button to reset filter
- Shows match count

---

### Frontend — Utilities

#### [NEW] `src/utils/platforms.js`

Platform config map: domain patterns → `{ name, icon, color }` for all supported platforms.

#### [NEW] `src/utils/storage.js`

LocalStorage helpers: `saveCards(cards)`, `loadCards()`, with JSON serialization.

---

## Verification Plan

### Browser Testing

1. **Start the app**: Run `npm run dev` (starts both Vite frontend on port 5173 and Express backend on port 3001 via `concurrently`)
2. **Visual check**: Open `http://localhost:5173` in browser, verify:
   - Dark dot-grid canvas renders
   - Input bar is visible at top
   - Search bar is visible
3. **Link ingestion**: Paste a URL (e.g., `https://paulgraham.com/greatwork.html`) into the input, verify:
   - Card appears on canvas with title, description, thumbnail
   - Platform is detected correctly
   - AI tags appear after a moment (or gracefully show placeholder if no API key)
4. **Drag interaction**: Drag a card around, verify free movement, no snapping
5. **Search**: Type a keyword in search bar, verify non-matching cards fade out
6. **Persistence**: Refresh page, verify cards reappear at saved positions

### Manual Verification
- After the browser tests, I'll ask you to try it with your own links and API key to verify the full flow end-to-end.
