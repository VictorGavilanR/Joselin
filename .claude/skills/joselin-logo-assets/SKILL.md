---
name: joselin-logo-assets
description: "Trigger: logo changed, favicon, PWA icon, app icon. Regenerate Joselin's logo files and icons from src/logo.png."
license: Apache-2.0
metadata:
  author: "joselin"
  version: "1.0"
---

## Activation Contract

Use when `src/logo.png` changes or an icon has to be regenerated.

## Hard Rules

- Never modify or import `src/logo.png`.
- The script overwrites `src/assets/*.webp` and the icons in `public/`.
- The emblem crop uses pixel positions of the current artwork (1254x1254). For new artwork, adjust the filter in `assets/generate.js` first.
- Do not remove half-transparent pixels away from solid ones: it cuts gaps into the letters.

## Execution Steps

1. Trial run: `node .claude/skills/joselin-logo-assets/assets/generate.mjs <tmp>/out`
2. Look at the files in `<tmp>/out`: whole letters, whole emblem, maskable icon inside the central 80% circle.
3. Apply: run it again with `.` as the argument, from the project root.
4. Update the `width` and `height` in `src/components/Logo.tsx` to the printed sizes.
5. Run `pnpm build`.

## Output Contract

Report the files written, their sizes and how the cleanup looks.

## References

- `assets/generate.mjs`, `assets/generate.js`, `assets/clean.js`
- `../joselin-ui-check/assets/lib.mjs`
