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
- Each theme has 8 base `--palette-*` variables, the single source of color. A new color is a palette variable or a token derived from one with `var()`/`color-mix()` in `src/index.css`; never hex in components.
- One font, Plus Jakarta Sans (self-hosted). `font-heading` is for prominent headings only; everything else is `font-sans`; both are the same family.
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
| Logo | `Logo`: `full` (the name, sized with `text-*`) or `emblem` (coral "J" monogram, sized with `size-*` and `text-*`) |
| Read or change the theme | `useTheme()` (`src/hooks/useTheme.ts`) |

## Dark Mode

- Choice: "Claro", "Oscuro" or "Automático" (follows the device, default) in the profile menu, saved per device under `joselin:theme`. Logic in `src/lib/theme.ts`.
- The `.dark` class on `<html>` switches it; the inline script in `index.html` sets it before the first paint. Keep that script tiny and in sync with `theme.ts`.
- Palettes: "Silver Glow" (`:root`) and "Dark Chrome Glow" (`.dark`) in `src/index.css`, 8 `--palette-*` values each. Tokens are derived once on `:root` (`.dark` sits on the same element, so they follow); a new token goes there, in `.dark` only if its formula differs, and in `@theme inline` as `--color-<name>`.
- Contrast: the owner chose the exact palette knowing that in light coral and turquoise text, the secondary text and white on coral are below 4.5:1. Do not darken the palette; for new pairs aim for 4.5:1 text and 3:1 UI borders where the palette allows.
- `dark:` variants only when a token can't express it (e.g. overlays use `bg-background/75` in dark). Prefer a token.
- Palette: silver neutrals, coral `primary` with white `primary-foreground` (and `primary-soft` tiles), turquoise-tinted `accent` with turquoise `accent-foreground`, crimson `destructive` kept apart from the coral.
- Shimmer: reuse `bg-silver`, `sheen-border`, `sheen` and `shine` from `src/index.css`; keep it subtle and never lower text contrast with it.
- Shadows: Tailwind's `shadow-*` scale is tinted from `--shadow-tint` (text color in light, black in dark); `shadow-raised` for raised cards. Never `shadow-[...rgb()]`.
- The logo is text in theme tokens, so it needs no backing in dark. The icons in `public/` draw the same "J" with the light colors: regenerate them with `joselin-logo-assets` when `--palette-coral` or `--palette-background` changes.
- Overlays, toasts (`AppToaster` follows the resolved theme), `theme-color` metas and the manifest are already themed from the palette (`vite.config.ts` plugin, `theme.ts`); don't hard-code their colors.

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
