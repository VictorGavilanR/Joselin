(async () => {
  const { font, primary, background } = window.BRAND
  // Variable font: the range lets the canvas use the semibold the app shows.
  const face = new FontFace('Brand', `url(${font})`, { weight: '200 800' })
  document.fonts.add(await face.load())

  const glyph = 'J', weight = 600, probe = 1000
  const measure = document.createElement('canvas').getContext('2d')
  measure.font = `${weight} ${probe}px Brand`
  const m = measure.measureText(glyph)
  // Ink box around the origin: left and ascent go up and left, right and descent down and right.
  const ink = { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }
  const inkW = ink.l + ink.r, inkH = ink.a + ink.d

  // `fit` gives the font size for an icon of `size`; the ink box is centered, not the em box.
  const icon = (size, fit) => {
    const px = fit(size), k = px / probe
    const c = document.createElement('canvas'); c.width = c.height = size
    const g = c.getContext('2d')
    g.fillStyle = background; g.fillRect(0, 0, size, size)
    g.fillStyle = primary; g.font = `${weight} ${px}px Brand`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'
    g.fillText(glyph, size / 2 - ((ink.r - ink.l) / 2) * k, size / 2 + ((ink.a - ink.d) / 2) * k)
    return c.toDataURL('image/png')
  }
  // The glyph's taller side fills the icon minus the padding on each side.
  const padded = (pad) => (size) => (size * (1 - 2 * pad) * probe) / Math.max(inkW, inkH)
  // The whole glyph stays inside the central circle that every mask keeps (80% wide).
  const safeZone = (size) => (size * 0.78 * probe) / Math.hypot(inkW, inkH)

  return {
    info: { primary, background, ink: [Math.round(inkW), Math.round(inkH)] },
    files: {
      'public/favicon.png': icon(64, padded(0.08)),
      'public/apple-touch-icon.png': icon(180, padded(0.16)),
      'public/pwa-192x192.png': icon(192, padded(0.14)),
      'public/pwa-512x512.png': icon(512, padded(0.14)),
      'public/pwa-maskable-512x512.png': icon(512, safeZone),
    },
  }
})()
