## Context

The product is a comparison and operations tool with two dense workflows: the public calculator ledger and the admin pricing backend. Current screens prioritize spacious readability: the calculator uses a 340px sidebar, a 64px sticky header, tall parameter controls, multi-row filter groups, and table cells with generous padding; admin pages use large page headers, a 256px sidebar, and similarly tall table rows. This is visually clean, but it limits how many pricing plans and controls are visible in a single viewport.

The change should improve information density without changing pricing logic, scraper behavior, database schema, or admin APIs. Existing route structure, Tailwind/shadcn-style primitives, `nuqs` query-state usage, and Playwright e2e coverage should be preserved.

## Goals / Non-Goals

**Goals:**

- Add a route-wide UI density mode with `comfortable` and `compact` options.
- Make compact mode visibly reduce vertical and horizontal chrome in calculator and admin workspaces.
- Keep compact mode discoverable through a small control in the primary workspace chrome.
- Persist density preference across calculator and admin routes.
- Keep mobile usable by applying compact changes selectively where touch targets and line wrapping would otherwise degrade.
- Add tests for persistence, table density, and no-overlap behavior on representative desktop and mobile viewports.

**Non-Goals:**

- No redesign of brand, color palette, content hierarchy, or product positioning.
- No changes to quote calculations, pricing source models, scraper/admin API contracts, or database schema.
- No virtualized table implementation unless the final row count proves normal table rendering is insufficient.
- No user-specific server-side preferences; density can remain client-side.

## Decisions

### Use a client-side density provider with local persistence

Introduce a small density provider or hook that exposes `comfortable | compact`, persists to `localStorage`, and sets a root attribute such as `data-density="compact"` on the app shell. This keeps the behavior available across calculator and admin routes without involving auth, API routes, or database state.

Alternative considered: encode density in the URL with `nuqs`. That would make links reproducible, but it would pollute cost-calculator URLs and require every admin route to carry a display-only parameter. Local persistence is better for a durable personal display preference.

### Implement density through tokens and component variants, not page forks

Compact mode should adjust shared spacing values, table cell padding, filter button heights, sidebar widths, header heights, drawer padding, and form gaps through class variants or `data-density` selectors. Shared primitives can receive small `density` variants only where repeated use justifies it; page-specific components can use scoped selectors for one-off layout tightening.

Alternative considered: duplicate compact versions of calculator/admin components. That would be quick initially, but it would double maintenance for filters, tables, and forms.

### Treat calculator and admin as operational workspaces

The primary compact gains should come from reducing chrome: a shorter calculator/admin header, a narrower parameter/admin sidebar on desktop, collapsed or single-line filter groups where possible, denser table rows, and tighter detail drawers. Table data remains the main content and must keep clear column boundaries, numeric alignment, and readable secondary metadata.

Alternative considered: hide columns by default. That increases rows-per-screen but reduces comparison value. Column hiding should be limited to narrow/mobile breakpoints, not the main compact desktop behavior.

### Mobile compact mode is conservative

On mobile, compact mode may reduce section padding and repeated gaps, but controls must keep usable tap targets and avoid creating horizontally clipped labels. The mobile calculator should keep the parameter form and results readable even if compact mode is enabled from desktop.

Alternative considered: disable compact mode on mobile. That would be simpler, but it creates inconsistent behavior for persisted preferences and misses safe density wins such as tighter section spacing.

## Risks / Trade-offs

- [Risk] Compact tables can become hard to scan if row height is reduced too aggressively. → Mitigation: preserve readable font sizes, keep vendor/plan hierarchy, and test representative row counts visually.
- [Risk] A global density attribute can accidentally affect marketing/landing components. → Mitigation: scope density selectors to calculator/admin shells or explicit workspace containers.
- [Risk] Hydration mismatch can occur if server-rendered markup assumes a density before `localStorage` is available. → Mitigation: render a stable default and apply persisted density after mount, or use a cookie-free client wrapper that avoids text/content changes during hydration.
- [Risk] Manual admin pages and drawers may drift if only the main tables are compacted. → Mitigation: include admin drawer/form spacing in the task list and e2e checks.
- [Risk] Compact filters can wrap awkwardly in Chinese labels. → Mitigation: test desktop, tablet, and mobile widths; use responsive wrapping or dropdown grouping rather than viewport-scaled text.

## Migration Plan

1. Add density state and a small toggle control without changing the default layout.
2. Apply compact styles to calculator shell, filters, result table, and detail drawer.
3. Apply compact styles to admin shell, pricing/staging/scrapes tables, filters, and manual/source drawers.
4. Add/extend Playwright tests for toggling, persistence, desktop density, and mobile usability.
5. Rollback is removing the provider/toggle and compact selectors; default comfortable layout remains the baseline.

## Open Questions

- Should the compact toggle live in the existing top header next to theme controls, or in a workspace toolbar near filters? Default recommendation: top header for global preference discoverability.
- Should compact mode include column visibility controls in the first iteration? Default recommendation: no; keep this change focused on density and layout, then add column customization later if users still need more control.
