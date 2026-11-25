<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# SpaceKarsa Engineering & Architecture Guidelines

Refer to `PRD.md` for product scope, feature IDs (`AUTH-*`, `CORE-*`), and database schema. All code written in this repository MUST follow the rules below.

## 1. Clean Architecture & Folder Structure

This project uses root-level Next.js App Router (`@/*` maps to `./*`). Keep strict separation of concerns across layers:

```text
app/                        # Presentation & HTTP transport layer ONLY (pages, layouts, API routes, server actions)
modules/                    # Feature-based domain modules (auth, workspaces, canvas, tasks, documents, ai, realtime)
  <domain>/
    <domain>.schema.ts      # Zod validation schemas & derived DTO types (single source of truth)
    <domain>.repository.ts  # Prisma ORM queries ONLY (no business logic or HTTP logic)
    <domain>.service.ts     # Business logic / use-cases (authz checks, orchestration, transactions)
    components/             # Domain-specific UI components
    hooks/                  # Domain-specific client hooks
prisma/                     # Prisma schema (schema.prisma), SQL migrations (migrations/), seed.ts
lib/                        # Shared infrastructure & pure utilities (env.ts, prisma.ts, errors.ts, api-response.ts, ai/, auth.ts)
components/ui/              # Reusable, domain-agnostic UI primitives
```

### Layer Dependency Rules
- **Dependency flow:** `app/` → `modules/<domain>/*.service.ts` → `modules/<domain>/*.repository.ts` → `lib/prisma.ts`.
- **Thin routes & pages:** Route handlers (`app/api/**/route.ts`) and Server Actions may ONLY parse/validate input, resolve session, call a `service`, and return a formatted response. Never place Prisma queries, business rules, or Gemini SDK calls directly inside `app/` or React components.
- **No cross-repository coupling:** A module needing data from another domain must call that domain's `service`, not reach into another module's `repository`.
- **Pure `lib/`:** Shared utilities and infrastructure adapters in `lib/` must never import from `modules/` or `app/`.

## 2. Clean Code & Zero Redundancy (Strict DRY)

- **Search before creating:** Before adding any helper, hook, UI component, Zod schema, type, or DB query, search `lib/`, `components/ui/`, and `modules/` first. Reuse or generalize existing code instead of duplicating it.
- **Single source of truth for types:** Never duplicate interfaces manually. Derive DB entity types from generated Prisma types (`Prisma.ModelGetPayload`, generated model types) and request/response types from Zod (`z.infer<typeof schema>`).
- **Centralize cross-cutting concerns:** Reuse shared utilities for API responses (`lib/api-response.ts`), typed domain errors (`lib/errors.ts`), auth guards, Prisma client (`lib/prisma.ts`), and environment variables (`lib/env.ts`). Never copy-paste `try/catch` HTTP response boilerplate across route handlers.
- **Single Responsibility & readability:** Keep functions small, cohesive, and single-purpose. Use early returns / guard clauses to avoid deep nesting.
- **No dead code:** Immediately remove unused imports, variables, parameters, types, commented-out code, and obsolete files.
- **Strict TypeScript:** Avoid `any`. Use `unknown` with explicit narrowing or Zod parsing for all untrusted inputs (HTTP requests, file metadata, WebSocket payloads, and LLM JSON outputs).

## 3. Next.js 16 & React 19 Standards

- Default to **Server Components**. Add `'use client'` only on interactive leaf components (e.g., canvas stage, toolbar, voice/camera controls).
- Check `node_modules/next/dist/docs/` before writing Next.js-specific code (async `params`/`searchParams`, route handlers, caching, proxy/middleware).
- Keep client bundles light: never import server-only modules (`lib/prisma.ts`, `pg`, Gemini secret SDK clients) into Client Components.

## 4. Domain, AI/ML & Security Boundaries

- **ML vs LLM separation:** Keep raw input extraction (STT, OCR, PDF text parsing) cleanly separated from LLM reasoning (Gemini Structured Output) and semantic similarity matching (PostgreSQL `JSONB` embeddings + TypeScript Cosine Similarity).
- **AI grounding:** `CORE-06` (Auto-Resource Placement) must ONLY query `document_chunks` scoped to the active `workspace_id`.
- **Authorization in services:** Every workspace, canvas, task card, or document read/write must verify membership (`creator` / `collaborator`) or valid `share_token` inside the service layer.
- **Secrets safety:** Read secrets exclusively through validated `lib/env.ts`; never hardcode or commit `.env` credentials.

## 5. Clean UI & Anti-AI-Slop Design Standards

SpaceKarsa is a calm, spatial productivity tool for university students (inspired by FigJam, Linear, and Notion). Every page and component MUST follow clean UI craft and avoid generic "AI slop" aesthetics:

- **Zero AI-slop tropes:** Never use gratuitous purple/neon glow blobs, flashy multi-color gradient text, heavy drop shadows, noisy glassmorphism, decorative floating orbs, emoji-stuffed headings, repetitive uppercase eyebrow labels above every section, or buzzword pill clutter (`"AI-Powered ✨"`, `"Next-Gen"`, `"Revolutionary"`).
- **Cardless & spatial-first UI:** Avoid wrapping everything in nested boxes/cards. Favor clean open surfaces, hairline borders (`border-zinc-200`), generous vertical breathing room, and minimal chrome — especially on the Infinite Canvas (floating left-aligned toolbar, full-bleed workspace).
- **Disciplined light-first color palette:** Default to crisp neutral light surfaces (`white` / `zinc-50`, dark variant opt-in via `.dark` class only) with **one primary accent** (`indigo-600`). Reserve semantic colors strictly for meaning (emerald for success/completed, amber for deadlines/warnings, red for destructive actions; soft pastels only for canvas sticky notes/tags).
- **Crisp typography & alignment:** Maintain a clear visual hierarchy (`text-balance` on headlines, muted secondary copy), consistent spacing rhythm, `truncate`/`line-clamp` for user-generated titles, and `tabular-nums` for counts, zoom levels, and dates.
- **Complete interaction states:** Every view and action must handle loading skeletons, meaningful empty states, inline validation/error messages, disabled/busy states, and accessible `focus-visible` rings — never dead buttons or silent failures.
- **Mobile, tablet & desktop ergonomics:** Design mobile-first (`360px`+) and verify portrait tablet (`768px`) + short laptop viewports. Use `min-h-dvh`/`h-dvh` instead of `min-h-screen` to avoid mobile browser bar clipping, reserve multi-column split screens and fixed sidebars for `lg:` (`1024px`+), keep key actions directly visible without getting pushed off-screen by `justify-between`/`overflow-hidden`, prevent accidental horizontal overflow, keep mobile touch targets ≥ 40px, and keep floating canvas toolbars clear of content (especially for mobile Camera Scan).
- **DRY UI primitives:** Extract repeated buttons, inputs, modals, badges, and empty states into `components/ui/` rather than duplicating long Tailwind class strings across modules.

## 6. Verification Before Finishing

- Before concluding any implementation task, verify TypeScript compilation (`npx tsc --noEmit`) and linting (`npm run lint`) on touched files, and confirm no duplicate helpers or unused code were introduced.

