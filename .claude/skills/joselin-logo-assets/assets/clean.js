window.clean = async () => {
  const img = new Image(); img.src = SRC; await img.decode()
  const W = img.width, H = img.height
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0)
  const data = x.getImageData(0, 0, W, H), d = data.data
  const stats = { faint: 0, offColor: 0, specks: 0 }
  // 1. Nearly invisible pixels.
  for (let i = 0; i < d.length; i += 4) if (d[i+3] && d[i+3] < 24) { d[i+3] = 0; stats.faint++ }
  // 2. Visible pure red, magenta or neutral light pixels: none of them is in the artwork.
  for (let i = 0; i < d.length; i += 4) {
    const [r,g,b,a] = [d[i], d[i+1], d[i+2], d[i+3]]
    if (!a) continue
    const red = r > 170 && g < 60 && b < 80, magenta = r > 150 && b > 150 && g < 70
    const neutral = r > 215 && g > 215 && b > 215 && Math.max(r,g,b) - Math.min(r,g,b) < 8 && a < 250
    if (red || magenta || neutral) { d[i+3] = 0; stats.offColor++ }
  }
  // 4. Connected shapes; tiny ones are specks.
  const label = new Int32Array(W*H), shapes = []
  for (let start = 0; start < W*H; start++) {
    if (!d[start*4+3] || label[start]) continue
    const id = shapes.length + 1, stack = [start], pixels = []
    label[start] = id
    let minX = W, minY = H, maxX = 0, maxY = 0
    while (stack.length) {
      const p = stack.pop(); pixels.push(p)
      const px = p % W, py = (p / W) | 0
      minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const q = (py+dy)*W+px+dx
        if (d[q*4+3] && !label[q]) { label[q] = id; stack.push(q) }
      }
    }
    shapes.push({ id, area: pixels.length, minX, minY, maxX, maxY, pixels })
  }
  const isSpeck = (s) => s.area < 80 || s.pixels.every((p) => d[p*4+3] < 160)
  const specks = shapes.filter(isSpeck)
  for (const s of specks) { for (const p of s.pixels) d[p*4+3] = 0; stats.specks++ }
  const kept = shapes.filter((s) => !specks.includes(s))
  x.putImageData(data, 0, 0)
  return { canvas: c, data, label, kept, stats, W, H }
}
