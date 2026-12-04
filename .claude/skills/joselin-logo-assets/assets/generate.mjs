// node generate.mjs <output root>: writes the icons in public/ under it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { launch } from '../../joselin-ui-check/assets/lib.mjs'

const [out] = process.argv.slice(2)
if (!out) throw new Error('Give the output root: a temporary folder, or "." to apply.')

const local = (name) => new URL(name, import.meta.url)
const project = (name) => local(`../../../../${name}`)

// The icons follow the light palette, so they read the `:root` block only.
const css = readFileSync(project('src/index.css'), 'utf8')
const light = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''
const color = (name) => {
  const value = light.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`))?.[1]
  if (!value) throw new Error(`--${name} not found in the :root block of src/index.css`)
  return value
}

// The same font file the app bundles, so the "J" matches `font-heading`.
const font = readFileSync(
  project('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'),
).toString('base64')

const page = await launch(800, 600, { session: false })
await page.ev(
  `window.BRAND = ${JSON.stringify({
    font: `data:font/woff2;base64,${font}`,
    primary: color('palette-coral'),
    background: color('palette-background'),
  })}`,
)
const { files, info } = await page.ev(readFileSync(local('generate.js'), 'utf8'))

for (const [path, url] of Object.entries(files)) {
  const target = resolve(out, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, Buffer.from(url.split(',')[1], 'base64'))
}
console.log(JSON.stringify(info))
page.close()
process.exit(0)
