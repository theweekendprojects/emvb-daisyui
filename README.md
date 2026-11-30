# @theweekendprojects/emvb-daisyui

[daisyUI](https://daisyui.com) for [EmVB](https://github.com/PerkyZZ999/EmVB): 70 components as one
EmVB extension, built on the Extensions API that shipped in EmVB 1.5.

- Requires `@perkyzz/emvb` 1.5.1 or newer.
- Each component is an element named `daisy-<component>`, stored as `ext:emvb-daisyui/daisy-<component>`.
- The package ships its own compiled stylesheet and script. EmVB loads them only on pages that use
  one of its elements, in the editor canvas and on the public page. You do not add Tailwind,
  daisyUI, a CSS route or an admin entry to your site.
- Class names carry the `daisy-` prefix and EmVB scopes the stylesheet to the extension's elements,
  so it does not leak into the rest of your site.

## Install

```sh
npm install @theweekendprojects/emvb-daisyui
```

```js
// astro.config.mjs
import { emvb } from "@perkyzz/emvb";
import { daisyUIExtension } from "@theweekendprojects/emvb-daisyui/extension";

emvb({ extensions: [daisyUIExtension] });
```

The package exports TypeScript source, so the config must be loaded by Astro or Vite, as
`astro.config.mjs` is. The elements appear in the editor's Add panel in the "Extensions" group.

## Using the elements

- Containers (card, hero, collapse and others) have a content slot for your own elements. They
  also take a `content` field, one block per line. A line `[label](https://...)` is a link.
- Menu, tabs, accordion, table and carousel take an `items` field, one `Label|text` per line.
  A table takes `cell|cell` per row.
- Every element has a Theme field. Empty means it follows the page theme (light or dark).
- Live values (countdown, radial progress) are set as CSS variables on the node, not as classes.

## Known limits

- The extension cannot tell the editor from the public page, so a modal or toast does not show
  open in the editor (EmVB issue 56).
- Menu, tabs, carousel and accordion items are a text field, not child elements.
- Layers shows the element type (`ext:emvb-daisyui/daisy-card`), not its label (EmVB issue 58).
- Content stored by the older provider-API build of this kit is not converted. Those nodes render
  as the missing-extension note.
- Section recipes (templates) are not part of the extension.

## Development

```sh
bun install
bun test ./src/ ./packages/
bun run gen:classes && bun run build:extension   # after changing a component
```

`src/extension/classes.ts`, `daisy.css` and `daisy.js` are generated. CI fails if they are stale.
Theming notes are in `docs/theming.md`. daisyUI is MIT licensed, see `licenses/`.

## License

MIT
