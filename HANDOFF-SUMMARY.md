Here's the complete handoff summary:

---

# Town CMS — Complete Handoff Summary

**For:** Next development agent or collaborator
**From:** Adhe (Roundrive Digital Indonesia, Surabaya)
**Status:** Pre-development — architecture complete, monorepo setup in progress

---

## Who is building this

Adhe — UI/UX designer and developer, founder of Roundrive Digital Indonesia. Primary clients are government agencies, universities (ITS Surabaya, UNAIR), and state-owned enterprises in Indonesia. Has direct experience managing ITS's 150+ site WordPress Multisite network — Town is built to solve the real pain points discovered there.

---

## What is Town

An open source, self-hosted, headless CMS with a visual page builder — targeting government and university clients in Indonesia. B2B exclusively. White-label, open core business model.

**Brand:**
```
Product name:  Town
Domains:       use.town (primary), town.build (reserved)
npm scope:     @usetown/*
X:             @usetown or @usetowncms
Tagline:       "Build where people gather"
               "Content management, finally civilized"
               "No-code friendly. Developer ready."
```

---

## Current strategy — Page builder first

**Do not start with the full CMS. Start with the open source page builder.**

The reasoning:
```
Full CMS launch:
  → 8-10 months to ship
  → Hard to explain, hard to demo
  → Heavy infrastructure required
  → No community before launch

Page builder first:
  → 6-8 weeks to MVP
  → "Beautiful drag-drop builder" — everyone gets it
  → Zero backend required
  → Builds community, validates UI/UX
  → Government clients can see a polished demo early
  → JSON export becomes the onramp to full CMS
```

This is the trojan horse strategy — page builder builds the audience, full CMS is the natural upgrade.

---

## Phase 1 — Open Source Page Builder MVP (current focus)

### What it is

```
Town Builder (standalone, open source, zero backend)
  ├── Beautiful headless GrapesJS UI
  ├── Svelte 5 admin interface
  ├── Tailwind CSS pre-loaded in canvas (instant, no delay)
  ├── Block library (10-15 pre-built blocks)
  ├── Custom toolbar (Svelte 5, your own icons/colors)
  ├── Style panel (colors, typography, spacing)
  ├── Layer manager
  ├── Responsive preview (mobile/tablet/desktop)
  └── Export options:
        ├── HTML + Tailwind CDN (single file)
        ├── JSON (TownPage schema — the ecosystem seed)
        └── ZIP (assets + HTML)
```

### Monorepo structure (Phase 1 only)

```
town/
├── packages/
│   ├── builder/     ← SvelteKit + GrapesJS + Tailwind (main focus)
│   └── core/        ← shared types only (TownComponent, TownPage)
├── apps/
│   └── web/         ← SvelteKit marketing/landing site
├── turbo.json
├── package.json     ← Bun workspaces root
└── tsconfig.json
```

### Tooling

```
Runtime:       Bun
Monorepo:      Bun workspaces + Turborepo
Framework:     Svelte 5 + SvelteKit
Styling:       Tailwind CSS v4
Page builder:  GrapesJS (headless mode)
Language:      TypeScript throughout
```

### Turbo pipeline

```json
{
  "$schema": "https://turbo.build/schema.json",
  "ui": "tui",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".svelte-kit/**", "dist/**"]
    },
    "dev": {
      "dependsOn": ["^build"],
      "persistent": true,
      "cache": false
    },
    "check": { "dependsOn": ["^build"] },
    "clean": { "cache": false }
  }
}
```

### Root package.json

```json
{
  "name": "town",
  "private": true,
  "workspaces": ["packages/*", "apps/*"],
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "check": "turbo check",
    "clean": "turbo clean"
  },
  "devDependencies": {
    "turbo": "latest",
    "typescript": "latest"
  }
}
```

---

## Core types — @usetown/core

Pure TypeScript, zero dependencies, zero framework. This is the contract everything else builds on.

```typescript
// packages/core/src/types/builder.ts

export interface TownComponent {
  id: string
  type: string
  classes: string[]           // Tailwind classes
  attributes?: Record<string, string>
  content?: string            // text nodes
  children?: TownComponent[]
  props?: Record<string, unknown>
}

export interface TownPage {
  id: string
  version: string
  name: string
  components: TownComponent[]
  meta?: {
    title?: string
    description?: string
  }
  createdAt: string
  updatedAt: string
}

export const TOWN_VERSION = '0.0.1'
```

```json
// packages/core/package.json
{
  "name": "@usetown/core",
  "version": "0.0.1",
  "type": "module",
  "exports": { ".": "./src/index.ts" }
}
```

---

## Page builder — @usetown/builder

### GrapesJS approach — headless mode

Strip ALL default GrapesJS UI. Build every panel, toolbar, and control in Svelte 5. GrapesJS only provides the canvas and component model.

```typescript
// headless init
const editor = grapesjs.init({
  container: editorContainer,
  panels: { defaults: [] },         // no panels
  blockManager: { appendTo: null }, // no block panel
  styleManager: { sectors: [] },    // no style panel
  layerManager: { appendTo: null }, // no layer manager
  traitManager: { appendTo: null }, // no trait manager
  storageManager: false,            // no auto-save
  canvas: {
    styles: [
      'https://cdn.tailwindcss.com' // full Tailwind, instant classes
    ]
  }
})

// inject theme tokens separately after init
editor.on('load', () => {
  const frame = editor.Canvas.getFrameEl()
  const style = frame.contentDocument.createElement('style')
  style.textContent = `:root { --color-primary: #your-color; }`
  frame.contentDocument.head.appendChild(style)
})
```

### Tailwind in canvas — performance strategy

```
Editing mode:
  → Full Tailwind CSS pre-loaded via CDN in canvas
  → Instant visual feedback, zero compilation delay
  → Click class → CSS already exists → updates immediately

Export/Save:
  → Compile only classes actually used
  → Optimized production CSS
  → Clean output file
```

**Never compile on edit** — always pre-load full Tailwind in canvas.

### Selection highlight customization

```css
/* override in builder's global CSS */
.gjs-selected {
  outline: 2px solid var(--color-primary) !important;
  outline-offset: 1px;
}

.gjs-hovered {
  outline: 1px dashed var(--color-primary) !important;
  opacity: 0.8;
}

.gjs-toolbar {
  background-color: #1a1a1a;
  border-radius: 6px;
}

.gjs-toolbar-item {
  color: #ffffff;
}

.gjs-toolbar-item:hover {
  background-color: #333;
}
```

### Custom toolbar in Svelte 5

```svelte
<!-- CustomToolbar.svelte -->
<script lang="ts">
  const fontSizes = {
    'Small': 'text-sm', 'Base': 'text-base',
    'Large': 'text-lg', 'XL': 'text-xl', '2XL': 'text-2xl'
  }

  function applyFontSize(cls: string) {
    const selected = editor.getSelected()
    Object.values(fontSizes).forEach(c => selected.removeClass(c))
    selected.addClass(cls)
    // instant — CSS pre-loaded, no delay
  }
</script>
```

### MVP block library (10-15 blocks)

```
Phase 1 blocks:
  ├── Hero section
  ├── Text block (Portable Text / rich text)
  ├── Image
  ├── Button
  ├── Two-column layout
  ├── Three-column layout
  ├── Divider
  ├── Card
  ├── Card grid
  ├── Navigation bar
  ├── Footer
  ├── Call to action
  └── Stats/numbers row
```

### Export formats

```typescript
// export as HTML
function exportHTML(editor: GrapesJSEditor): string {
  const html = editor.getHtml()
  const css = editor.getCss()
  return `<!DOCTYPE html>
<html>
<head>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>${css}</style>
</head>
<body>${html}</body>
</html>`
}

// export as TownPage JSON
function exportJSON(editor: GrapesJSEditor): TownPage {
  return {
    id: crypto.randomUUID(),
    version: TOWN_VERSION,
    name: 'Untitled Page',
    components: editor.getProjectData().pages[0].frames[0].component.components,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
}
```

### Export panel hint toward ecosystem

```
Export panel:
  ├── Export as HTML     ← works now
  ├── Export as JSON     ← works now
  ├── Export as ZIP      ← works now
  └── Connect to Town CMS ← "Coming soon — URL Manager,
                             content collections, user roles and more"
```

### MVP development timeline

```
Week 1-2 — Foundation
  ├── Monorepo working (bun dev runs all packages)
  ├── GrapesJS canvas renders in SvelteKit
  ├── Headless mode — all default UI stripped
  └── Tailwind CDN loaded in canvas, instant classes

Week 3-4 — Core builder UI
  ├── Custom toolbar in Svelte 5
  ├── Selection highlight → brand colors
  ├── 5 basic blocks working
  ├── Basic style panel (font, color, spacing)
  └── Layer manager basic version

Week 5-6 — Block library + polish
  ├── All 12-15 blocks working
  ├── Responsive preview tabs (mobile/tablet/desktop)
  ├── Beautiful UI throughout
  └── Local storage save/load

Week 7-8 — Export + launch
  ├── HTML export
  ├── JSON export (TownPage format)
  ├── ZIP export
  ├── apps/web landing page live
  └── Open source on GitHub
```

---

## Phase 2 — Full Town CMS (after builder gains traction)

### Expanded monorepo

```
town/
├── packages/
│   ├── builder/       ← page builder (Phase 1)
│   ├── core/          ← types + business logic
│   ├── api/           ← Elysia REST API
│   ├── db/            ← Drizzle + Postgres adapter
│   ├── sdk/           ← typed client for frontend devs
│   └── renderer/      ← SvelteKit SSR (no-code clients)
├── apps/
│   ├── web/           ← marketing site
│   └── template/      ← SvelteKit starter for developer clients
├── turbo.json
└── package.json
```

### Full tech stack

```
Runtime:          Bun
Monorepo:         Bun workspaces + Turborepo
Admin UI:         Svelte 5 + SvelteKit
API:              Elysia (@elysiajs/node for Node adapter)
Database:         Postgres (primary)
ORM:              Drizzle ORM
DB pooling:       PgBouncer (for 150+ sites)
Auth:             better-auth
Reverse proxy:    Caddy (auto SSL, wildcard subdomains)
File storage:     R2/S3 (metadata in Postgres)
Cache:            KV (Redis / Cloudflare KV)
Analytics:        Umami (self-hosted, Docker)
Monitoring:       Uptime Kuma (self-hosted, Docker)
Scheduler:        pg_cron
Search:           Postgres FTS + GIN index (default)
                  Meilisearch adapter (premium)
```

### Package responsibilities

**@usetown/core — pure TypeScript, zero framework**
- All types and interfaces
- DatabaseAdapter interface (contract for db package)
- Auth config (better-auth initialization)
- Role constants + permission functions
- SEO audit logic (pure functions)
- Search indexing helpers
- Name variant generator (for People profiles)
- Slug suggestion generator
- Redirect chain collapse logic
- TownComponent / TownPage types (from Phase 1)
- Migration runner (auto-runs on API startup)
- TierLimits (free/premium/enterprise enforcement)

**@usetown/db — adapter pattern**
- Implements DatabaseAdapter interface from core
- Postgres adapter (primary, using Drizzle ORM)
- SQLite adapter (alternative)
- D1 adapter (Cloudflare alternative)
- PgBouncer connection pooling
- Schema-per-site isolation
- `_town_migrations` table per schema

**@usetown/api — Elysia REST API**
- `createCMSApi(db)` factory function
- Site resolver middleware (reads Host header, identifies site)
- Redirect resolver middleware (runs before content serving)
- Reserved subdomain check
- better-auth mounted at `/auth/*`
- Auth middleware for `/api/*`
- All REST endpoints
- `/api/search` with highlights
- `/media/w/*` and `/media/s/*` serving
- Sitemap auto-generation
- Node adapter for government servers

**@usetown/admin — Svelte 5**
- Separate SvelteKit app (own port in dev)
- HTTP only communication with API
- Shares types from @usetown/core only
- GrapesJS page builder embedded (Phase 2 premium)
- Context switcher (workspace ↔ site)

**@usetown/renderer — Svelte SSR**
- SvelteKit SSR app
- Dynamic `[...slug]` route driven by URL Manager
- BlockRenderer maps TownComponent JSON → Svelte components
- Theme tokens from API injected as CSS variables
- Caddy-cached for static-like performance
- Optional SSG "Publish Site" mode

**apps/template — developer client starter**
- Minimal SvelteKit app, no CMS logic
- Plain fetch wrapper or @usetown/sdk
- adapter-node by default, swappable

---

## Database architecture

### Two-layer schema design

```
town_global schema    ← global, cross-workspace tables
  workspaces, sites, users, licenses,
  workspace_members, site_members, super_admins,
  reserved_subdomains, notifications, system_info

Per-site schemas       ← one schema per site
  its_main.*           ← ITS main site content
  its_news.*           ← ITS news content
  workspace_its.*      ← ITS shared resources
```

### town_global key tables

```sql
-- workspaces
id, name, slug, owner_id, created_at, updated_at

-- licenses
id, workspace_id, tier (free/premium/enterprise),
sites_limit, valid_until, license_key

-- sites
id, workspace_id, name, slug, schema_name,
base_url, url_strategy (subdomain/subfolder/root),
is_root, locale_default, status, staging_for

-- workspace_members
id, workspace_id, user_id,
role (workspace_admin/member)

-- site_members
id, site_id, user_id,
role (site_admin/editor/author/viewer)

-- super_admins
id, user_id (vendor access only)

-- reserved_subdomains
id, workspace_id, subdomain
(e.g. "portal", "mail", "siakad" for ITS)
```

### Per-site schema key tables (drafted, not yet implemented)

```
collections, content, url_routes, redirects,
media, folders, people, publications, research_projects,
collection_search_config, ui_strings, notifications
```

---

## The URL Manager — Town's unique core feature

**Core philosophy:** Pages exist independently from their URL. URL assignment is the publishing switch — not draft status.

```
Traditional CMS:
  Page exists = publicly accessible = crawlable by Google

Town:
  Page exists ≠ accessible
  URL assigned → page goes live
  URL unassigned → page invisible, never crawled
```

### url_routes table

```
path, locale, site_id
type: page | collection | redirect | external
target_id         ← content reference
redirect_to
status: active | inactive | redirect
meta_title        ← SEO override (wins over page default)
meta_description
og_image
canonical_url
robots            ← index/noindex
scheduled_at      ← pg_cron scheduled publishing
```

### Benefits over draft status

```
✅ Unlimited unpublished pages — never accidentally crawled
✅ Natural A/B testing — reassign URL between page versions
✅ Sitemap auto-generated from active routes only
✅ SEO team manages URLs independently from content editors
✅ URL stable even when content changes
✅ Pattern for People profiles — profiles exist, go live when URL assigned
```

---

## Redirect system

Three types:
```
Type 1 — Exact match (auto from URL reassignment)
Type 2 — Pattern with named parameters
  /news/{year}/{month}/{slug} → /news/{slug}
  One rule handles thousands of date-based URLs
Type 3 — Bulk CSV import (Screaming Frog compatible)
```

Key features:
```
Redirect chain auto-collapse   A→B→C becomes A→C
Hit count per rule             identify dead redirects
301/302/307/308/410 Gone       410 = remove from Google index
Pattern rules cached in KV     no DB hit per visitor request
Redirect middleware runs first always before content serving
Auto sitemap ping on save      accelerates Google re-indexing
```

Google-indexed old URL flow:
```
Old URL hits → middleware → 301 → new URL →
browser follows → correct page loads →
sitemap updated → Google re-indexes in 1-3 months
```

---

## Localization

Translation table approach — one canonical row + translation rows linked by `translation_group_id`.

```
content table
├── translation_group_id    ← links all translations
├── locale: "id" | "en"
├── slug                    ← locale-aware
│                             UNIQUE(slug, locale, site_id)
├── full_path               ← stored materialized column
└── parent_id               ← same-locale parent
```

**full_path strategy:**
- Stored, not computed per request
- KV cached, purged only on slug/parent change
- Cascade: `REPLACE(full_path, '/old', '/new') WHERE full_path LIKE '/old%'`

**API response includes translations array:**
```json
{
  "full_path": "/tentang/sejarah",
  "translations": [
    { "locale": "id", "slug": "sejarah", "full_path": "/tentang/sejarah" },
    { "locale": "en", "slug": "history", "full_path": "/about/history" }
  ]
}
```

---

## People / Lecturer profiles

First-class entity type alongside Pages and Collections — critical for university clients.

```
people table
├── first_name, last_name, middle_name
├── titles_prefix: ["Prof.", "Dr."]       JSONB array
├── titles_suffix: ["S.T.", "M.T."]      JSONB array
├── name_variants: JSONB
│     display, formal, informal, citation, short, initials
├── gender: M | F                         Indonesian salutation
├── nidn                                  Kemdikbud ID
├── scopus_id, google_scholar_id, orcid_id
├── expertise: JSONB
├── slug_suggestion                       auto-generated hint
├── external_id                           HR system reference
└── search_vector                         FTS index
```

**Slug suggestion priority:**
```
base → dept suffix → title suffix → NIDN last 4 digits
"budi-santoso" → "budi-santoso-ti" → "budi-santoso-5678"
NIDN suffix = guaranteed unique fallback
```

**NIDN Kemdikbud auto-fill (core, free)** — more reliable than university internal HR API.

**Related entities:** research_projects, publications, seminars. JSONB authors field handles mixed internal + external collaborators.

---

## Multisite & Workspace (Premium)

### Tier structure

```
Free
  └── 1 workspace, 1 site

Premium
  └── 1 workspace, unlimited sites
      (ITS fits here — 150 sites, one workspace)

Enterprise
  └── Multiple workspaces, unlimited sites
      (agencies managing separate client organizations)
```

### Admin URL structure

```
Single admin URL: admin.its.ac.id (or its.ac.id/admin)

Workspace context: /admin/
Site context:      /admin/{site-slug}/
  /admin/informatika/
  /admin/informatika/content
  /admin/informatika/url-manager
  /admin/informatika/settings
```

### Reserved slugs (prevent conflicts)

```
"members", "settings", "features", "shared-media",
"system", "billing" — cannot be used as site slugs
```

### Context switcher (Vercel-inspired)

```
Free:      no switcher (one site only)
Premium:   workspace name + site list
Enterprise: workspace list + site list per workspace
```

Single admin URL — context changes via switcher, never separate admin URLs per site.

---

## Networking — Caddy

```
Caddyfile pattern:

# Reserved subdomains FIRST (explicit before wildcard)
portal.its.ac.id { reverse_proxy portal-server:8080 }
mail.its.ac.id   { reverse_proxy mail-server:25 }

# Roupa-managed — wildcard LAST
its.ac.id { ... }
*.its.ac.id { reverse_proxy api:3000 }
```

### docker-compose per client

```yaml
services:
  caddy:       ports: 80, 443 only (faces internet)
  api:         expose: 3000 (internal only)
  admin:       expose: 4000 (internal only)
  renderer:    expose: 5000 (internal only)
  postgres:    expose: 5432 (internal only)
  pgbouncer:   expose: 6432 (internal only)
  umami:       expose: 3001 (internal only)
  uptime-kuma: expose: 3002 (internal only)
```

SSL: DNS challenge via Cloudflare API token — Caddy handles wildcard cert renewal automatically.

---

## Tier feature breakdown

```
Free (MIT, open source)
  ├── Page builder (export HTML/JSON/ZIP)   ← Phase 1 standalone
  ├── Full content management
  ├── Collections with visual schema builder
  ├── Portable Text (TipTap)
  ├── Media library (workspace/site tier)
  ├── People/lecturer profiles
  ├── Localization (translation table)
  ├── Parent-child URL hierarchy
  ├── URL Manager
  ├── Exact + pattern redirects
  ├── Bulk CSV redirect import
  ├── Redirect chain auto-collapse
  ├── Basic SEO audit (per URL assignment)
  ├── Sitemap auto-generation
  ├── Scheduled publishing (pg_cron)
  ├── Postgres FTS search
  ├── REST API + SDK
  ├── Single site
  ├── Site duplication (structure only)
  ├── Subdomain reservation management
  ├── Umami analytics integration
  └── NIDN Kemdikbud auto-fill

Premium (annual license)
  ├── Unlimited sites (1 workspace)
  ├── Multisite management
  ├── Page Builder embedded in CMS admin
  ├── Renderer package (no-code clients)
  ├── Theme marketplace
  ├── Advanced SEO + Google Search Console
  ├── Search analytics + zero results report
  ├── Meilisearch adapter
  ├── Staging site creation
  ├── Structure + content duplication
  ├── Staging → production promotion
  ├── Redirect hit analytics
  └── RAG Chatbot (Senopati-based)

Enterprise (custom pricing)
  ├── Multiple workspaces
  ├── SSO/SAML
  ├── Audit logs
  ├── White-label license
  ├── PDF analytics reports
  ├── HR sync integration
  ├── Full clone duplication
  └── SLA + priority support
```

---

## Business model

**Exclusively B2B. Never B2C.**

```
Target segments:
  Tier 1 → Small govt unit / department
            1 site, < 10 editors
            Budget: Rp 30-80 juta/year

  Tier 2 → University faculty / large govt agency
            3-10 sites, 10-50 editors
            Budget: Rp 80-250 juta/year

  Tier 3 → Full university / ministry
            50-200 sites, 50-200+ editors
            Budget: Rp 250 juta - 1 miliar/year
            ITS full network = potential Rp 450-750 juta/year

Revenue streams:
  Design service        Rp 30-80 juta   one-time
  CMS deployment        Rp 10-20 juta   one-time
  Training              Rp 5-10 juta    one-time
  Basic maintenance     Rp 2-5 juta/month
  Standard maintenance  Rp 5-15 juta/month
  Premium maintenance   Rp 15-30 juta/month
  Annual license        Rp 15-150 juta/year

Indonesian procurement:
  < Rp 50 juta  → pengadaan langsung (fast, no tender)
  Structure pricing to fit under this threshold per line item
```

**Deployment models:**
```
Option A — Your managed server (you host multiple clients)
  → Cheaper for client
  → You manage one server
  → Strong margin

Option B — Client's own server (data sovereignty)
  → Government clients often require this
  → You maintain via SSH + maintenance contract
  → Client pays own VPS
```

**Revenue projection:**
```
Year 1  → ~Rp 96 juta   (1 paying client)
Year 2  → ~Rp 594 juta  (5 clients)
Year 3  → ~Rp 1.5 miliar (15 clients)
```

---

## Scale target

Designed for 150+ sites (ITS benchmark):

```
PgBouncer       → 1000 client connections → 20-50 actual DB connections
Schema-per-site → 150 Postgres schemas, well within limits
Stateless API   → horizontal scaling via load balancer
Caddy cache     → most visitor requests never hit API
Auto-migrations → one command migrates all schemas

Server sizing:
  < 50 sites    → 4 vCPU, 8GB RAM   (~$40-80/month)
  150 sites     → 8 vCPU, 16GB RAM  (~$80-150/month)
  150 sites HT  → 16 vCPU, 32GB + read replica (~$200-400/month)
```

Outperforms WordPress Multisite: async runtime, connection pooling, schema isolation, KV caching, automated migrations.

---

## Admin sidebar navigation

```
TOWN (single admin URL)

  Dashboard

  ── CONTENT ──
  Pages / Collections / People / Media

  ── STRUCTURE ──
  URL Manager / Navigation / Collections Schema

  ── APPEARANCE ──
  Themes / Page Builder (premium)

  ── INSIGHTS ──
  Analytics / SEO Audit / Search Analytics

  ── FEATURES ──
  [dynamic — activated premium features]

  ── SETTINGS ──
  Workspace / Members / Localization
  Integrations / Features / System

Role visibility:
  Author          → Content only
  Editor          → + URL Manager, Navigation
  Site Admin      → + Structure, Themes, SEO, Members
  Workspace Admin → + Workspace, Integrations, System
```

---

## Versioning strategy

All `@usetown/*` packages version together. Auto-migration on API startup. `_town_migrations` table per schema. One runner loops all schemas.

```
Never remove API endpoints  → deprecate first
Never rename fields         → add alias, keep old
Only additive changes       → never breaking in minor
Major bump                  → only for true breaking changes
```

Update flow (zero downtime):
```
bun update @usetown/api @usetown/admin
docker compose up -d --no-deps --build api
Auto-migrations run on startup
Check logs → confirm → done
```

---

## SEO audit features

**Page-level (free) — triggered on URL assignment:**
- Meta: title length, description, OG image, canonical
- Content: H1, heading hierarchy, alt text, word count
- URL: slug cleanliness, parent path exists
- Localization: translations exist per active locale
- Scoring: Green / Yellow / Red

**Site-level (premium):**
- Technical: sitemap, robots.txt, broken links, redirect chains
- Content gaps: orphan pages, missing translations
- Umami correlation: bounce rate, zero-visit pages

**GSC integration (premium):** impressions, clicks, position per URL inline in URL Manager.

---

## Search

Postgres FTS + GIN index. Collection-level field weight config. Two modes: internal admin search (all content) and public API (active + assigned only, locale-aware, rate-limited).

Response includes `highlight` field — pre-rendered HTML snippets with `<mark>` tags.

Search analytics (premium): zero-result queries = content gap report.

Adapter pattern:
```
PostgresSearchAdapter  ← free, default
MeilisearchAdapter     ← premium, large archives
```

---

## AI coding workflow

- Claude Chat for planning and architecture (like this conversation)
- Write every line yourself — own your codebase
- Claude Chat for specific blockers and questions
- Claude Code selectively for review/debugging only
- Rule: never accept AI-generated code you cannot explain line by line

---

## Anthropic Console setup

```
Workspace: "Town" in console.anthropic.com
API key 1: town-dev      → local development
API key 2: town-opencode → IDE (Opencode)
Monthly spend limit set per workspace
Keys in .env, never committed to git
```

---

## Immediate next steps (for next agent)

```
Priority 1 — Complete monorepo setup
  ✅ Root package.json (Bun workspaces)
  ✅ turbo.json pipeline
  ✅ packages/core types (TownComponent, TownPage)
  → packages/builder SvelteKit setup
  → packages/builder GrapesJS installed
  → bun dev runs both builder + web

Priority 2 — GrapesJS canvas working
  → Headless mode (strip all default UI)
  → Tailwind CDN loaded in canvas
  → Selection highlight → custom brand colors
  → Verify instant class application (no delay)

Priority 3 — Custom builder UI (Svelte 5)
  → Toolbar component
  → Block manager sidebar
  → Style panel (font, color, spacing)
  → Layer manager

Priority 4 — Block library (5 blocks first)
  → Hero, Text, Image, Button, Two-column

Priority 5 — Export
  → HTML export
  → JSON export (TownPage format)
  → Share on social media as PoC
```

---

## What NOT to build yet

```
❌ Database schema (Phase 2)
❌ Elysia API (Phase 2)
❌ Authentication (Phase 2)
❌ Admin dashboard (Phase 2)
❌ Multisite features (Phase 2)
❌ URL Manager (Phase 2)
❌ Anything that needs a backend
```

The entire Phase 1 goal is a beautiful, standalone, zero-backend page builder that runs in a browser, exports clean files, and demonstrates the Town vision to the world.
