import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { DAISY_INTERACTIVE_RUNTIME } from "./browser.ts";

// The keyboard handler for daisyUI tabs. It listens on the whole page, so it must only move the
// tabs the kit drew: a page's own tabs (EmVB's built-in Tabs, another kit) handle their own keys.

const page = (body: string, dir = "") => {
  const window = new Window({ url: "https://example.test/" });
  window.document.documentElement.setAttribute("dir", dir || "ltr");
  if (!dir) window.document.documentElement.removeAttribute("dir");
  window.document.body.innerHTML = body;
  window.eval(DAISY_INTERACTIVE_RUNTIME);
  return window;
};

/** A daisyUI tab set: the classes the kit's output carries (`daisy-tabs`, `daisy-tab`). */
const daisyTabs = (id: string, dir?: string) => `
  <div class="daisy-tabs" role="tablist" aria-label="${id}"${dir ? ` dir="${dir}"` : ""}>
    <button class="daisy-tab" role="tab" id="${id}-a" aria-controls="${id}-pa" aria-selected="true" tabindex="0">A</button>
    <button class="daisy-tab" role="tab" id="${id}-b" aria-controls="${id}-pb" aria-selected="false" tabindex="-1">B</button>
    <button class="daisy-tab" role="tab" id="${id}-c" aria-controls="${id}-pc" aria-selected="false" tabindex="-1">C</button>
  </div>
  <div id="${id}-pa">one</div><div id="${id}-pb" hidden>two</div><div id="${id}-pc" hidden>three</div>`;

/** A page's own tab set: the same ARIA, none of the kit's classes. */
const pageTabs = () => `
  <div class="emvb-tabs" role="tablist" aria-label="page">
    <button class="emvb-tab" role="tab" id="pg-a" aria-controls="pg-pa" aria-selected="true" tabindex="0">A</button>
    <button class="emvb-tab" role="tab" id="pg-b" aria-controls="pg-pb" aria-selected="false" tabindex="-1">B</button>
  </div>
  <div id="pg-pa">one</div><div id="pg-pb" hidden>two</div>`;

const press = (window: Window, el: Element, key: string) => {
  const event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};

const el = (window: Window, id: string) => window.document.getElementById(id) as HTMLElement;

describe("daisyUI tabs keyboard (0.2.2)", () => {
  test("arrow keys move the kit's own tabs and their panels", () => {
    const window = page(daisyTabs("t"));
    press(window, el(window, "t-a"), "ArrowRight");
    expect(el(window, "t-b").getAttribute("aria-selected")).toBe("true");
    expect(el(window, "t-a").getAttribute("aria-selected")).toBe("false");
    expect(el(window, "t-pb").hidden).toBe(false);
    expect(el(window, "t-pa").hidden).toBe(true);
    expect(window.document.activeElement?.id).toBe("t-b");
  });

  test("it does not touch a page's own tabs, even on the same page", () => {
    const window = page(daisyTabs("t") + pageTabs());
    press(window, el(window, "pg-a"), "ArrowRight");
    expect(el(window, "pg-a").getAttribute("aria-selected")).toBe("true");
    expect(el(window, "pg-b").getAttribute("aria-selected")).toBe("false");
    expect(el(window, "pg-pb").hidden).toBe(true);
  });

  test("a key another handler already used is left alone", () => {
    const window = page(daisyTabs("t"));
    el(window, "t-a").addEventListener("keydown", (e) => e.preventDefault());
    press(window, el(window, "t-a"), "ArrowRight");
    expect(el(window, "t-a").getAttribute("aria-selected")).toBe("true");
  });

  test("Home and End go to the first and last tab, and other keys do nothing", () => {
    const window = page(daisyTabs("t"));
    press(window, el(window, "t-a"), "End");
    expect(el(window, "t-c").getAttribute("aria-selected")).toBe("true");
    press(window, el(window, "t-c"), "Home");
    expect(el(window, "t-a").getAttribute("aria-selected")).toBe("true");
    const other = press(window, el(window, "t-a"), "x");
    expect(other.defaultPrevented).toBe(false);
  });

  test("in right-to-left text, ArrowRight goes back and ArrowLeft goes forward", () => {
    const window = page(daisyTabs("t", "rtl"));
    press(window, el(window, "t-a"), "ArrowLeft");
    expect(el(window, "t-b").getAttribute("aria-selected")).toBe("true");
    press(window, el(window, "t-b"), "ArrowRight");
    expect(el(window, "t-a").getAttribute("aria-selected")).toBe("true");
  });

  test("two daisy tab sets on one page each keep their own selection", () => {
    const window = page(daisyTabs("x") + daisyTabs("y"));
    press(window, el(window, "x-a"), "ArrowRight");
    expect(el(window, "x-b").getAttribute("aria-selected")).toBe("true");
    expect(el(window, "y-a").getAttribute("aria-selected")).toBe("true");
    expect(el(window, "y-pa").hidden).toBe(false);
  });
});
