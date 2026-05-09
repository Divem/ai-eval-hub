# AI Eval Hub System Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current v1 skeleton into a usable enterprise cost ledger with seeded catalog data, quoteable plans, reference-style calculator UI, and an admin pricing management console.

**Architecture:** Keep the existing Next.js App Router, Drizzle, and quote engine boundaries. Add a pure catalog seed module as the source of truth for initial vendors/products/plans, add a pricing JSONB adapter so wrapped scraper/manual data works with calculators, then rebuild calculator and admin surfaces around the same catalog contract.

**Tech Stack:** Next.js 15, TypeScript, Drizzle ORM, PostgreSQL, nuqs, TanStack Table, Tailwind CSS, shadcn/ui, Vitest, Playwright.

---

### Task 1: Pricing JSONB Contract

**Files:**
- Create: `lib/quote/pricing-jsonb.ts`
- Create: `tests/unit/quote/pricing-jsonb.test.ts`
- Modify: `lib/quote/engine.ts`
- Modify: `app/api/admin/manual/route.ts`

- [ ] Add tests proving wrapped `{ billing_model, currency, data }` and legacy raw JSON both normalize to calculator input.
- [ ] Implement `unwrapPricingData`, `wrapPricingJsonb`, and `getPricingCurrency`.
- [ ] Use normalization in `runQuote`.
- [ ] Validate/wrap Admin manual JSON before insert.

### Task 2: Seeded Catalog and FX

**Files:**
- Create: `lib/catalog/seed-data.ts`
- Create: `tests/unit/catalog/seed-data.test.ts`
- Modify: `scripts/seed-vendors.ts`

- [ ] Add tests for exactly 16 vendors, at least 26 plans, every plan referencing an existing product, and every plan using a valid pricing JSONB shape.
- [ ] Move vendor seed into `lib/catalog/seed-data.ts`.
- [ ] Add products and 26 initial pricing plans matching the PRD vendor scope.
- [ ] Seed a default USD/CNY FX row so `/api/quote` can return results after one seed command.

### Task 3: Ledger-Style Calculator

**Files:**
- Modify: `app/calculator/page.tsx`
- Modify: `components/calculator/input-form.tsx`
- Modify: `components/calculator/advanced-panel.tsx`
- Modify: `components/calculator/results-table.tsx`
- Modify: `components/calculator/result-detail-drawer.tsx`
- Modify: `app/globals.css`
- Modify: `tests/e2e/main-flow.spec.ts`
- Modify: `tests/e2e/sanity.spec.ts`

- [ ] Create the reference layout: top status bar, fixed left parameter rail, dense main results table.
- [ ] Add visible currency, billing type, vendor category, and model tier controls backed by URL state.
- [ ] Render plan count, per-person monthly cost, confidence bars, source links, and detail dialog.
- [ ] Keep mobile usable by stacking the parameter rail above the table.

### Task 4: Admin Pricing Console

**Files:**
- Modify: `app/admin/layout.tsx`
- Modify: `app/admin/page.tsx`
- Modify: `app/admin/manual/page.tsx`
- Modify: `app/admin/staging/page.tsx`
- Modify: `app/admin/scrapes/page.tsx`
- Modify: `components/admin/manual-form.tsx`
- Modify: `tests/e2e/admin-flow.spec.ts`

- [ ] Rebuild admin shell with a left nav matching the reference.
- [ ] Make `/admin` a pricing plans management table with filters and confidence badges.
- [ ] Keep staging/scrapes/manual reachable and visually consistent.
- [ ] Update E2E assertions for the new admin copy.

### Task 5: Verification

**Files:**
- Modify as needed only when verification exposes a concrete failure.

- [ ] Run focused red/green tests for the pricing JSONB and catalog seed changes.
- [ ] Run `pnpm test`.
- [ ] Run `pnpm build`.
- [ ] Run `pnpm test:e2e` from a clean port 3000.
