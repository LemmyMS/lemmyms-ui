import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import type { Router } from "vue-router";

import Search from "./Search.vue";
import { createLocalization } from "../services/localization";

const mountedApps: Array<ReturnType<typeof createApp>> = [];
const mountedRouters: Router[] = [];

afterEach(() => {
  mountedApps.splice(0).forEach(app => app.unmount());
  mountedRouters.splice(0).forEach(router => router.options.history.destroy());
  document.body.innerHTML = "";
});

async function mountSearch(query: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/search",
        component: Search,
        meta: { routeData: { data: { searchTerm: "hello" } } },
      },
    ],
  });
  await router.push("/search" + query);
  await router.isReady();
  const app = createApp(Search);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  mountedApps.push(app);
  mountedRouters.push(router);
  return { router, host };
}

function findButton(scope: ParentNode, text: string) {
  return Array.from(scope.querySelectorAll<HTMLButtonElement>("button")).find(
    button => button.textContent?.trim() === text,
  );
}

function openSelectOptions(scope: ParentNode, selector: string) {
  const select = scope.querySelector<HTMLElement>(selector);
  expect(select).not.toBeNull();
  select?.click();
  return vi.waitFor(() => {
    const options = document.body.querySelectorAll<HTMLElement>(".var-option");
    expect(options.length).toBeGreaterThan(0);
    return options;
  });
}

function optionLabels(options: Iterable<HTMLElement>) {
  return Array.from(options).map(
    option => option.textContent?.trim().toLowerCase() ?? "",
  );
}

describe("search toolbar", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("restores the query and updates the URL on submit", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/search",
          component: Search,
          meta: { routeData: { data: { searchTerm: "hello" } } },
        },
      ],
    });
    await router.push("/search?q=hello&type=posts");
    await router.isReady();

    const app = createApp(Search);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector(".search-toolbar")).not.toBeNull();
    const input = host.querySelector<HTMLInputElement>("input");
    expect(input?.value).toBe("hello");

    if (input) {
      input.value = "world";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.q).toBe("world"),
    );

    app.unmount();
    router.options.history.destroy();
  });
});

describe("search sort", () => {
  it("defaults to relevance and lists all six options for the all type", async () => {
    const { host } = await mountSearch("?q=hello");

    expect(
      host.querySelector(".search-toolbar__sort")?.textContent?.toLowerCase(),
    ).toContain("relevance");

    const options = await openSelectOptions(
      host,
      ".search-toolbar__sort .var-select",
    );
    expect(optionLabels(options)).toEqual([
      "relevance",
      "new",
      "old",
      "top",
      "hot",
      "active",
    ]);
  });

  it("writes an explicit sort to the URL and clears the cursor", async () => {
    const { router, host } = await mountSearch("?q=hello&type=all&cursor=abc");

    const options = await openSelectOptions(
      host,
      ".search-toolbar__sort .var-select",
    );
    const top = Array.from(options).find(
      option => option.textContent?.trim() === "Top",
    );
    top?.click();

    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.sort).toBe("top"),
    );
    expect(router.currentRoute.value.query.cursor).toBeUndefined();
    await vi.waitFor(() =>
      expect(
        host.querySelector(".search-toolbar__sort")?.textContent,
      ).toContain("Top"),
    );
  });

  it("offers only relevance, new, and old for users", async () => {
    const { host } = await mountSearch("?q=hello&type=users");

    const options = await openSelectOptions(
      host,
      ".search-toolbar__sort .var-select",
    );
    expect(optionLabels(options)).toEqual(["relevance", "new", "old"]);
  });

  it("drops the active option for comments", async () => {
    const { host } = await mountSearch("?q=hello&type=comments");

    const options = await openSelectOptions(
      host,
      ".search-toolbar__sort .var-select",
    );
    expect(optionLabels(options)).toEqual([
      "relevance",
      "new",
      "old",
      "top",
      "hot",
    ]);
  });

  it("clears an unsupported sort in one navigation when switching type", async () => {
    const { router, host } = await mountSearch(
      "?q=hello&type=all&sort=top&cursor=xyz",
    );
    const pushSpy = vi.spyOn(router, "push");

    findButton(host, "Users")?.click();

    await vi.waitFor(() => {
      expect(router.currentRoute.value.query.type).toBe("users");
      expect(router.currentRoute.value.query.sort).toBeUndefined();
    });
    expect(router.currentRoute.value.query.cursor).toBeUndefined();
    expect(pushSpy).toHaveBeenCalledTimes(1);

    const options = await openSelectOptions(
      host,
      ".search-toolbar__sort .var-select",
    );
    expect(optionLabels(options)).toEqual(["relevance", "new", "old"]);
    await vi.waitFor(() =>
      expect(
        host.querySelector(".search-toolbar__sort")?.textContent?.toLowerCase(),
      ).toContain("relevance"),
    );
  });

  it("keeps a supported sort when switching type", async () => {
    const { router, host } = await mountSearch(
      "?q=hello&type=all&sort=top&cursor=xyz",
    );
    const pushSpy = vi.spyOn(router, "push");

    findButton(host, "Posts")?.click();

    await vi.waitFor(() => {
      expect(router.currentRoute.value.query.type).toBe("posts");
      expect(router.currentRoute.value.query.sort).toBe("top");
    });
    expect(router.currentRoute.value.query.cursor).toBeUndefined();
    expect(pushSpy).toHaveBeenCalledTimes(1);
  });
});

describe("search filters", () => {
  it("shows the time range for all and writes a preset to the URL", async () => {
    const { router, host } = await mountSearch("?q=hello&type=all&cursor=abc");

    findButton(host, "Filters")?.click();
    await vi.waitFor(() =>
      expect(document.body.querySelector(".search-filters")).not.toBeNull(),
    );
    expect(document.body.querySelector(".time-range-filter")).not.toBeNull();

    const options = await openSelectOptions(
      document.body,
      ".time-range-filter .var-select",
    );
    const oneDay = Array.from(options).find(
      option => option.textContent?.trim() === "1 day",
    );
    oneDay?.click();

    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.time).toBe("1days"),
    );
    expect(router.currentRoute.value.query.cursor).toBeUndefined();
  });

  it("hides the time range for users", async () => {
    const { host } = await mountSearch("?q=hello&type=users");

    findButton(host, "Filters")?.click();
    await vi.waitFor(() =>
      expect(document.body.querySelector(".search-filters")).not.toBeNull(),
    );
    expect(document.body.querySelector(".time-range-filter")).toBeNull();
  });
});

describe("search tips", () => {
  it("renders the three full-text search tips in the rail", async () => {
    const { host } = await mountSearch("?q=hello");

    const lists = Array.from(host.querySelectorAll(".rail-link-list"));
    const tipsList = lists.find(list =>
      list.textContent?.includes("Search matches whole words"),
    );
    expect(tipsList?.querySelectorAll("li")).toHaveLength(3);

    const text = host.textContent ?? "";
    expect(text).toContain(
      "Search matches whole words. Every word must appear, in any order. Chinese, Japanese, and Korean text is split into words, and letter case and full-width characters are ignored.",
    );
    expect(text).toContain(
      "Results are ordered by relevance by default, with title matches above body matches. Choose another order from the sort menu.",
    );
    expect(text).toContain(
      "Paste a remote Lemmy link to open it directly. The URL-only filter matches the exact post URL.",
    );
    expect(text).not.toContain("Enter a term or a remote Lemmy URL to search.");
  });
});
