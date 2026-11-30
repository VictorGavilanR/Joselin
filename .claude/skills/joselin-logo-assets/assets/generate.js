(async () => {
  const { canvas, data, kept, W, stats } = await clean()
  const box = (shapes) => {
    const x = Math.min(...shapes.map((s) => s.minX)) - 2, y = Math.min(...shapes.map((s) => s.minY)) - 2
    return { x, y, w: Math.max(...shapes.map((s) => s.maxX)) + 3 - x, h: Math.max(...shapes.map((s) => s.maxY)) + 3 - y }
  }
  // The emblem is everything above the wordmark, plus the curl that dips beside it.
  const emblemShapes = kept.filter((s) => s.minY < 600 || (s.minX > 400 && s.maxX < 700 && s.maxY < 720))
  const emblem = document.createElement('canvas'); emblem.width = emblem.height = W
  const eg = emblem.getContext('2d'), image = eg.createImageData(W, W)
  for (const s of emblemShapes) for (const p of s.pixels) image.data.set(data.data.subarray(p * 4, p * 4 + 4), p * 4)
  eg.putImageData(image, 0, 0)

  const cut = (source, b) => { const c = document.createElement('canvas'); c.width = b.w; c.height = b.h; c.getContext('2d').drawImage(source, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h); return c }
  // Halving in steps keeps thin lines clean when shrinking a lot.
  const scale = (source, w, h) => {
    let current = source
    while (current.width / 2 > w) { const c = document.createElement('canvas'); c.width = Math.round(current.width / 2); c.height = Math.round(current.height / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(current, 0, 0, c.width, c.height); current = c }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(current, 0, 0, w, h); return c
  }
  const full = cut(canvas, box(kept)), mark = cut(emblem, box(emblemShapes))
  const icon = (size, fit) => {
    const k = fit(size), w = Math.round(mark.width * k), h = Math.round(mark.height * k)
    const c = document.createElement('canvas'); c.width = c.height = size
    const g = c.getContext('2d'); g.fillStyle = '#faf8f6'; g.fillRect(0, 0, size, size)
    g.drawImage(scale(mark, w, h), Math.round((size - w) / 2), Math.round((size - h) / 2))
    return c.toDataURL('image/png')
  }
  const padded = (pad) => (size) => (size * (1 - 2 * pad)) / Math.max(mark.width, mark.height)
  // The whole emblem stays inside the central circle that every mask keeps (80% wide).
  const safeZone = (size) => (size * 0.78) / Math.hypot(mark.width, mark.height)

  const root = ''
  const logoW = 640, logoH = Math.round(full.height * logoW / full.width)
  const markH = 144, markW = Math.round(mark.width * markH / mark.height)
  return {
    info: { stats, logo: [logoW, logoH], emblem: [markW, markH] },
    files: {
      [root + 'src/assets/logo.webp']: scale(full, logoW, logoH).toDataURL('image/webp', 0.86),
      [root + 'src/assets/emblem.webp']: scale(mark, markW, markH).toDataURL('image/webp', 0.92),
      [root + 'public/favicon.png']: icon(64, padded(0.03)),
      [root + 'public/apple-touch-icon.png']: icon(180, padded(0.1)),
      [root + 'public/pwa-192x192.png']: icon(192, padded(0.08)),
      [root + 'public/pwa-512x512.png']: icon(512, padded(0.08)),
      [root + 'public/pwa-maskable-512x512.png']: icon(512, safeZone),
    },
  }
})()
