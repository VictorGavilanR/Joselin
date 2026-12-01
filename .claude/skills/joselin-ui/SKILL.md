---
name: joselin-ui
description: "Trigger: Joselin UI, screen, component, form, dialog, shadcn, styles, colors, fonts. Rules for building Joselin's interface."
license: Apache-2.0
metadata:
  author: "joselin"
  version: "1.1"
---

## Activation Contract

Use before adding or changing anything visible in `src/`.

## Hard Rules

- UI text in simple neutral Spanish. Code and comments in English.
- Reuse first: `src/components/ui` (shadcn on Base UI), then `src/components`.
- Add a shadcn component only when used (`pnpm dlx shadcn@latest add <name>`), then raise its sizes to 44px or more.
- Colors come from the tokens in `src/index.css`. `secondary`, `success` and `warning` are never text colors.
- `font-heading` is for prominent headings only; everything else is `font-sans`.
- Every screen works in light and dark. Use theme tokens only (`bg-card`, `text-foreground`, `border-border`...): never `bg-white`, `text-black`, hex, `rgb()` or `bg-[#...]`.
- No external requests at runtime: fonts and images are bundled and precached.
- Mobile first; check 360px and 1280px. Icons from lucide-react with `aria-hidden`.
- Do not add dependencies without asking.

## Decision Gates

| Need | Use |
|------|-----|
| Page title and main action | `PageHeader` |
| Labeled control with error | `Field` + `errorProps` |
| Link that looks like a button | `className={cn(buttonVariants(...))}`, not `Button` |
| Button that submits | `<Button type="submit">` (Base UI defaults to `button`) |
| Choose from a short list | `NativeSelect` |
| Loading | `Skeleton` inside `role="status"` with `sr-only` text |
| Load failure | `LoadError` |
| Missing page or record | `NotFoundState` |
| Save result | Sonner toast; unconfirmed saves use `showUnconfirmedError` |
| Field or load error, offline | Inline, never a toast |
| Logo | `Logo` (`full` or `emblem`); it keeps its `brand-surface` backing in dark |
| Read or change the theme | `useTheme()` (`src/hooks/useTheme.ts`) |

## Dark Mode

- Choice: "Claro", "Oscuro" or "Automático" (follows the device, default) in the profile menu, saved per device under `joselin:theme`. Logic in `src/lib/theme.ts`.
- The `.dark` class on `<html>` switches it; the inline script in `index.html` sets it before the first paint. Keep that script tiny and in sync with `theme.ts`.
- Palettes: `:root` (light) and `.dark` in `src/index.css`. A new token goes in BOTH blocks and in `@theme inline` as `--color-<name>`.
- Contrast: text 4.5:1, large text and UI borders 3:1, checked against `card` and `background` in both themes. Note the ratio in the `.dark` comment when adding a pair.
- `dark:` variants only when a token can't express it (e.g. overlays use `bg-background/75` in dark). Prefer a token.
- Shadows tinted with plum are for light; in dark use a neutral shadow or none.
- Images with plum strokes (logo, emblem) need the `brand-surface` backing on dark surfaces.
- Overlays, toasts (`AppToaster` follows the resolved theme) and `theme-color` metas are already themed; don't hard-code their colors.

## Execution Steps

1. Find the closest existing screen and follow its pattern.
2. When a link in an overlay changes the page, keep `finalFocus` from stealing focus from `main`.
3. Open a dialog from a drawer only after the drawer has closed (`onOpenChangeComplete`).
4. Run `pnpm lint` and `pnpm build`, then `joselin-ui-check` in light and with dark forced (`localStorage['joselin:theme'] = 'dark'` before load).

## Output Contract

Report files changed, validation run and what was not verified.

## References

- `../../../CLAUDE.md`
- `../../../src/index.css`
