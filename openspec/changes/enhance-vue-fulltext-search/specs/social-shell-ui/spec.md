# Spec Delta

## MODIFIED Requirements

### Requirement: Search uses a search-first result layout
The search page SHALL place a prominent search field before the results, expose result types as tabs, show a sort selector in the toolbar beside the tabs, and keep scope, time range, community, creator, title-only, and URL-only controls in a filter popover. Results SHALL be grouped by type with counts, a resolved object SHALL appear above the groups, and the contextual rail SHALL explain full-text matching.

#### Scenario: Submit a search query
- **WHEN** a user submits a query
- **THEN** results appear in grouped sections with counts and the query remains in the URL

#### Scenario: Switch result type
- **WHEN** a user selects a result type tab
- **THEN** the URL records the type and the matching results are shown

#### Scenario: Change the search sort
- **WHEN** a user selects a sort in the toolbar beside the type tabs
- **THEN** the selected sort stays visible next to the tabs without opening the filter popover and the URL records it

#### Scenario: Open search filters
- **WHEN** a user opens the filter popover
- **THEN** scope, time range, community, creator, title-only, and URL-only controls remain reachable and retain their values

#### Scenario: Hide the time range for user results
- **WHEN** the selected result type is users
- **THEN** the filter popover omits the time range control

#### Scenario: Search tips in the rail
- **WHEN** the search page renders the contextual rail
- **THEN** the tips card describes the full-text matching rules

#### Scenario: Search on mobile
- **WHEN** a user opens search below 48rem
- **THEN** the search field uses the full column width and the type tabs scroll horizontally
