/**
 * The daisyUI renderer's markup as EmVB 1.5 extension output.
 *
 * The renderer returns a VNode tree with plain daisyUI class names (`btn`, `[--value:70]`). EmVB 1.5
 * wants output nodes: `{ type: "markup", props: { tag, attrs, text }, extClasses, extVars, children }`
 * for markup, and `{ type: "ext-slot", name }` where the author's own content goes. This turns one
 * into the other:
 *
 * - Class names get the extension's prefix, so they match its allowlist exactly.
 * - A per-instance variable class (`[--value:70]`) is not a class any more: it is a CSS variable on
 *   the node (`extVars`), under the prefixed name daisyUI reads (`--daisy-value`).
 * - The three arbitrary-value utilities the catalog uses are named classes in the kit's CSS, because
 *   EmVB refuses `[` and `]` in a class name.
 * - A node with text and element children becomes a node with element children, the text in
 *   `span`s: the markup node takes `text` or `children`, not both.
 * - The `emvb-slot` marker becomes an `ext-slot`.
 */
import { prefixClassToken } from "./class-token.ts";

export const CLASS_PREFIX = "daisy-";
/** The marker the renderer puts where the author's content goes. */
export const SLOT_TAG = "emvb-slot";
export const SLOT_NAME = "body";

export type VNode = { tag: string; attrs: Record<string, string>; children: (VNode | string)[] };

/** An output node as 1.5 reads it. Loose on purpose: the core checks it. */
export type OutputNode =
  | { type: "ext-slot"; name: string }
  | {
      type: "markup";
      props: { tag: string; attrs: Record<string, string>; text?: string };
      extClasses?: string[];
      extVars?: Record<string, string>;
      children?: OutputNode[];
    };

/**
 * Arbitrary-value utilities have no valid class name. Each becomes a named class that the kit's CSS
 * (`styles/kit-extras.css`) defines, with the same rule Tailwind would have written.
 */
export const NAMED_FOR_ARBITRARY: Readonly<Record<string, string>> = {
  "min-h-[32rem]": "min-h-128",
  "md:grid-cols-[16rem_1fr]": "sidebar-columns",
  "[&>*]:my-0!": "children-flush",
};

/** A per-instance variable class: `[--value:70]`, `[--digits:2]`. */
const VARIABLE_CLASS = /^\[--([a-z][a-z0-9-]*):(-?\d+(?:\.\d+)?)\]$/;

/** The class tokens of a `class` attribute, split into classes and variables. */
export function splitClasses(value: string | undefined): {
  classes: string[];
  vars: Record<string, string>;
} {
  const classes: string[] = [];
  const vars: Record<string, string> = {};
  for (const raw of (value ?? "").split(/\s+/).filter(Boolean)) {
    const variable = VARIABLE_CLASS.exec(raw);
    if (variable) {
      vars[`--${CLASS_PREFIX}${variable[1]}`] = variable[2] as string;
      continue;
    }
    const token = NAMED_FOR_ARBITRARY[raw] ?? raw;
    const prefixed = prefixClassToken(token);
    if (/[[\]]/.test(prefixed)) {
      throw new Error(`daisyUI class "${raw}" has brackets and no named replacement`);
    }
    classes.push(prefixed);
  }
  return { classes, vars };
}

/** Everything but `class`, dropping attributes with no value. */
function plainAttrs(attrs: Record<string, string | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name !== "class" && value !== undefined) out[name] = value;
  }
  return out;
}

/** A text child as a node of its own, for a parent that also has element children. */
const spanOf = (text: string): OutputNode => ({
  type: "markup",
  props: { tag: "span", attrs: {}, text },
});

/** One renderer node as an output node. */
export function toOutput(node: VNode | string): OutputNode {
  if (typeof node === "string") return spanOf(node);
  if (node.tag === SLOT_TAG) return { type: "ext-slot", name: SLOT_NAME };
  const { classes, vars } = splitClasses(node.attrs.class);
  const texts = node.children.filter((child): child is string => typeof child === "string");
  const onlyText = texts.length > 0 && texts.length === node.children.length;
  const out: OutputNode = {
    type: "markup",
    props: {
      tag: node.tag,
      attrs: plainAttrs(node.attrs),
      ...(onlyText ? { text: texts.join("") } : {}),
    },
    ...(classes.length > 0 ? { extClasses: classes } : {}),
    ...(Object.keys(vars).length > 0 ? { extVars: vars } : {}),
  };
  if (!onlyText && node.children.length > 0) out.children = node.children.map(toOutput);
  return out;
}

/** Whether a rendered tree has a slot marker anywhere in it. */
export function hasSlot(node: VNode | string): boolean {
  return typeof node !== "string" && (node.tag === SLOT_TAG || node.children.some(hasSlot));
}
