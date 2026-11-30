// node generate.mjs <output root>: writes src/assets and public under it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { launch } from '../../joselin-ui-check/assets/lib.mjs'

const [out] = process.argv.slice(2)
if (!out) throw new Error('Give the output root: a temporary folder, or "." to apply.')

const local = (name) => new URL(name, import.meta.url)
const logo = readFileSync(local('../../../../src/logo.png')).toString('base64')
const page = await launch(800, 600, { session: false })
await page.ev(`window.SRC = 'data:image/png;base64,${logo}'`)
// Defines `window.clean`, which generate.js calls.
await page.ev(readFileSync(local('clean.js'), 'utf8'))
const { files, info } = await page.ev(readFileSync(local('generate.js'), 'utf8'))

for (const [path, url] of Object.entries(files)) {
  const target = resolve(out, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, Buffer.from(url.split(',')[1], 'base64'))
}
console.log(JSON.stringify(info))
page.close()
process.exit(0)
