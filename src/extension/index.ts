/**
 * The daisyUI extension for EmVB 1.5 (extensionApi 1).
 *
 * Register it in the site config:
 *   import { daisyUIExtension } from "@theweekendprojects/emvb-daisyui/extension";
 *   emvb({ extensions: [daisyUIExtension] })
 *
 * Its stylesheet and script are files of this package, loaded only on pages that draw one of its
 * elements. EmVB scopes the stylesheet to the extension's own elements.
 */
import { DAISY_COMPONENT_CATALOG } from "../catalog/index.ts";
import { COLUMNS } from "../catalog/layout-marketing.ts";
import { CLASSES_FOR_EXTENSION } from "./classes.ts";
import { daisyElements, type ExtensionElement } from "./elements.ts";
import { CLASS_PREFIX, SLOT_NAME, toOutput } from "./to-output.ts";

/** The extension id is the package's name without its scope (EmVB checks this at build time). */
export const EXTENSION_ID = "emvb-daisyui";

/** One element as the extension manifest lists it: a render() that returns output nodes. */
function manifestElement(element: ExtensionElement) {
  const { container, render, ...rest } = element;
  return {
    ...rest,
    ...(container ? { slots: [{ name: SLOT_NAME, label: "Content" }] } : {}),
    render: (props: Record<string, unknown>) => [toOutput(render(props, { mode: "public" }).markup)],
  };
}

export const daisyUIExtension = {
  extensionApi: 1 as const,
  id: EXTENSION_ID,
  label: "daisyUI",
  module: import.meta.url,
  classes: { prefix: CLASS_PREFIX, allow: CLASSES_FOR_EXTENSION },
  css: "./daisy.css",
  runtime: "./daisy.js",
  elements: daisyElements([...DAISY_COMPONENT_CATALOG, COLUMNS]).map(manifestElement),
};
