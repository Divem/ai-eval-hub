## ADDED Requirements

### Requirement: Density preference modes
The system SHALL support `comfortable` and `compact` UI density modes for calculator and admin workspaces, with `comfortable` as the default mode.

#### Scenario: Default density is comfortable
- **WHEN** a user opens the calculator or admin workspace without a saved density preference
- **THEN** the workspace renders in comfortable density

#### Scenario: User selects compact density
- **WHEN** a user switches the workspace density to compact
- **THEN** calculator and admin workspace chrome, filters, forms, drawers, and tables render with reduced spacing while preserving readable text

#### Scenario: User returns to comfortable density
- **WHEN** a user switches the workspace density from compact to comfortable
- **THEN** calculator and admin workspace chrome, filters, forms, drawers, and tables return to the default spacing

### Requirement: Density preference persistence
The system SHALL persist the selected density mode locally and apply it across calculator and admin routes.

#### Scenario: Preference survives navigation
- **WHEN** a user selects compact density on the calculator and navigates to an admin page
- **THEN** the admin workspace renders in compact density

#### Scenario: Preference survives reload
- **WHEN** a user selects compact density and reloads the page
- **THEN** the workspace renders in compact density after the page becomes interactive

### Requirement: Compact calculator workspace
The system SHALL increase single-screen information density in the calculator workspace when compact mode is active.

#### Scenario: Calculator chrome is reduced
- **WHEN** compact density is active on a desktop calculator viewport
- **THEN** the header, parameter sidebar, summary strip, filter area, and repeated controls consume less vertical or horizontal space than comfortable density

#### Scenario: Calculator table shows more rows
- **WHEN** compact density is active and calculator results are loaded on a desktop viewport
- **THEN** more result rows are visible above the fold than in comfortable density with the same data and viewport size

#### Scenario: Calculator interactions remain available
- **WHEN** compact density is active
- **THEN** users can still edit calculator parameters, filter models, change sorting, change billing/category filters, copy links, and open result details

### Requirement: Compact admin workspace
The system SHALL increase single-screen information density in admin pricing, staging, and scrape-log workflows when compact mode is active.

#### Scenario: Admin chrome is reduced
- **WHEN** compact density is active on a desktop admin viewport
- **THEN** admin navigation, page headers, filter bars, table rows, badges, and action areas consume less space than comfortable density

#### Scenario: Admin tables show more rows
- **WHEN** compact density is active and an admin table has enough rows to scroll
- **THEN** more table rows are visible above the fold than in comfortable density with the same data and viewport size

#### Scenario: Admin drawers and forms remain usable
- **WHEN** compact density is active
- **THEN** users can still inspect pricing sources and create or edit manual pricing entries without clipped labels, overlapping controls, or inaccessible actions

### Requirement: Responsive readability
The system SHALL preserve readability and interaction safety across supported desktop, tablet, and mobile viewports in both density modes.

#### Scenario: Mobile compact mode keeps controls usable
- **WHEN** compact density is active on a mobile viewport
- **THEN** primary inputs, segmented controls, filter triggers, table/detail actions, and admin actions remain tappable and do not overlap

#### Scenario: Text does not overlap in compact mode
- **WHEN** compact density is active on calculator or admin pages
- **THEN** visible labels, values, buttons, badges, and table cells do not overlap adjacent UI elements

#### Scenario: Density changes do not alter domain data
- **WHEN** a user toggles between comfortable and compact density
- **THEN** displayed pricing values, filter selections, sort order, calculated totals, and admin records remain unchanged

### Requirement: Density verification coverage
The system SHALL include automated coverage for density mode behavior in representative calculator and admin workflows.

#### Scenario: E2E verifies density toggle and persistence
- **WHEN** the density behavior is tested in Playwright
- **THEN** the tests verify switching modes, route navigation persistence, and reload persistence

#### Scenario: E2E verifies compact layout health
- **WHEN** compact density is tested in representative desktop and mobile viewports
- **THEN** the tests verify key calculator/admin controls are visible and usable, with no obvious clipped or overlapping primary UI elements
