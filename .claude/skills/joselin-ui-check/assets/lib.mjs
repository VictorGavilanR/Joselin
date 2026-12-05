// Headless Chrome over the DevTools protocol, with a stubbed Supabase.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const BASE = process.env.BASE ?? 'http://localhost:5199'
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const brands = [{ id: 'b1', name: 'Ésika' }, { id: 'b2', name: 'Avon' }]
const categories = [{ id: 'c1', name: 'Maquillaje' }, { id: 'c2', name: 'Perfumes' }, { id: 'c3', name: 'Otros' }]
const p = (id, name, brand, category, price, qty, batches) => ({
  id, name, brand_id: brand === 'Ésika' ? 'b1' : 'b2', category_id: category ? 'c1' : null, description: null,
  purchase_price: 3000, sale_price: price, stock_quantity: qty, is_active: true,
  brand: { name: brand }, category: category ? { name: category } : null, batches,
})
export const PRODUCTS = [
  p('p1', 'Labial mate color frambuesa de larga duración', 'Ésika', 'Maquillaje', 5990, 8, [{ id: 'p1-b1', created_at: '2026-01-01T00:00:00Z', quantity: 8, expiry_date: '2027-01-15' }]),
  p('p2', 'Máscara de pestañas', 'Avon', 'Maquillaje', 7490, 3, [{ id: 'p2-b1', created_at: '2026-01-01T00:00:00Z', quantity: 3, expiry_date: '2026-10-02' }]),
  p('p3', 'Perfume Vibranza 45 ml', 'Ésika', 'Perfumes', 18990, 12, [{ id: 'p3-b1', created_at: '2026-01-01T00:00:00Z', quantity: 12, expiry_date: '2028-05-01' }]),
  p('p4', 'Crema de manos', 'Avon', null, 3500, 0, []),
]
// Reminders, dated from the local day of `timeZone` (the browser's when unset).
export function localDay(days = 0, timeZone) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())
  const d = new Date(`${today}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const row = (r) => ({ note: null, created_at: '2026-11-30T12:00:00Z', updated_at: '2026-11-30T12:00:00Z', ...r })
export function reminderFixtures(timeZone) {
  const d = (n) => localDay(n, timeZone)
  return {
    meetings: [
      row({ id: uuid(1), title: 'Reunión de campaña Ésika', meeting_date: d(0), meeting_time: '23:58:00', note: 'Llevar catálogo nuevo' }),
      row({ id: uuid(2), title: 'Desayuno con líderes', meeting_date: d(0), meeting_time: '00:01:00' }),
      row({ id: uuid(3), title: 'Entrega de pedidos Natura', meeting_date: d(1), meeting_time: '10:30:00' }),
      row({ id: uuid(4), title: 'Capacitación de productos de temporada con la gerente de zona', meeting_date: d(7), meeting_time: '18:00:00' }),
      row({ id: uuid(5), title: 'Reunión pasada', meeting_date: d(-5), meeting_time: '15:00:00' }),
    ],
    payment_reminders: [
      row({ id: uuid(11), brand: 'natura', total: 185490, due_date: d(-2), paid_at: null }),
      row({ id: uuid(12), brand: 'esika', total: 92300, due_date: d(3), paid_at: null, note: 'Campaña 18' }),
      row({ id: uuid(13), brand: 'natura', total: 45000, due_date: d(20), paid_at: null }),
      row({ id: uuid(14), brand: 'esika', total: 120000, due_date: d(-10), paid_at: '2026-11-28T14:00:00Z' }),
    ],
  }
}
const c = (id, name, phone, created_at) => ({ id, name, phone, address: null, note: null, is_active: true, created_at, updated_at: created_at })
export const CUSTOMERS = [
  c('c1', 'Ana Pérez', '+569 12345678', '2026-01-01T00:00:00Z'),
  c('c2', 'Berta Soto', null, '2026-02-01T00:00:00Z'),
]
const sale = (id, customer_id, sold_at, total, paid_at_once, due_date, items) => ({
  id, customer_id, sold_at, subtotal: total, discount_type: 'none', discount_value: 0, discount_amount: 0, total,
  paid_at_once, due_date, note: null, voided_at: null, created_at: sold_at,
  customer: customer_id ? { name: CUSTOMERS.find((x) => x.id === customer_id).name } : null, items,
})
// Ana bought $10.000 and $8.000, paid $5.000 at the first sale and abonó $4.000:
// the first sale lacks $1.000 and the second $8.000. Berta paid at once.
export const SALES = [
  sale('s3', 'c2', '2026-11-20T15:00:00Z', 5990, true, null, [{ kind: 'stock', quantity: 1, position: 0, product: { name: 'Labial mate' } }]),
  sale('s2', 'c1', '2026-11-10T15:00:00Z', 8000, false, '2026-11-30', [{ kind: 'on_order', quantity: 2, position: 0, product: { name: 'Perfume Vibranza 45 ml' } }]),
  sale('s1', 'c1', '2026-10-01T15:00:00Z', 10000, false, '2026-11-01', [{ kind: 'stock', quantity: 2, position: 0, product: { name: 'Máscara de pestañas' } }]),
]
const pay = (id, customer_id, sale_id, paid_at, amount, method, note = null) => ({ id, customer_id, sale_id, kind: 'payment', paid_at, amount, method, note, voided_at: null, created_at: paid_at })
export const PAYMENTS = [
  pay('pay3', 'c2', 's3', '2026-11-20T15:00:00Z', 5990, 'efectivo'),
  pay('pay2', 'c1', null, '2026-11-05T15:00:00Z', 4000, 'transferencia', 'Abono de noviembre'),
  pay('pay1', 'c1', 's1', '2026-10-01T15:00:00Z', 5000, 'efectivo'),
]
const BALANCES = [{ customer_id: 'c1', balance: 9000 }, { customer_id: 'c2', balance: 0 }]
export const state = { products: PRODUCTS, customers: CUSTOMERS, sales: SALES, payments: PAYMENTS, balances: BALANCES, mode: {}, log: [], ...reminderFixtures() }

// PostgREST-like reads and writes on the reminder tables.
function reminderRequest(table, method, url, body) {
  const id = url.searchParams.get('id')?.replace(/^eq\./, '')
  const rows = state[table]
  if (method === 'GET') return [200, id ? rows.filter((r) => r.id === id) : rows]
  if (method === 'POST') { const r = row({ id: uuid(100 + rows.length), paid_at: null, ...body }); rows.push(r); return [201, r] }
  const i = rows.findIndex((r) => r.id === id)
  if (i < 0) return [406, { code: 'PGRST116', message: 'no rows' }]
  if (method === 'PATCH') { rows[i] = { ...rows[i], ...body }; return [200, rows[i]] }
  if (method === 'DELETE') return [200, rows.splice(i, 1)[0]]
}

export async function launch(width, height, { session = true, theme, timeZone } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'joselin-chrome-'))
  const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--lang=es-CL', 'about:blank'])
  const port = await new Promise((resolve) => chrome.stderr.on('data', (d) => { const m = String(d).match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) resolve(m[1]) }))
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  const pending = new Map()
  const errors = [], external = []
  const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })) })

  async function respond({ requestId, request }) {
    const url = new URL(request.url)
    const headers = [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: '*' }, { name: 'Content-Type', value: 'application/json' }]
    const reply = (code, body) => send('Fetch.fulfillRequest', { requestId, responseCode: code, responseHeaders: headers, body: Buffer.from(body === undefined ? '' : JSON.stringify(body)).toString('base64') })
    if (request.method === 'OPTIONS') return reply(200)
    state.log.push(`${request.method} ${url.pathname}`)
    const m = state.mode
    if (m.delay) await sleep(m.delay)
    const path = url.pathname
    if (path === '/auth/v1/token') return reply(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
    if (path.startsWith('/auth/')) return reply(204)
    const table = ['meetings', 'payment_reminders'].find((t) => path.endsWith(`/${t}`))
    if (table && !(request.method === 'GET' && (m.hang || m.fail)) && !(request.method !== 'GET' && m.writeStatus)) {
      const [code, body] = reminderRequest(table, request.method, url, request.postData ? JSON.parse(request.postData) : undefined)
      return reply(code, body)
    }
    if (request.method === 'GET') {
      if (m.hang) return
      if (m.fail) return reply(500, { message: 'stub failure' })
      if (path.endsWith('/products')) return reply(200, state.products)
      if (path.endsWith('/brands')) return reply(200, brands)
      if (path.endsWith('/categories')) return reply(200, categories)
      if (path.endsWith('/customers')) {
        const active = url.searchParams.get('is_active') !== 'eq.false'
        const id = url.searchParams.get('id')?.replace('eq.', '')
        const rows = state.customers.filter((x) => x.is_active === active && (!id || x.id === id))
        // `maybeSingle` asks for an array and checks its length; `single` asks for an object.
        const asObject = Object.entries(request.headers).some(([k, v]) => k.toLowerCase() === 'accept' && v.includes('pgrst.object'))
        return reply(200, asObject ? (rows[0] ?? null) : rows)
      }
      if (path.endsWith('/sales')) {
        const customer = url.searchParams.get('customer_id')?.replace('eq.', '')
        return reply(200, state.sales.filter((x) => !customer || x.customer_id === customer))
      }
      if (path.endsWith('/payments')) {
        const customer = url.searchParams.get('customer_id')?.replace('eq.', '')
        return reply(200, state.payments.filter((x) => !customer || x.customer_id === customer))
      }
      if (path.endsWith('/customer_balances')) return reply(200, state.balances)
      if (path.endsWith('/product_batches')) return reply(200, [
        { id: 'l1', product_id: 'p1', quantity: 5, expiry_date: '2027-01-15' },
        { id: 'l2', product_id: 'p1', quantity: 3, expiry_date: null },
      ])
    }
    if (m.writeStatus) return reply(m.writeStatus, { message: 'stub' })
    if (path.includes('/rpc/')) return reply(200, null)
    return reply(request.method === 'POST' ? 201 : 200, { id: 'x' })
  }

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    if (msg.id) { const w = pending.get(msg.id); pending.delete(msg.id); return msg.error ? w.reject(new Error(msg.error.message)) : w.resolve(msg.result) }
    if (msg.method === 'Fetch.requestPaused') respond(msg.params).catch(() => {})
    if (msg.method === 'Network.requestWillBeSent') { const u = msg.params.request.url; if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('http://stub.invalid') && !u.startsWith('about:') && !u.startsWith('chrome')) external.push(u) }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text)
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '))
    if (msg.method === 'Page.javascriptDialogOpening') { state.log.push(`dialog ${msg.params.type}`); send('Page.handleJavaScriptDialog', { accept: false }) }
  }

  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
  await send('Network.setBypassServiceWorker', { bypass: true })
  await send('Fetch.enable', { patterns: [{ urlPattern: 'http://stub.invalid/*' }] })
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  if (width < 600) await send('Emulation.setTouchEmulationEnabled', { enabled: false })
  if (timeZone) await send('Emulation.setTimezoneOverride', { timezoneId: timeZone })
  if (theme) await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('joselin:theme', ${JSON.stringify(theme)})` })
  if (session) {
    const value = JSON.stringify({ access_token: 'stub.stub.stub', refresh_token: 'stub', token_type: 'bearer', expires_in: 36000, expires_at: Math.floor(Date.now() / 1000) + 36000, user: { id: 'u1', email: 'demo@example.com', aud: 'authenticated', role: 'authenticated' } })
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sb-stub-auth-token', ${JSON.stringify(value)}); sessionStorage.setItem('seeded', '1') }` })
  }

  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description)
    return r.result.value
  }
  const find = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.getClientRects().length && (${JSON.stringify(text ?? null)} === null || (e.getAttribute('aria-label') ?? e.textContent).trim().startsWith(${JSON.stringify(text ?? '')})))`
  const page = {
    errors, external, send, ev, chrome,
    async goto(path) { await send('Page.navigate', { url: BASE + path }); await sleep(700) },
    async click(sel, text, wait = 450) {
      const box = await ev(`(() => { const e = ${find(sel, text)}; if (!e) return null; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); const x = r.x + r.width/2, y = r.y + r.height/2; const hit = document.elementFromPoint(x,y); return {x, y, ok: e === hit || e.contains(hit), hit: hit?.outerHTML.slice(0,120)} })()`)
      if (!box) throw new Error(`not found: ${sel} ${text ?? ''}`)
      if (!box.ok) console.log(`  (obscured: ${sel} ${text ?? ''} by ${box.hit})`)
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
      await sleep(wait)
    },
    async clickAt(x, y, wait = 450) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
      await sleep(wait)
    },
    async key(key, wait = 300) {
      const codes = { Escape: 27, Tab: 9, Enter: 13, Backspace: 8 }
      const base = { key, code: key, windowsVirtualKeyCode: codes[key], text: key === 'Enter' ? '\r' : undefined }
      await send('Input.dispatchKeyEvent', { type: 'keyDown', ...base }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base }); await sleep(wait)
    },
    async type(sel, text) { await ev(`document.querySelector(${JSON.stringify(sel)}).focus()`); for (const ch of text) await send('Input.insertText', { text: ch }); await sleep(100) },
    async paste(sel, text) { await ev(`document.querySelector(${JSON.stringify(sel)}).focus()`); await send('Input.insertText', { text }); await sleep(100) },
    value: (sel) => ev(`document.querySelector(${JSON.stringify(sel)}).value`),
    focused: () => ev(`(() => { const e = document.activeElement; return e.tagName.toLowerCase() + (e.id && !e.id.startsWith('base-ui') ? '#' + e.id : '') + ' "' + (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0,40) + '"' })()`),
    path: () => ev('location.pathname'),
    text: () => ev('document.body.innerText'),
    has: async (t) => (await ev('document.body.innerText')).includes(t),
    dialog: () => ev(`!!document.querySelector('[role=alertdialog]')`),
    async back(wait = 600) { await ev('history.back()'); await sleep(wait) },
    async shot(path, full = true) {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full })
      writeFileSync(path, Buffer.from(r.data, 'base64'))
    },
    overflow: () => ev('document.documentElement.scrollWidth - innerWidth'),
    small: () => ev(`[...document.querySelectorAll('a,button,input,select,textarea')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (r.height < 44 || r.width < 44) && e.getAttribute('aria-hidden') !== 'true' }).map(e => (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0,30) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))`),
    close() { ws.close(); chrome.kill() },
  }
  return page
}
