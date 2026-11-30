---
name: joselin-ui-check
description: "Trigger: verify UI, screenshots, browser check, responsive check. Run Joselin headless against a stubbed backend."
license: Apache-2.0
metadata:
  author: "joselin"
  version: "1.0"
---

## Activation Contract

Use to check a UI change in a browser. There is no test runner.

## Hard Rules

- Never read `.env` and never sign in. Build with the stub variables below.
- Build into a temporary directory, not `dist/`.
- Do not stop a server you did not start.
- Needs Node and `google-chrome`; install nothing.

## Execution Steps

1. Build: `VITE_SUPABASE_URL=http://stub.invalid VITE_SUPABASE_PUBLISHABLE_KEY=stub-key pnpm exec vite build --outDir <tmp>/stubdist --emptyOutDir`
2. Serve in the background: `pnpm exec vite preview --outDir <tmp>/stubdist --port 5199 --strictPort`
3. Run: `node .claude/skills/joselin-ui-check/assets/smoke.mjs <tmp>/shots`
4. Open the screenshots and look at them.
5. For a changed flow, write a script in `<tmp>` that imports `assets/lib.mjs` and drives it: focus, keyboard, back navigation, saves (`state.mode` sets `fail`, `hang`, `delay`, `writeStatus`).
6. Stop the preview server.

## Output Contract

Report what passed, what failed, screenshot paths and what was not covered.

## References

- `assets/lib.mjs`: Chrome driver and backend stub.
- `assets/smoke.mjs`: main pages at 360px and 1280px.
