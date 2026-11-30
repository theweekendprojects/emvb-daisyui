/**
 * Writes the two files the extension names: src/extension/daisy.css and src/extension/daisy.js.
 * EmVB reads them at its build time, relative to the extension module, and loads them only on pages
 * that draw one of the kit's elements.
 *
 * Run: bun run build:extension   (needs `bun install` in packages/emvb-ext-css for Tailwind)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDaisyCss } from "../packages/emvb-ext-css/build.ts";
import { CLASSES_FOR_EXTENSION } from "../src/extension/classes.ts";
import { DAISY_INTERACTIVE_RUNTIME } from "../src/runtime/browser.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "src/extension");

const extras = readFileSync(join(root, "styles/kit-extras.css"), "utf8");
const built = buildDaisyCss({ name: "daisyui", classes: [...CLASSES_FOR_EXTENSION], extras });
// `.daisy-radial-progress` declares `--daisy-value: 0`, and so does the rule EmVB writes for the
// node's own value, at the same specificity: whichever comes later wins, and the kit's CSS comes
// later, so every ring stayed empty. A `:where()` default has no specificity and loses to the node.
const DEFAULT_VALUE = "--daisy-value: 0;";
if (built.split(DEFAULT_VALUE).length !== 2) {
  throw new Error("the stylesheet no longer declares --daisy-value: 0 in exactly one place; update this build");
}
const css = `${built.replace(DEFAULT_VALUE, "")}\n:where(.daisy-radial-progress) { --daisy-value: 0; }\n`;
writeFileSync(join(out, "daisy.css"), css);

// The runtime is already one self-contained script: no import, no export, no top-level await. The
// kit's CSS is prefixed, so its countdown rules read `--daisy-value`, not `--value`: the script sets
// the prefixed variable, or a countdown would stay at 0.
const VALUE_VARIABLE = "setProperty('--value',";
if (DAISY_INTERACTIVE_RUNTIME.split(VALUE_VARIABLE).length !== 2) {
  throw new Error("the runtime no longer sets --value in exactly one place; update this build");
}
const runtime = DAISY_INTERACTIVE_RUNTIME.replace(VALUE_VARIABLE, "setProperty('--daisy-value',");
writeFileSync(join(out, "daisy.js"), `${runtime}\n`);

console.log(`daisy.css ${(css.length / 1024).toFixed(1)} KB, daisy.js ${(runtime.length / 1024).toFixed(1)} KB`);
