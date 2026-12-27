# Tasks

## 1. Client types

- [x] 1.1 Export the ts-rs bindings from the backend checkout (`cargo test --workspace export_bindings --features ts-rs`), copy the generated `.ts` files into `lemmy-js-client/src/types`, run `node putTypesInIndex.js`, and format with `pnpm prettier -w src`. Verify `SearchSortType.ts` exists, `Search.ts` has `sort?: SearchSortType`, the five sort unions include `"relevance"`, and `src/index.ts` exports `SearchSortType`.
- [x] 1.2 Build the client package with `pnpm build` in `lemmy-js-client`, commit the regenerated types on the `lemmyms` branch, and bump the submodule pointer in this repo. Verify `pnpm typecheck:vue` passes and `git submodule status` reports the new client commit. Leave pushing to the user.

## 2. Search option helpers and route loader

- [x] 2.1 Add `vue-app/src/services/search.ts` with the result type union, the per-type sort table, and `resolveSearchSort(type, raw)`. Add `vue-app/src/services/search.test.ts` covering all six types, the hidden sort values, the relevance default, and unknown or stale values. Verify with `pnpm test:vue src/services/search.test.ts`.
- [x] 2.2 Update `loadSearch` in `vue-app/src/services/routeLoaders.ts` to resolve `sort` from the URL, omit it for relevance, convert `time` with `durationSeconds()`, and omit `time_range_seconds` when the result is zero. Extend `vue-app/src/services/routeLoaders.test.ts` for an explicit sort, an omitted default sort, a time range, `time=0days`, and an invalid sort for the selected type. Verify with `pnpm test:vue src/services/routeLoaders.test.ts`.

## 3. Translation strings

- [x] 3.1 Add `relevance`, `search_tip_matching`, `search_tip_ranking`, and `search_tip_url` to all 62 language entries in `local-translations.json`, then run `pnpm translations:generate`. Verify with a Node check that every language object in `local-translations.json` has all four keys and that the generated files under `src/shared/translations/`, including `i18next.d.ts`, contain them.

## 4. Search page controls and tips

- [x] 4.1 Add the type-aware sort selector to `.search-toolbar` beside the type tabs, bind it to `value("sort", "relevance")`, and clear an unsupported sort in the same `updateQuery` call as the type change. Add wrapping styles for narrow screens. Extend `vue-app/src/views/Search.test.ts` for the relevance default, an explicit sort writing to the URL and clearing `cursor`, the option list changing with the type, and a type switch clearing an unsupported sort. Verify with `pnpm test:vue src/views/Search.test.ts`.
- [x] 4.2 Add `TimeRangeFilter` to the filter popover, bound to `value("time", "0days")` and hidden when the type is `users`. Extend `Search.test.ts` to cover the popover control appearing for `all` and hiding for `users`, a selected range writing `time` to the URL, and `cursor` being cleared. Verify with `pnpm test:vue src/views/Search.test.ts`.
- [x] 4.3 Replace the duplicated prompt paragraph in the rail tips card with a bullet list using the three new tip keys. Extend `Search.test.ts` to assert all three tips render. Verify with `pnpm test:vue src/views/Search.test.ts`.
- [x] 4.4 Update the search layout paragraph in `docs/vue3-application.md` to mention the sort selector beside the type tabs and the time range control in the filter popover. Verify the paragraph matches the built page.

## 5. Integration

- [x] 5.1 Run `pnpm typecheck:vue`, `pnpm test:vue`, and `pnpm build:vue`, then open the built search page and check the sort selector, the time range filter, and the tips copy. Verify all three commands pass and the page shows the expected controls.

## 6. Client rebuild compatibility

- [x] 6.1 Send the current password from the TOTP form to `editTotp` and verify with `AccountSecurity.test.ts`.
- [x] 6.2 Move email changes out of `saveUserSettings` into the dedicated `changeEmail` flow with password and optional 2FA code, and verify with `AccountSettings.test.ts`.
