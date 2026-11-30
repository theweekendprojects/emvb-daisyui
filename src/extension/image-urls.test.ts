import { expect, test } from "bun:test";
import { daisyRenderer } from "../renderer.ts";
import { nodeFor } from "./content.ts";
import {
  clearExtensions,
  defineExtension,
  emptyDesign,
  rememberExtensions,
  renderPage,
  type Layout,
} from "@perkyzz/emvb/core";
import { EXTENSION_ID, daisyUIExtension } from "./index.ts";

const HOSTILE = "javascript:alert(1)";
const GOOD = "https://example.com/photo.jpg";

test("a card photo keeps a safe URL and drops a javascript: one", () => {
  const render = (image: string) =>
    JSON.stringify(daisyRenderer.render(nodeFor("card", { image }), {}, [], { mode: "public" }));
  expect(render(GOOD)).toContain(`src":"${GOOD}"`);
  expect(render(HOSTILE)).not.toContain("javascript:");
});

test("EmVB's markup check drops a javascript: photo URL before it reaches the page", () => {
  clearExtensions();
  rememberExtensions([defineExtension(daisyUIExtension as never)]);
  const page = (image: string) =>
    renderPage(
      {
        schemaVersion: 18,
        root: {
          id: "root0001",
          type: "container",
          props: {},
          children: [
            { id: "ext00001", type: `ext:${EXTENSION_ID}/daisy-card`, props: { image } },
          ],
        },
      } as Layout,
      emptyDesign(),
      { mode: "public" },
    ).html;
  expect(page(GOOD)).toContain(`src="${GOOD}"`);
  expect(page(HOSTILE)).not.toContain("javascript:");
  clearExtensions();
});
