# Proposal

## Why

The backend now runs multilingual full-text search and accepts a sort selection on `/search`, with relevance as the default. The Vue search page still sends no sort or time range, and its hint text describes the old substring behavior. Results arrive in relevance order, but users cannot switch to another order, narrow results by time, or see what the new matching rules are. The client type package pinned in the submodule also lacks the new request fields.

## What Changes

- Add a sort selector to the search page. Relevance is the default and stays out of the URL. Other values are written to the URL as `sort` and reset cursor pagination.
- Limit sort choices by result type so every visible option has a distinct effect. The `all` and `posts` types show all six values. `comments` hides `active` because it maps to `hot`. `communities` hides `top` because it falls back to the default community sort. `users` and `multi_communities` show only `relevance`, `new`, and `old`.
- Reset the sort to relevance when a type change leaves the current sort unavailable for the new type.
- Add a time range filter to the filter popover, reusing the existing `TimeRangeFilter` and `durationSeconds` helper. It is hidden for `users`, which has no time filter on the backend. All-time omits `time_range_seconds` from the request so the backend does not receive `0`.
- Send the chosen sort and time range from the search route loader to `lemmyApi.search`, and keep both in the URL so refresh, back/forward, and shared links restore them.
- Rewrite the rail search tips to explain the full-text rules: word-level matching, all query words required in any order, Chinese, Japanese, and Korean word segmentation, case and full-width/half-width normalization, title matches ranked above body matches, and exact URL matching for the URL-only checkbox.
- Update the `lemmy-js-client` submodule from the backend ts-rs export so the client includes `SearchSortType`, `Search.sort`, and the `relevance` sort members.
- Add local translations for `relevance` and the new tip strings for all 62 language entries in `local-translations.json`, then regenerate the shared translation files.

Existing query parameters keep their behavior. The change does not alter backend code, permissions, or pagination format.

## Capabilities

### New Capabilities

None. Search behavior and layout already belong to existing capabilities.

### Modified Capabilities

- `community-content-ui`: extend the search requirement to cover relevance ordering, type-aware sort selection, optional time range filtering, URL-backed search state, and updated search hints.
- `social-shell-ui`: update the search layout requirement so the sort selector sits in the search toolbar, the time range filter sits in the filter popover, and the rail tips card describes full-text matching.

## Impact

- `vue-app/src/views/Search.vue`, `vue-app/src/services/routeLoaders.ts`, and their tests. `TimeRangeFilter.vue` and `timeRange.ts` are reused without changes.
- `local-translations.json` and the generated files under `src/shared/translations/`.
- The `lemmy-js-client` submodule. Regenerating its types needs the backend checkout to run the ts-rs export, and the generated types must be committed in the client repository before the submodule pointer moves.
- The `listingType` scope control on `/search` is ignored by the backend today because the handler fixes the listing to `All`. That existing mismatch stays out of scope.
