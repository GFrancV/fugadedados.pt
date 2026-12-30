import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { before, beforeEach, test } from "node:test";
import { $, build, DIST, fill, open } from "./browser.ts";

const leaks = readdirSync("src/content/sample/leaks")
  .map((f) => f.replace(/\.md$/, ""))
  .sort();

/** Leaks in the list right now, in order. */
const visible = () =>
  [...document.querySelectorAll<HTMLElement>("#table tbody tr")]
    .filter((row) => !row.hidden)
    .map(
      (row) =>
        row.querySelector('a[href^="/fuga/"]')!.getAttribute("href")!.split("/")[2],
    );
const selects = () => [
  ...document.querySelectorAll<HTMLSelectElement>("select[data-param]"),
];
const values = (s: HTMLSelectElement) =>
  [...s.options].map((o) => o.value).filter(Boolean);

let openedWithFilter: string[];
before(async () => {
  build();
  await open("/?setor=Saúde");
  openedWithFilter = visible();
});
beforeEach(() => $("[data-clear]").click());

test("an address with a filter opens the list already filtered", () => {
  assert.deepEqual(openedWithFilter, ["acesaveironorte-2026-12-17"]);
});

test("lists every leak once, newest first, with a link to its page", () => {
  const listed = visible();
  assert.deepEqual(listed.toSorted(), leaks);
  const dates = listed.map((id) => id.slice(-10));
  assert.deepEqual(dates, dates.toSorted().reverse());
  for (const id of listed)
    assert.ok(existsSync(`${DIST}/fuga/${id}/index.html`), `no page for ${id}`);
});

test("choosing a filter narrows the list and updates the address", () => {
  fill('select[data-param="setor"]', "Comércio");
  const shops = visible();
  assert.ok(shops.length > 0 && shops.length < leaks.length);
  assert.ok(shops.includes("ikea-2026-12-21"));
  assert.ok(!shops.includes("olaias-2026-12-16"));
  assert.equal(new URLSearchParams(location.search).get("setor"), "Comércio");

  $("[data-clear]").click();
  assert.equal(visible().length, leaks.length);
  assert.equal(location.search, "");
});

test("every filter option finds at least one leak", () => {
  assert.ok(selects().length > 0);
  for (const select of selects()) {
    const { param } = select.dataset;
    assert.ok(values(select).length > 0, `${param} has no options`);
    for (const value of values(select)) {
      fill(`select[data-param="${param}"]`, value);
      assert.ok(visible().length > 0, `no leak for ${param}=${value}`);
    }
    fill(`select[data-param="${param}"]`, "");
  }
});

test("the search ignores case and accents, and says when nothing is found", () => {
  fill("#q", "EDUCACAO");
  assert.deepEqual(visible(), ["olaias-2026-12-16"]);
  assert.ok($("#no-results").hidden);

  fill("#q", "xyzxyz");
  assert.ok(!$("#no-results").hidden);
  assert.ok($("#table").hidden);
});

test("the links of the charts lead to a filter that exists", () => {
  const links = document.querySelectorAll('#numeros a[href^="/?"]');
  assert.ok(links.length > 0);
  for (const link of links) {
    const { searchParams } = new URL(link.getAttribute("href")!, location.href);
    for (const [param, value] of searchParams) {
      const select = selects().find((s) => s.dataset.param === param);
      assert.ok(
        select && values(select).includes(value),
        `no filter for ${param}=${value}`,
      );
    }
  }
});
