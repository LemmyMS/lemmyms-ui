import { describe, expect, it } from "vitest";

import {
  normalizeSearchType,
  resolveSearchSort,
  searchSortsForType,
} from "./search";

describe("search sort options", () => {
  it("exposes the backend sort mapping for each result type", () => {
    expect(searchSortsForType("all")).toEqual([
      "relevance",
      "new",
      "old",
      "top",
      "hot",
      "active",
    ]);
    expect(searchSortsForType("posts")).toEqual([
      "relevance",
      "new",
      "old",
      "top",
      "hot",
      "active",
    ]);
    expect(searchSortsForType("comments")).toEqual([
      "relevance",
      "new",
      "old",
      "top",
      "hot",
    ]);
    expect(searchSortsForType("communities")).toEqual([
      "relevance",
      "new",
      "old",
      "hot",
      "active",
    ]);
    expect(searchSortsForType("users")).toEqual(["relevance", "new", "old"]);
    expect(searchSortsForType("multi_communities")).toEqual([
      "relevance",
      "new",
      "old",
    ]);
  });

  it("hides sort values that map to the same backend order", () => {
    expect(searchSortsForType("comments")).not.toContain("active");
    expect(searchSortsForType("communities")).not.toContain("top");
    expect(searchSortsForType("users")).not.toContain("top");
    expect(searchSortsForType("users")).not.toContain("hot");
    expect(searchSortsForType("users")).not.toContain("active");
    expect(searchSortsForType("multi_communities")).not.toContain("hot");
  });

  it("defaults missing and unknown types to all", () => {
    expect(normalizeSearchType(undefined)).toBe("all");
    expect(normalizeSearchType("unknown")).toBe("all");
    expect(normalizeSearchType("toString")).toBe("all");
    expect(normalizeSearchType("posts")).toBe("posts");
  });

  it("resolves missing, unsupported, and valid sorts per type", () => {
    expect(resolveSearchSort("posts", undefined)).toBe("relevance");
    expect(resolveSearchSort("users", "top")).toBe("relevance");
    expect(resolveSearchSort("users", "new")).toBe("new");
    expect(resolveSearchSort("communities", "top")).toBe("relevance");
    expect(resolveSearchSort("communities", "active")).toBe("active");
    expect(resolveSearchSort("comments", "active")).toBe("relevance");
    expect(resolveSearchSort("posts", "hot")).toBe("hot");
    expect(resolveSearchSort("posts", 123)).toBe("relevance");
  });
});
