import type { SearchSortType, SearchType } from "lemmy-js-client";

export type SearchResultType = SearchType;

/**
 * Sort options with a distinct effect per result type.
 * Mirrors the mapping in LemmyMultisite crates/api/api/src/federation/search.rs.
 */
export const SEARCH_SORTS_BY_TYPE: Record<
  SearchResultType,
  readonly SearchSortType[]
> = {
  all: ["relevance", "new", "old", "top", "hot", "active"],
  posts: ["relevance", "new", "old", "top", "hot", "active"],
  comments: ["relevance", "new", "old", "top", "hot"],
  communities: ["relevance", "new", "old", "hot", "active"],
  users: ["relevance", "new", "old"],
  multi_communities: ["relevance", "new", "old"],
};

export function normalizeSearchType(value: unknown): SearchResultType {
  return typeof value === "string" && Object.hasOwn(SEARCH_SORTS_BY_TYPE, value)
    ? (value as SearchResultType)
    : "all";
}

export function searchSortsForType(value: unknown): readonly SearchSortType[] {
  return SEARCH_SORTS_BY_TYPE[normalizeSearchType(value)];
}

export function resolveSearchSort(type: unknown, raw: unknown): SearchSortType {
  const sort = typeof raw === "string" ? (raw as SearchSortType) : undefined;
  return sort && searchSortsForType(type).includes(sort) ? sort : "relevance";
}
