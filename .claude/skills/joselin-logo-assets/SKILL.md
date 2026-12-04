---
name: joselin-logo-assets
description: "Trigger: palette change, brand text change, favicon, PWA icon, app icon. Regenerate Joselin's icons with the coral \"J\"."
license: Apache-2.0
metadata:
  author: "joselin"
  version: "2.0"
---

## Activation Contract

Use when `--palette-coral` or `--palette-background` in the `:root` block of `src/index.css` changes, when the brand monogram changes, or when an icon has to be regenerated.

## Hard Rules

- The logo is text (`src/components/Logo.tsx`): "Joselin" or a "J" in Plus Jakarta Sans semibold. The icons draw the same "J".
- The script overwrites the icons in `public/` only. Colors come from the light `:root` block; the font from `node_modules/@fontsource-variable/plus-jakarta-sans`.
- `vite.config.ts` fills the manifest `background_color` from the same `--palette-background`, so the splash matches the icons. Both values must stay plain hex.
- `src/logo.png` is the old artwork, kept as reference: nothing uses it.
- Needs Node and `google-chrome` (see `joselin-ui-check`); install nothing.

## Execution Steps

1. Trial run: `node .claude/skills/joselin-logo-assets/assets/generate.mjs <tmp>/out`
2. Look at the files in `<tmp>/out/public`: whole "J", centered, maskable icon inside the central 80% circle.
3. Apply: run it again with `.` as the argument, from the project root.
4. Run `pnpm build`.

## Output Contract

Report the files written, the colors used and how the icons look.

## References

- `assets/generate.mjs`, `assets/generate.js`
- `../joselin-ui-check/assets/lib.mjs`
