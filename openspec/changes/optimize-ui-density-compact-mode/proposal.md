## Why

The current calculator and admin screens use generous spacing, tall controls, and large table rows, which makes comparison-heavy workflows require more scrolling than necessary. Users need a denser layout option so more pricing plans, filters, and operational data are visible in one screen without sacrificing readability.

## What Changes

- Add a UI density capability with a default comfortable layout and a user-selectable compact mode.
- Reduce vertical chrome in calculator and admin workspaces by tightening headers, filters, sidebars, tables, drawers, and repeated form controls.
- Preserve responsive behavior so compact mode improves information density on desktop and tablet while remaining usable on mobile.
- Persist the user's density preference across calculator and admin routes.
- Add visual and automated checks that verify dense tables, filters, and controls remain readable and do not overlap.

## Capabilities

### New Capabilities

- `ui-density-layout`: Covers density modes, compact layout behavior, persistence, and minimum usability/readability requirements for calculator and admin workflows.

### Modified Capabilities

- None.

## Impact

- Affected UI areas: `app/calculator/page.tsx`, calculator form/table/detail components, `app/admin/*` pages, admin drawers/forms, and shared UI primitives where density variants are useful.
- Affected styling: global layout utilities, Tailwind class conventions, and any shared density tokens or context/provider introduced for route-wide density state.
- Affected tests: Playwright coverage for calculator/admin density behavior, mobile regression checks, and focused component/unit tests if density state is factored into reusable helpers.
- No API, database, scraper, or pricing calculation contract changes are expected.
