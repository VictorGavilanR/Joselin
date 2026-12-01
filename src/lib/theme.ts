/*
 * Light, dark or automatic theme, chosen per device. The choice is kept in
 * `localStorage`; the inline script in `index.html` applies it before the first
 * paint with the same key and rules, so keep both in step.
 */

export type ThemeChoice = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const THEME_KEY = 'joselin:theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Browser bar colors, also set in the `theme-color` metas of `index.html`. */
const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#6d3b63', dark: '#1a1519' }

function isChoice(value: unknown): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system'
}

function readChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return isChoice(stored) ? stored : 'system'
  } catch {
    // Blocked storage: follow the device.
    return 'system'
  }
}

const darkMedia = window.matchMedia(DARK_QUERY)

let choice = readChoice()
let resolved = resolve(choice)
const listeners = new Set<() => void>()

function resolve(value: ThemeChoice): ResolvedTheme {
  if (value === 'system') return darkMedia.matches ? 'dark' : 'light'
  return value
}

function updateThemeColor() {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    // Automatic keeps each meta on its own media; a forced theme sets both.
    const ownTheme: ResolvedTheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = THEME_COLORS[choice === 'system' ? ownTheme : resolved]
  }
}

/** Sets the `.dark` class without animating every color that changes. */
function applyResolved(next: ResolvedTheme) {
  const root = document.documentElement
  if (root.classList.contains('dark') !== (next === 'dark')) {
    const pause = document.createElement('style')
    pause.dataset.themeSwitch = ''
    pause.textContent = '*,::before,::after{transition:none!important}'
    document.head.append(pause)
    root.classList.toggle('dark', next === 'dark')
    // Forces the new styles before the transitions come back.
    void window.getComputedStyle(root).color
    requestAnimationFrame(() => pause.remove())
  }
  updateThemeColor()
}

function update() {
  const nextResolved = resolve(choice)
  resolved = nextResolved
  applyResolved(nextResolved)
  for (const listener of listeners) listener()
}

darkMedia.addEventListener('change', () => {
  if (choice === 'system') update()
})

// Another tab changed the choice.
window.addEventListener('storage', (event) => {
  if (event.key !== THEME_KEY) return
  choice = readChoice()
  update()
})

// The inline script already set the class; this syncs the metas.
applyResolved(resolved)

export function setThemeChoice(next: ThemeChoice) {
  choice = next
  try {
    localStorage.setItem(THEME_KEY, next)
  } catch {
    // Blocked storage: the choice lasts until the page is reloaded.
  }
  update()
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getThemeChoice() {
  return choice
}

export function getResolvedTheme() {
  return resolved
}
