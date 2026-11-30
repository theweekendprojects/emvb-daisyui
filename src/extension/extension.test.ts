import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  clearExtensions,
  defineExtension,
  emptyDesign,
  extensionOutputKey,
  listedExtensionManifests,
  liveElement,
  rememberExtensions,
  renderPage,
  safeExtensionOutput,
  type Layout,
} from "@perkyzz/emvb/core";
import { DAISY_COMPONENT_CATALOG } from "../catalog/index.ts";
import { COLUMNS } from "../catalog/layout-marketing.ts";
import { CLASSES_FOR_EXTENSION } from "./classes.ts";
import { collectClasses } from "./collect-classes.ts";
import { EXTENSION_ID, daisyUIExtension } from "./index.ts";

const here = dirname(fileURLToPath(import.meta.url));
const DEFINITIONS = [...DAISY_COMPONENT_CATALOG, COLUMNS];
const allow = new Set(CLASSES_FOR_EXTENSION);
const varRule = { prefix: "daisy-", vars: new Set<string>() };

/** Stored layout with one extension element, and the given children inside it. */
function pageWith(type: string, props: Record<string, unknown>, children: unknown[] = []): Layout {
  return {
    schemaVersion: 18,
    root: {
      id: "root0001",
      type: "container",
      props: {},
      children: [{ id: "ext00001", type, props, ...(children.length ? { children } : {}) }],
    },
  } as Layout;
}

/** Defaults of an element, read from its schema as the core fills them in. */
function defaultsOf(element: (typeof daisyUIExtension.elements)[number]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, prop] of Object.entries(element.schema.properties)) {
    if ((prop as { default?: unknown }).default !== undefined) {
      out[key] = (prop as { default?: unknown }).default;
    }
  }
  return out;
}

/** How many nodes a tree holds, counting every level. */
function countNodes(nodes: readonly unknown[]): number {
  let count = 0;
  const walk = (list: readonly unknown[]) => {
    for (const node of list) {
      count += 1;
      const children = (node as { children?: unknown[] }).children;
      if (Array.isArray(children)) walk(children);
    }
  };
  walk(nodes);
  return count;
}

/** The class names a raw output tree asks for, before EmVB checks it. */
function askedClasses(nodes: readonly unknown[]): Set<string> {
  const names = new Set<string>();
  const walk = (list: readonly unknown[]) => {
    for (const node of list) {
      const n = node as { extClasses?: string[]; children?: unknown[] };
      for (const name of n.extClasses ?? []) names.add(name);
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  return names;
}

describe("manifest", () => {
  test("the id is the package's unscoped name, as EmVB checks at build time", () => {
    const pkg = JSON.parse(readFileSync(join(here, "../../package.json"), "utf8")) as {
      name: string;
    };
    expect(pkg.name.replace(/^@[^/]+\//, "")).toBe(EXTENSION_ID);
  });

  test("it fits the 1.5 limits: 128 elements, 1,024 classes, 512 KB of CSS, 256 KB of script", () => {
    expect(daisyUIExtension.elements.length).toBeLessThanOrEqual(128);
    expect(daisyUIExtension.elements.length).toBe(DEFINITIONS.length);
    expect(CLASSES_FOR_EXTENSION.length).toBeLessThanOrEqual(1024);
    expect(statSize("daisy.css")).toBeLessThanOrEqual(512 * 1024);
    expect(statSize("daisy.js")).toBeLessThanOrEqual(256 * 1024);
  });

  test("the stylesheet and script it names exist inside the package", () => {
    expect(existsSync(join(here, daisyUIExtension.css))).toBe(true);
    expect(existsSync(join(here, daisyUIExtension.runtime))).toBe(true);
  });

  test("the generated class list is current", () => {
    expect([...CLASSES_FOR_EXTENSION]).toEqual(collectClasses());
  });

  test("EmVB accepts the extension and lists every element, each with the slot only a container has", () => {
    clearExtensions();
    const manifests = rememberExtensions([defineExtension(daisyUIExtension as never)]);
    expect(manifests).toHaveLength(1);
    const elements = manifests[0]?.elements ?? [];
    expect(elements).toHaveLength(DEFINITIONS.length);
    const holders = elements.filter((e) => (e.slots?.length ?? 0) > 0);
    expect(holders.length).toBeGreaterThan(0);
    for (const holder of holders) expect(holder.slots?.[0]?.name).toBe("body");
    clearExtensions();
  });
});

function statSize(file: string): number {
  return readFileSync(join(here, file)).length;
}

describe("every element's output survives EmVB's own checks", () => {
  // The output goes through safeExtensionOutput with the class allowlist and the variable rule the
  // extension declares. A class missing from the allowlist, a refused tag, a bad variable value or an
  // oversize tree drops something, and the counts below would differ.
  const elements = daisyUIExtension.elements;

  test.each(elements.map((e) => [e.name, e] as const))("%s", (_name, element) => {
    const raw = element.render(defaultsOf(element));
    const checked = safeExtensionOutput(raw, Math.random, allow, varRule);
    expect(checked.length).toBe(raw.length);
    expect(countNodes(checked)).toBe(countNodes(raw));
  });
});

describe("rendering through EmVB", () => {
  beforeEach(() => {
    clearExtensions();
    rememberExtensions([defineExtension(daisyUIExtension as never)]);
  });
  afterEach(() => clearExtensions());

  const render = (layout: Layout) => renderPage(layout, emptyDesign(), { mode: "public" });

  test("every element renders its own markup, not the missing-extension note", () => {
    for (const element of daisyUIExtension.elements) {
      const type = `ext:${EXTENSION_ID}/${element.name}`;
      expect(liveElement(type)).toBeDefined();
      const page = render(pageWith(type, defaultsOf(element)));
      expect(page.html, element.name).toContain("emvb-ext");
      expect(page.html, element.name).not.toContain("emvb-ext-missing");
    }
  });

  test("every class an element asks for reaches the page, so none is missing from the allowlist", () => {
    for (const element of daisyUIExtension.elements) {
      const type = `ext:${EXTENSION_ID}/${element.name}`;
      const asked = askedClasses(element.render(defaultsOf(element)));
      const html = render(pageWith(type, defaultsOf(element))).html;
      for (const name of asked) expect(html, `${element.name}: ${name}`).toContain(name);
    }
  });

  test("a button keeps its prefixed classes", () => {
    const page = render(pageWith(`ext:${EXTENSION_ID}/daisy-button`, { label: "Go" }));
    expect(page.html).toContain("daisy-btn");
    expect(page.html).toContain("Go");
  });

  test("a value lands as a CSS variable in the node's own rule, never as a class or style attribute", () => {
    const page = render(pageWith(`ext:${EXTENSION_ID}/daisy-radial-progress`, { value: 70 }));
    expect(page.css).toContain("--daisy-value:70");
    expect(page.html).not.toContain("[--");
    expect(page.html).not.toMatch(/style="[^"]*--daisy-value/);
  });

  test("the author's elements go in a container's slot, with their own ids", () => {
    const heading = {
      id: "head0001",
      type: "heading",
      htmlId: "pricing",
      props: { text: "Plan", level: 2 },
    };
    const page = render(pageWith(`ext:${EXTENSION_ID}/daisy-card`, {}, [heading]));
    expect(page.html).toContain("Plan");
    expect(page.html).toContain('id="pricing"');
  });

  test("a stored output key differs for different props, so two elements draw their own", () => {
    const a = extensionOutputKey({ type: "x", props: { value: 1 } });
    const b = extensionOutputKey({ type: "x", props: { value: 2 } });
    expect(a).not.toBe(b);
  });
});

describe("the extension's stylesheet", () => {
  test("the countdown script sets the prefixed variable the stylesheet reads", () => {
    const css = readFileSync(join(here, "daisy.css"), "utf8");
    const js = readFileSync(join(here, "daisy.js"), "utf8");
    expect(css).toContain("--daisy-value");
    expect(js).toContain("setProperty('--daisy-value'");
    expect(js).not.toContain("setProperty('--value'");
  });

  test("the radial progress default value has no specificity, so a node's own value wins", () => {
    const css = readFileSync(join(here, "daisy.css"), "utf8");
    expect(css.split("--daisy-value: 0;").length - 1).toBe(1);
    expect(css).toContain(":where(.daisy-radial-progress) { --daisy-value: 0; }");
  });

  test("a style modifier and btn-active come after the colour modifiers, as in daisyUI", () => {
    const css = readFileSync(join(here, "daisy.css"), "utf8");
    // The last rule of each, so the text colour of `alert-soft` beats `alert-info`'s `-content`.
    expect(css.lastIndexOf(".daisy-alert-soft {")).toBeGreaterThan(
      css.lastIndexOf(".daisy-alert-info {"),
    );
    expect(css.lastIndexOf(".daisy-alert-outline,")).toBeGreaterThan(
      css.lastIndexOf(".daisy-alert-error {"),
    );
    expect(css.lastIndexOf(".daisy-btn-active:not(.daisy-btn-link)")).toBeGreaterThan(
      css.lastIndexOf(".daisy-btn-outline"),
    );
  });

  test("no class selector without the prefix, and no layer left to lose to EmVB's base CSS", () => {
    const css = readFileSync(join(here, "daisy.css"), "utf8");
    expect(css).not.toContain("@layer");
    expect(css).not.toMatch(/\.emvb-ext\b/);
  });

  test("the named replacements for arbitrary-value classes are defined", () => {
    const css = readFileSync(join(here, "daisy.css"), "utf8");
    expect(css).toContain(".daisy-sidebar-columns");
    expect(css).toContain(".daisy-children-flush");
  });
});

describe("behaviour carried over from the earlier kit", () => {
  beforeEach(() => {
    clearExtensions();
    rememberExtensions([defineExtension(daisyUIExtension as never)]);
  });
  afterEach(() => clearExtensions());

  const html = (name: string, props: Record<string, unknown>) =>
    renderPage(pageWith(`ext:${EXTENSION_ID}/${name}`, props), emptyDesign(), { mode: "public" })
      .html;

  test("every element is named with the daisy prefix, clear of EmVB's built-in types", () => {
    for (const element of daisyUIExtension.elements) {
      expect(element.name.startsWith("daisy-")).toBe(true);
      expect(liveElement(`ext:${EXTENSION_ID}/${element.name}`)).toBeDefined();
    }
  });

  test("a container turns its content lines into paragraphs and links", () => {
    const out = html("daisy-card", {
      title: "Plan",
      content: "First line\n[Read more](https://example.com/more)",
    });
    expect(out).toContain("First line");
    expect(out).toContain('href="https://example.com/more"');
  });

  test("a container with its own content field draws that text once", () => {
    for (const [name, text] of [
      ["daisy-tooltip", "Hover me"],
      ["daisy-collapse", "Additional details appear here."],
      ["daisy-browser-mockup", "Your page preview"],
      ["daisy-phone-mockup", "Mobile preview"],
    ] as const) {
      const out = html(name, {});
      expect(out.split(text).length - 1).toBe(1);
    }
  });

  test("a compound root renders its items as tab labels and bodies", () => {
    const out = html("daisy-tabs", { items: "One|Body one\nTwo|Body two" });
    expect(out).toContain('role="tablist"');
    expect(out).toContain('aria-label="One"');
    expect(out).toContain("Body two");
  });

  test("two tab sets with different items get different radio group names", () => {
    const first = html("daisy-tabs", { items: "A|a" });
    const second = html("daisy-tabs", { items: "B|b" });
    const name = (page: string) => /name="([^"]+)"/.exec(page)?.[1];
    expect(name(first)).toBeDefined();
    expect(name(first)).not.toEqual(name(second));
  });

  test("a theme on a block sets data-theme on its root", () => {
    expect(html("daisy-button", { label: "Go", theme: "dark" })).toContain('data-theme="dark"');
  });

  test("a label and the control it names stay linked after EmVB scopes the ids", () => {
    // Two copies of the same element on one page must each keep a working id and reference.
    const layout = {
      schemaVersion: 18,
      root: {
        id: "root0001",
        type: "container",
        props: {},
        children: [
          { id: "ext00001", type: `ext:${EXTENSION_ID}/daisy-modal`, props: {} },
          { id: "ext00002", type: `ext:${EXTENSION_ID}/daisy-modal`, props: {} },
        ],
      },
    } as Layout;
    const out = renderPage(layout, emptyDesign(), { mode: "public" }).html;
    const ids = [...out.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const target of [...out.matchAll(/ aria-labelledby="([^"]+)"/g)].map((m) => m[1])) {
      expect(ids).toContain(target);
    }
  });
});
