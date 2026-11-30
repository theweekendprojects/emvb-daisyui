# @theweekendprojects/emvb-daisyui

[![npm](https://img.shields.io/npm/v/@theweekendprojects/emvb-daisyui)](https://www.npmjs.com/package/@theweekendprojects/emvb-daisyui)
[![CI](https://github.com/theweekendprojects/emvb-daisyui/actions/workflows/ci.yml/badge.svg)](https://github.com/theweekendprojects/emvb-daisyui/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@theweekendprojects/emvb-daisyui)](./LICENSE)

**70 [daisyUI](https://daisyui.com) components for the [EmVB](https://github.com/PerkyZZ999/EmVB) visual
page builder.** Drag a card, hero, navbar, countdown or pricing-ready table onto an EmDash page, tune
it in the settings panel, and publish. It is one EmVB extension, built on the Extensions API that
shipped in EmVB 1.5.

- **Nothing to wire up.** The package carries its own compiled stylesheet and script. EmVB loads them
  only on pages that use one of its elements, in the editor canvas and on the public page. No
  Tailwind, no daisyUI install, no CSS route, no admin entry.
- **Scoped.** Every class is prefixed `daisy-` and EmVB scopes the stylesheet to the extension's own
  elements, so it does not touch the rest of your site.
- **Light and dark.** Elements follow the page theme. Any element can also pin one of the daisyUI
  themes in its own Theme field.
- **Real settings, not class strings.** Each component has labelled fields for its colour, size,
  style and state. Layouts store those fields, never raw Tailwind classes.

## Install

Requires `@perkyzz/emvb` **1.5.1 or newer**.

```sh
npm install @theweekendprojects/emvb-daisyui
```

```js
// astro.config.mjs
import { emvb } from "@perkyzz/emvb";
import { daisyUIExtension } from "@theweekendprojects/emvb-daisyui/extension";

export default defineConfig({
  integrations: [
    emvb({ extensions: [daisyUIExtension] }),
  ],
});
```

Open the editor. The components are in the Add panel, in the **Extensions** group.

The package exports TypeScript source, so load it from `astro.config.mjs` (Astro and Vite
handle that) or any bundler that reads TypeScript.

## What is in the box

| Group | Components |
| --- | --- |
| Actions (19) | Button, Input, Textarea, Select, Checkbox, Radio, Toggle, File-Input, Range, Rating, Swap, Label, Fieldset, Theme Controller, Validator, Filter, Calendar, FAB / Speed Dial, OTP |
| Data display (15) | Badge, Progress, Statistic, Table, Timeline, Avatar, Chat Bubble, List, Status, Tooltip, Countdown, Kbd, Diff, Hover Gallery, Text Rotate |
| Feedback (6) | Alert, Modal, Loading, Skeleton, Radial progress, Toast |
| Layout (15) | Card, Accordion, Drawer, Carousel, Collapse, Stack, Divider, Join, Indicator, Mask, Container, Window mockup, Aura, Hover 3D Card, Columns |
| Navigation (11) | Navbar, Menu, Breadcrumbs, Pagination, Steps, Dock, Footer, Tabs, Dropdown, Link, Megamenu |
| Marketing (4) | Hero, Browser Mockup, Phone Mockup, Code Mockup |

Elements are stored in your pages as `ext:emvb-daisyui/daisy-<component>`, for example
`ext:emvb-daisyui/daisy-card`.

## Using the elements

- **Containers** (Card, Hero, Collapse, Stack and others) have a content slot. Drop your own
  elements into it, or fill the **Content** field instead: one block per line, and a line written as
  `[label](https://example.com)` becomes a link.
- **List-like components** (Menu, Tabs, Accordion, Table, Carousel) take an **Items** field, one
  `Label|text` per line. A table takes `cell|cell` per row.
- **Countdown** counts to a date and time you pick, in the visitor's clock or a fixed time zone. It
  also has a fixed-number mode, like "42 seconds".
- **Theme**: leave it empty to follow the page, or choose a daisyUI theme for that element.
- **Variants**: each component lists daisyUI's colours, sizes and styles as dropdowns and toggles.
  The few daisyUI modifiers that are not offered are listed in
  [docs/variant-omissions.md](./docs/variant-omissions.md).

More on themes in [docs/theming.md](./docs/theming.md).

## Known limits

- The extension cannot tell the editor from the public page, so a **Modal** or **Toast** does not
  show open in the editor ([EmVB #56](https://github.com/PerkyZZ999/EmVB/issues/56)).
- Layers shows the element type (`ext:emvb-daisyui/daisy-card`), not its label
  ([EmVB #58](https://github.com/PerkyZZ999/EmVB/issues/58)).
- Menu, Tabs, Carousel and Accordion items are a text field, not child elements.
- Pages built with the older provider-API version of this kit are not converted. Those nodes show
  EmVB's missing-extension note until you replace them.
- Section recipes (page templates) are not part of the extension.

## Development

```sh
bun install
bun test ./src/ ./packages/
bun run gen:classes && bun run build:extension   # after changing a component
```

`src/extension/classes.ts`, `daisy.css` and `daisy.js` are generated, and CI fails if they are
stale. Component definitions live in `src/catalog/`, and `src/extension/` adapts them to the EmVB 1.5
output format.

## Credits

Built on [EmVB](https://github.com/PerkyZZ999/EmVB) and its Extensions API 1.5, designed and shipped
together with EmVB's author, and on [daisyUI](https://daisyui.com) (MIT, see `licenses/`).

## License

[MIT](./LICENSE)
