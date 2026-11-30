import { describe, expect, test } from "bun:test";
import { DAISYUI_CONFORMANCE, isVerifiedDaisyComponent } from "../conformance/index.ts";
import { daisyRenderer } from "../renderer.ts";
import packageJson from "../../package.json";

describe("official daisyUI conformance boundary", () => {
  test("pins the exact build packages used by the manifest (the built CSS ships, so no peers)", () => {
    expect(packageJson.devDependencies.daisyui).toBe(DAISYUI_CONFORMANCE.daisyuiVersion);
    expect(packageJson.devDependencies.tailwindcss).toBe(DAISYUI_CONFORMANCE.tailwindcssVersion);
  });

  test("every verified component exists and has the expected official root selector", () => {
    for (const [index, id] of DAISYUI_CONFORMANCE.verifiedComponents.entries()) {
      const generated = daisyRenderer.components.get(id);
      expect(generated, `${id} is registered`).toBeDefined();
      expect(generated?.definition.rootClass.split(/\s+/) ?? []).toContain(
        (DAISYUI_CONFORMANCE.requiredSelectors[index] ?? "").slice(1),
      );
      expect(isVerifiedDaisyComponent(id)).toBe(true);
    }
  });

  test("does not silently call the rest of the catalog verified", () => {
    expect([...daisyRenderer.components.keys()].filter(isVerifiedDaisyComponent)).toHaveLength(
      10,
    );
    expect(daisyRenderer.components.size).toBeGreaterThan(10);
  });
});
