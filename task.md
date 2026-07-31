# LinkCanvas — Content Curation Canvas App

## Planning
- [/] Create implementation plan
- [ ] Get user approval on plan

## Setup
- [ ] Scaffold Vite + React project
- [ ] Install dependencies (react-draggable, express, open-graph-scraper, etc.)
- [ ] Set up project structure

## Backend (Link Unfurling Proxy)
- [ ] Create Express server with `/api/unfurl` endpoint
- [ ] Fetch OG metadata (title, image, description, site name)
- [ ] Auto-detect platform from domain
- [ ] AI tagging endpoint (summary + topic tags)

## Frontend — Canvas
- [ ] Infinite dot-grid canvas with pan & zoom
- [ ] Draggable card component (platform icon, thumbnail, title, tags, URL)
- [ ] Freeform placement — no snapping
- [ ] Card persistence (positions saved to localStorage)

## Frontend — Link Ingestion
- [ ] Drop zone / input for pasting URLs
- [ ] Call backend proxy to unfurl link
- [ ] Create card on canvas with fetched metadata

## Frontend — AI Tagging
- [ ] On card creation, call AI tagging endpoint
- [ ] Display 2-3 tags + one-line summary on card
- [ ] Editable tags

## Frontend — Search & Filter
- [ ] Search bar filtering by title, tag, or platform
- [ ] Non-matching cards fade out on canvas (no separate view)

## Polish & Verification
- [ ] Visual design — premium dark theme, glassmorphism, animations
- [ ] Browser testing via subagent
- [ ] Create walkthrough
