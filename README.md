# SpaceKarsa — Infinite AI Study Canvas

> **Collaborative AI-Powered Study Canvas for University Students**  
> STACK 2026 GDGoC ITB — Case 1: *Smarter Campus and Learning*

**Team:** polindra goes to itb  
**Members:** Muhamad Azmi Agil (Leader), Bintang Julian Hidayat, Romi Setiawan

---

## Product Overview

**SpaceKarsa** unifies the visual freedom of a digital whiteboard (*infinite study canvas*) with structured task management (*Actionable Task Cards* & a two-way synced Kanban Board) and course document indexing in a single workspace. Students can drop lecture PDFs or notes, sketch freely, map concepts with labeled arrows, and turn materials or instructions into actionable checklists with **Karsa AI**.

Full product specifications are available in [`PRD.md`](./PRD.md) (MVP v1.2) and detailed milestone tracking in [`PROGRESS.md`](./PROGRESS.md).

---

## Feature Status

### Completed — Semifinal Early Prototype (Nov 30, 2026)

| Code | Feature | Status | Implementation Summary |
| :--- | :--- | :--- | :--- |
| **AUTH-01** | Google OAuth 2.0 | Completed | One-click Google Sign-In (OAuth 2.0 Authorization Code + PKCE + CSRF state) automatically importing user name, email, and profile avatar. |
| **AUTH-02** | Guest / Demo Mode | Completed | Instant 1-click entry with an auto-seeded sample workspace (*Demo SpaceKarsa — Cloud Computing*), alongside Email & Password authentication. |
| **AUTH-03** | Session & Link Redirect | Completed | HMAC-SHA256 signed HTTP-only session cookie with automatic redirect to the target canvas after signing in via a Share Link (`/join/[token]`). |
| **CORE-01** | Workspace Dashboard | Completed | **English-default Bilingual UI (`EN \| ID` switcher)**, 9 study templates with SVG mini-previews (clean 4-card starter empty state + *All templates* & *Quick-start* carousel with soft edge fade), *Live SVG Mini-Previews*, zero-refresh auto-fetch, `Recently opened` sidebar, search/sort, join via link/token, inline rename, single/bulk delete, and Figma/Drive-style sharing controls. |
| **CORE-02** | Responsive Infinite Canvas | Completed | Infinite canvas with 3 study paper styles (*Engineering Grid*, *Ruled Notebook*, *Plain*), 2D trackpad pan & zoom (`20%–300%`, pinch-to-zoom / `Ctrl+Scroll`), Select/Marquee, Pen, 3-width Highlighter, Smart Eraser (`All` / `Strokes Only` + confirmed clear), **27 auto-snap labeled connector styles**, formatted Text, 3 Sticky Note variants (*Classic*, *Card*, *Pill*) + custom Color Picker, clipboard paste (`Ctrl+V`), **PNG 2x / PDF / Markdown export**, and *View-Only* (`Viewer`) mode. |
| **CORE-03** | Smart Document Drop | Completed (Core) | Upload, drag-and-drop, or paste PDF, `.txt`, and `.md` files (*Lecture Material* & *Assignment / Task* modes) with per-page text extraction into `document_chunks`, file preview, and direct paperclip attachment inside Karsa AI. |
| **CORE-05** | Actionable Task Card & Karsa AI | Completed | **Karsa AI** (*Gemini Interactions API `gemini-3.5-flash-lite`*, Structured JSON Output) aware of canvas content & active view (*Canvas* / *3-Column Kanban Board*) to generate linked mindmaps, summarize notes, and break down documents/prompts into Task Cards with WIB (`+07:00`) deadlines & `@Member` assignments; includes a full **Kanban Board** (4 Board Templates, per-column quick-add, inline edit/assign, search/filter/sort, and custom right-click menu). |
| **CORE-07** | Real-Time Collaboration (Socket.io) | Completed (Local) | Named live cursors, Avatar Stack online presence, **live card dragging & live Pen/Highlighter strokes (~30fps)**, instant Canvas/Board/AI sync without refresh, auto-resync on reconnect, plus `Editor` vs `View only` access controls, email invites, and Share Link reset. |

### Planned — Final Build Session (Dec 7–16, 2026)

| Code | Feature | Status | Implementation Plan |
| :--- | :--- | :--- | :--- |
| **CORE-04** | Karsa AI Smart Input | Final Stage | Voice Command (Web Speech API STT) and Camera Scan (Tesseract.js OCR) to capture spoken instructions and physical notes/whiteboards into raw text. |
| **CORE-06** | Auto-Resource Placement | Final Stage | Store Gemini Text Embeddings in `document_chunks.embedding` (`JSONB`) and run server-side Cosine Similarity to attach relevant Reference Cards with auto-connectors. |
| **CORE-07** | Docker VPS Deployment | Final Stage | Production Docker & Docker Compose stack (`Next.js + Socket.io + PostgreSQL + prisma migrate deploy`) for stable VPS deployment. |

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Database & ORM:** Standard PostgreSQL + Prisma ORM 7 (`@prisma/adapter-pg`, `pg`)
- **Real-Time Engine:** Socket.io (`server/realtime.ts` + `socket.io-client`) with HMAC-SHA256 signed tokens
- **AI Engine:** Google Gemini Interactions API (`gemini-3.5-flash-lite`, Structured JSON Output)
- **Document Parsing:** `unpdf` (per-page PDF text extraction) + plain text/Markdown parser
- **Validation & Icons:** Zod 4, Lucide React
- **Internationalization:** Lightweight SSR-safe cookie i18n (`lib/i18n/`, `EN` default · `ID` switchable)

### Directory Structure

```text
app/            # Next.js App Router (pages, layouts, thin API route handlers)
modules/        # Domain modules (auth, workspaces, canvas, documents, tasks, ai, realtime)
  <domain>/
    *.schema.ts       # Zod validation schemas & derived DTO types
    *.repository.ts   # Prisma ORM queries
    *.service.ts      # Business logic & authorization guards
    components/       # Domain-specific UI components
    hooks/            # Domain-specific client hooks
components/     # Reusable UI primitives & landing page components
lib/            # Shared utilities (prisma, env, i18n, auth-session, realtime-token, storage, document-parser, ai/gemini)
server/         # Socket.io real-time server (realtime.ts)
scripts/        # Single-command dev launcher (dev.mjs: Next.js + Socket.io)
prisma/         # Database schema (schema.prisma) & SQL migrations
```

---

## Running Locally

### Prerequisites

- **Node.js** v20 or newer
- **PostgreSQL** v16 or newer
- **Gemini API Key** (for Karsa AI Agent & Task Card generation)

### Setup Steps

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

   Fill in the required variables in `.env`:

   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/spacekarsa"
   AUTH_SECRET="replace-with-a-random-string-at-least-32-chars"
   GEMINI_API_KEY="your-gemini-api-key"
   GEMINI_MODEL="gemini-3.5-flash-lite"
   UPLOAD_DIR="storage/uploads"
   ```

3. **Run database migrations & generate Prisma Client**

   ```bash
   npm run db:migrate
   npm run db:generate
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser. Click **Try Demo** to explore SpaceKarsa right away without signing up.

---

## Useful Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Next.js (`http://localhost:3000`) & Socket.io (`http://localhost:3001`) together |
| `npm run dev:web` | Starts Next.js only (without the real-time server) |
| `npm run dev:realtime` | Starts the Socket.io real-time server separately |
| `npm run build` | Builds the Next.js production bundle |
| `npm run start` | Runs the Next.js production build |
| `npm run start:realtime` | Runs the Socket.io server in production |
| `npm run lint` | Runs ESLint across the repository |
| `npm run db:migrate` | Runs Prisma migrations on the local database |
| `npm run db:deploy` | Applies Prisma migrations for production / Docker VPS |
| `npm run db:generate` | Regenerates Prisma Client (`generated/prisma`) |
| `npm run db:studio` | Opens Prisma Studio for visual database inspection |

Full Prisma command references and Docker VPS deployment notes are available in [`PRISMA_COMMANDS.md`](./PRISMA_COMMANDS.md).

---

## Third-Party & AI Transparency (STACK 2026)

In accordance with STACK 2026 GDGoC ITB transparency guidelines:

1. **Open-Source Libraries:** Next.js, React, Tailwind CSS, Prisma ORM, `pg`, `socket.io`, `socket.io-client`, `zod`, `unpdf`, and `lucide-react` are used as listed in [`package.json`](./package.json).
2. **In-App AI Services:** SpaceKarsa uses the Google Gemini API (`v1beta/interactions`) with Structured JSON Output to generate concept mindmaps, canvas summaries, and *Actionable Task Cards* from prompts, notes, and extracted document text.
3. **AI Coding Assistant Disclosure:** During prototype development, the team used an AI coding assistant to assist with architectural scaffolding, validation schemas, UI refactoring, localization, and debugging. All architectural decisions, functional testing, and system integrations were reviewed and verified by the team.
