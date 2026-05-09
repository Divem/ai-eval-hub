## 1. Density State and Controls

- [x] 1.1 Add a client-side density provider or hook with `comfortable` and `compact` modes, defaulting to `comfortable`.
- [x] 1.2 Persist the selected density mode in `localStorage` and apply it across calculator and admin route navigation.
- [x] 1.3 Expose the active density through a scoped root attribute or class on calculator/admin workspace shells.
- [x] 1.4 Add a compact density toggle to primary workspace chrome near existing display controls.

## 2. Calculator Workspace Density

- [x] 2.1 Tighten calculator header, summary strip, and desktop parameter sidebar spacing in compact mode.
- [x] 2.2 Add compact spacing for calculator parameter inputs, segmented controls, advanced options, and reset action.
- [x] 2.3 Rework calculator filter/sort groups so compact mode reduces vertical wrapping while preserving selected model visibility.
- [x] 2.4 Add compact table header, row, and cell spacing for calculator results without changing displayed pricing data.
- [x] 2.5 Tighten calculator result detail drawer spacing in compact mode and verify all detail actions remain reachable.

## 3. Admin Workspace Density

- [x] 3.1 Tighten admin sidebar, nav links, page headers, and filter bars in compact mode.
- [x] 3.2 Add compact table header, row, cell, badge, and action spacing for pricing, staging, and scrape-log admin tables.
- [x] 3.3 Add compact spacing for pricing source drawer, manual plan drawer, and manual entry form controls.
- [x] 3.4 Verify admin compact mode does not affect pricing queries, approval behavior, scraper log display, or manual submission payloads.

## 4. Responsive and Visual Verification

- [x] 4.1 Add or extend Playwright coverage for density toggle behavior, route navigation persistence, and reload persistence.
- [x] 4.2 Add desktop e2e assertions that compact calculator/admin tables show more above-the-fold rows than comfortable mode for the same viewport and data.
- [x] 4.3 Add mobile e2e coverage for compact calculator and admin screens to verify key controls remain visible and tappable.
- [x] 4.4 Capture or inspect representative desktop and mobile layouts to check for clipped labels, overlapping text, and broken table/filter wrapping.
- [x] 4.5 Run the existing unit/e2e verification suite relevant to calculator and admin workflows.
