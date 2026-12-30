import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Window } from "happy-dom";

export const DIST = ".astro/e2e";

/** Builds the site with the public sample, so results are the same with or without the full registry. */
export function build() {
  execFileSync(
    process.execPath,
    ["node_modules/astro/bin/astro.mjs", "build", "--outDir", DIST],
    {
      env: { ...process.env, SAMPLE: "1" },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
}

/**
 * Opens a built page and runs its compiled scripts. They are modules and run only once,
 * so open a single page per test file: `node --test` gives each file its own process.
 */
export async function open(path: string) {
  // Only an address for the scripts to read: everything comes from the files in DIST, not from the network.
  const url = new URL(path, "http://localhost");
  const window = new Window({
    url: url.href,
    // Styles are not needed, and the scripts are imported below.
    settings: { handleDisabledFileLoadingAsSuccess: true },
  });
  // What the scripts of the site expect to find as globals.
  for (const name of [
    "window",
    "document",
    "location",
    "history",
    "CSS",
    "IntersectionObserver",
  ] as const)
    Object.defineProperty(globalThis, name, {
      value: window[name],
      configurable: true,
    });
  Object.assign(globalThis, {
    addEventListener: window.addEventListener.bind(window),
    matchMedia: window.matchMedia.bind(window),
  });

  // Missing in happy-dom. Opening popovers is not simulated.
  Object.defineProperty(
    window.HTMLButtonElement.prototype,
    "popoverTargetElement",
    {
      get(this: HTMLButtonElement) {
        return document.getElementById(
          this.getAttribute("popovertarget") ?? "",
        );
      },
    },
  );
  Object.defineProperty(window.HTMLTableSectionElement.prototype, "rows", {
    get(this: HTMLTableSectionElement) {
      return this.querySelectorAll("tr");
    },
  });

  for (const [property, attribute] of [
    ["ariaSort", "aria-sort"],
    ["ariaDisabled", "aria-disabled"],
  ])
    Object.defineProperty(window.Element.prototype, property, {
      get(this: Element) {
        return this.getAttribute(attribute);
      },
      set(this: Element, value: string | null) {
        if (value === null) this.removeAttribute(attribute);
        else this.setAttribute(attribute, value);
      },
    });

  window.document.write(
    readFileSync(`${DIST}${url.pathname}index.html`, "utf8"),
  );
  for (const script of document.querySelectorAll('script[type="module"][src]'))
    await import(
      pathToFileURL(resolve(DIST + script.getAttribute("src"))).href
    );
}

export const $ = <T extends HTMLElement = HTMLElement>(selector: string) => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Not on the page: ${selector}`);
  return element;
};

/** Writes in a field or chooses an option, like a visitor would. */
export function fill(selector: string, value: string) {
  const field = $<HTMLInputElement | HTMLSelectElement>(selector);
  field.value = value;
  const type = field.tagName === "SELECT" ? "change" : "input";
  field.dispatchEvent(new window.Event(type, { bubbles: true }));
}
