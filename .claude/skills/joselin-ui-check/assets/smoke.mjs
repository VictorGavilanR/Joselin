// node smoke.mjs <screenshot folder>: needs the stub preview on port 5199.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { launch } from './lib.mjs'

const [out] = process.argv.slice(2)
if (!out) throw new Error('Give a folder for the screenshots.')
mkdirSync(out, { recursive: true })

const routes = { home: '/', products: '/inventario', new: '/inventario/nuevo', edit: '/inventario/p1', missing: '/xyz' }
let failed = false

for (const [width, height] of [[360, 760], [1280, 860]]) {
  for (const session of [false, true]) {
    const page = await launch(width, height, { session })
    for (const [name, path] of Object.entries(session ? routes : { login: '/' })) {
      await page.goto(path)
      await page.shot(join(out, `${width}-${name}.png`))
      const overflow = await page.overflow()
      const small = await page.small()
      const ok = overflow <= 0 && small.length === 0
      failed ||= !ok
      console.log(width, name, ok ? 'PASS' : 'FAIL', JSON.stringify({ overflow, small }))
    }
    // Signed out, the stub rejects nothing on load, so any error counts.
    if (page.errors.length || page.external.length) failed = true
    console.log(width, 'errors', page.errors, 'external', page.external)
    page.close()
  }
}
process.exit(failed ? 1 : 0)
