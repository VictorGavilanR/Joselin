/**
 * Shared entrance classes (tw-animate-css). `stagger` (in `index.css`) takes
 * its delay from the nearest `--stagger`, so an element inside a staggered row
 * enters together with it.
 */

/** A badge appears with a slight zoom. */
export const BADGE_ENTER =
  'stagger animate-in duration-300 ease-out fill-mode-both fade-in-0 zoom-in-90'
