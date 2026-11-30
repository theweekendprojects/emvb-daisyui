import { describe, expect, test } from "bun:test";
import { daisyUIExtension } from "./index.ts";

// Official modifiers the editor can produce, checked against daisyUI's own class names. The output
// carries the extension's prefix, so `megamenu-vertical` is `daisy-megamenu-vertical`.
function classesFor(name: string, props: Record<string, unknown>): string[] {
  const el = daisyUIExtension.elements.find((e) => e.name === name);
  if (!el) throw new Error(`no element ${name}`);
  const out: string[] = [];
  const walk = (nodes: readonly { extClasses?: string[]; children?: unknown[] }[]) => {
    for (const node of nodes) {
      out.push(...(node.extClasses ?? []));
      walk((node.children ?? []) as never);
    }
  };
  walk(el.render(props) as never);
  return out;
}
describe("daisyUI variants the editor can select", () => {
  test("megamenu vertical adds the official megamenu-vertical class", () => {
    expect(classesFor("daisy-megamenu", { orientation: "vertical" })).toContain("daisy-megamenu-vertical");
  });

  test("megamenu default orientation adds no vertical class", () => {
    expect(classesFor("daisy-megamenu", {})).not.toContain("daisy-megamenu-vertical");
  });
});
