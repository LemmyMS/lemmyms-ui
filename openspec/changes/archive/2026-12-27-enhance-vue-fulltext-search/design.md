# Design

## Context

Backend commit `488a20aa5` in `LemmyMultisite` added multilingual full-text search. The `/search` request now takes `sort` (`relevance`, `new`, `old`, `top`, `hot`, `active`, default `relevance`), and post and comment list endpoints default to relevance when `search_term` is set and `sort` is omitted. The search response shape did not change.

The Vue search page lives in `vue-app/src/views/Search.vue` and loads through `loadSearch` in `vue-app/src/services/routeLoaders.ts`. Its toolbar holds the search form and result type tabs. Its filter popover holds listing scope, community and creator pickers, `titleOnly`, and `postUrlOnly`. `useRouteData.updateQuery` removes `cursor` whenever a query value changes.

The search endpoint passes `time_range_seconds` straight to the query builders. The feed endpoints normalize `0` to `None`, but `/search` does not, and each query builder filters `published_at > now() - interval` when the value is `Some`. A search request with `time_range_seconds: 0` therefore returns no posts, comments, communities, or multi-communities. The person query has no time filter.

`TimeRangeFilter.vue` and `services/timeRange.ts` already implement the preset string format (`0days`, `1days`, `6hours`) and `durationSeconds()`. HomeFeed uses the `time` query key with those values.

`lemmy-js-client` is a workspace package linked from the submodule and built from `src/` into `dist/` with `pnpm build`. The pinned commit `daf4ab0` has no `SearchSortType`, no `Search.sort`, and no `relevance` member on the sort enums. Its generated types come from the backend ts-rs export. `scripts/copy_generated_types_from_lemmy.sh` hardcodes the backend directory as `../lemmy`, which does not match this machine's backend checkout at `/zfs-single/data/xyh/code/rust/LemmyMultisite`.

## Goals / Non-Goals

**Goals:**

- Let users choose a search sort order, with relevance shown as the default.
- Let users limit search results by time range where the backend applies one.
- Keep sort and time in the URL so refresh, history, and shared links restore them.
- Offer only sort choices that have a distinct effect for the selected result type.
- Explain the full-text matching rules in the rail tips.
- Update the generated client types so the Vue client can send the new fields.

**Non-Goals:**

- Backend changes, including the `/search` handler ignoring `listingType`.
- Result snippets or match highlighting. The search response has no highlight fields.
- Changes to search calls outside `/search`, such as the community and creator pickers or Markdown editor search.
- Cursor encoding changes. The only pagination behavior touched is resetting the cursor when a filter changes.
- Backfilling local translation keys that were missing before this change. This change adds only its four new keys to every language entry.

## Decisions

### Sort options per result type

The option table follows the mapping in `crates/api/api/src/federation/search.rs`.

| Result type | Visible sort options | Hidden values and why |
| --- | --- | --- |
| `all` | relevance, new, old, top, hot, active | None. Each result section applies its own backend mapping. |
| `posts` | relevance, new, old, top, hot, active | None. The post query uses all six. |
| `comments` | relevance, new, old, top, hot | `active` maps to `hot`. |
| `communities` | relevance, new, old, hot, active | `top` maps to the default `active_monthly` sort, the same as `active`. |
| `users` | relevance, new, old | `top`, `hot`, and `active` map to the default `new`. |
| `multi_communities` | relevance, new, old | `top`, `hot`, and `active` map to the default `subscribers`. |

The type union, option table, and `resolveSearchSort(type, raw)` helper go in `vue-app/src/services/search.ts`. `Search.vue` and `loadSearch` both import from there so the selector and the request cannot disagree about valid values. The module has a comment pointing at the backend handler mapping.

Alternative considered: show all six values for every type. Rejected because several selections produce identical results or fall back to the default, which makes the control look broken.

### URL state and loader behavior

`sort` is written to the URL only when it differs from `relevance`. `time` is written only when it differs from `0days`. Both defaults stay out of the URL.

`resolveSearchSort(type, raw)` returns `"relevance"` when the raw value is absent or not in the type's option list. Stale or hand-edited links such as `?type=users&sort=top` fall back to relevance instead of sending an option the UI cannot show.

`loadSearch` passes `sort` only when the resolved value is not `relevance`. It converts `time` with `durationSeconds()` and passes `time_range_seconds` only when the result is greater than zero. All-time is omitted so the backend never receives `0`.

Switching result type uses a single `updateQuery` call that sets `type` and clears `sort` when the current value is not allowed for the new type. One navigation keeps the history clean and resets the cursor once. Changing sort or time reuses `updateValue`, which calls `updateQuery` and drops `cursor`.

Alternative considered: always send `sort: "relevance"` in the request. Rejected because the backend default is relevance, and omitting the field keeps URLs readable and lets a server with full-text search disabled use its fallback ordering.

### Search toolbar and time range control

The sort selector is a `LocalizedSelect` with `hide-label` and `:label="t('sort')"`, matching `FeedToolbar`. It sits in `.search-toolbar` beside the type segmented buttons. The row uses flex wrap, so below 48rem the sort select can wrap onto its own line while the type tabs keep horizontal scrolling and the search input keeps full width.

Sort options are labeled with `t(value, { defaultValue: value })`. Existing keys `new`, `old`, `top`, `hot`, and `active` cover five labels. `relevance` is added to every language entry in `local-translations.json`.

The time range control reuses `TimeRangeFilter` inside the filter popover, bound to `value("time", "0days")`. It uses the existing `time_range` label and preset labels. The control is hidden when the selected type is `users`. For `all` it stays visible and the loader still sends the time value because posts, comments, communities, and multi-communities apply it.

Alternative considered: put the sort selector in the filter popover. Rejected because sort is a primary control whose options change with the type tabs, and moving it into the popover adds a click to the most common change.

### Search tips copy

The `search_tips` card keeps its title. The paragraph that repeats `search_prompt` is replaced with three bullets backed by new keys in `local-translations.json`:

- `search_tip_matching`: "Search matches whole words. Every word must appear, in any order. Chinese, Japanese, and Korean text is split into words, and letter case and full-width characters are ignored."
- `search_tip_ranking`: "Results are ordered by relevance by default, with title matches above body matches. Choose another order from the sort menu."
- `search_tip_url`: "Paste a remote Lemmy link to open it directly. The URL-only filter matches the exact post URL."

The three keys are added to every language entry, as described under Translation coverage.

### Translation coverage

`local-translations.json` and `lemmy-translations/frontend` currently contain the same 62 language codes. Every key this change adds to `local-translations.json` gets an entry in all 62 language blocks, including languages beyond `en`, `zh`, and `zh_Hant`. `generate_translations.js` merges local keys over the frontend catalog for each language and has no check for missing local keys, so the task verifies the four keys across every language object directly before regenerating. English remains the runtime fallback for any key a locale still lacks.

Alternative considered: translate only `en`, `zh`, and `zh_Hant` and let other locales fall back to English. Rejected because the search tips and sort label are new user-facing text and should appear in the reader's interface language.

### Client types update

Run the backend ts-rs export (`cargo test --workspace export_bindings --features ts-rs`) in the backend checkout, copy the generated `.ts` files from `crates/**/bindings` into `lemmy-js-client/src/types`, run `node putTypesInIndex.js`, and format with `pnpm prettier -w src`. The client script hardcodes `../lemmy`, so the copy steps run with the backend path explicitly instead of editing the upstream script.

Expected client changes: a new `SearchSortType.ts`, `sort?: SearchSortType` on `Search`, `"relevance"` added to `PostSortType`, `CommentSortType`, `CommunitySortType`, `PersonSortType`, and `MultiCommunitySortType`, and `SearchSortType` exported from `src/index.ts`. Run `pnpm build` in the client package so `dist/` has the updated declarations for the workspace symlink, commit the client changes on the `lemmyms` branch, and bump the submodule pointer in this repository.

Alternative considered: add a local type augmentation in `vue-app`. Rejected because `lemmy-js-client` is generated from the backend, and the same sync will be needed for later API fields.

## Risks / Trade-offs

- Sending `time_range_seconds: 0` empties search results. The loader omits the field when the duration is zero, and a loader test covers `?time=0days`.
- With `fulltext_search_enabled: false` on the server, relevance order falls back to the user or site default sort while the selector still shows relevance. The API does not expose the server switch. Results still match the backend response, and the tips describe the default behavior.
- The client submodule update depends on the backend checkout and on committing to the client repository before the Vue typecheck can pass. Do the client update first and verify the generated files with `pnpm typecheck:vue`.
- The option table can drift if the backend mapping changes. Keeping it in one module with a comment pointing at `crates/api/api/src/federation/search.rs` makes the next update easy to find.
- A shared URL such as `?type=users&time=1days` can carry a hidden time value. The loader still sends it and the backend person query ignores it. This is harmless and avoids a second normalization path.
- For `all`, partial-effect sorts such as `top`, `hot`, and `active` apply to some sections and fall back to per-type defaults in others. Each section keeps the backend mapping, which matches how the backend composes `all` results.
- Adding four short strings to 62 languages can introduce translation errors. Keep the tip sentences short, reuse existing sort terms from `lemmy-translations/frontend` where available, and review the `en`, `zh`, and `zh_Hant` text carefully.

## Migration Plan

1. Regenerate and commit the client types, build the client package, and bump the submodule pointer.
2. Add the local translation keys to every language entry and run `pnpm translations:generate`.
3. Land the Vue changes. Existing search URLs without `sort` or `time` keep the relevance and all-time defaults.
4. To roll back, revert the UI and submodule changes. Both query parameters are optional in the API, so old and new clients can call the backend during rollout.
