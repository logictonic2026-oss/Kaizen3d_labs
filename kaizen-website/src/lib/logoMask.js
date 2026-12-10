// Turns an uploaded logo into a single-colour mask for the card preview.
// The logo is printed in one colour, so the preview shows its shape only:
// - transparent PNG/WEBP: the visible pixels are the logo
// - solid background: whatever differs from the corner colour is the logo
// The result is cropped to the logo and returned as a white-on-transparent PNG.

export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const LOGO_MAX_BYTES = 5 * 1024 * 1024 // keep in step with the card-logos bucket limit
const SIDE = 480

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be read as an image.')) }
    img.src = url
  })
}

export function logoFileError(file) {
  if (!LOGO_TYPES.includes(file.type)) return 'Upload a PNG, JPG or WEBP image.'
  if (file.size > LOGO_MAX_BYTES) return 'This file is over 5 MB. Please upload a smaller logo (5 MB or less).'
  return ''
}

/** Resolves to { maskUrl, width, height } for the preview. */
export async function makeLogoMask(file) {
  const img = await loadImage(file)
  const scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * scale))
  const h = Math.max(1, Math.round(img.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  const px = data.data

  let transparent = 0
  for (let i = 3; i < px.length; i += 4) if (px[i] < 200) transparent++
  const usesAlpha = transparent > (w * h) / 20

  // Background colour = average of the four corners (solid images only).
  const corners = [0, w - 1, (h - 1) * w, h * w - 1].map(p => p * 4)
  const bg = [0, 1, 2].map(c => corners.reduce((s, p) => s + px[p + c], 0) / 4)

  let minX = w, minY = h, maxX = -1, maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      let a
      if (usesAlpha) a = px[i + 3]
      else {
        const d = Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2])
        a = Math.max(0, Math.min(255, (d - 60) * 2))
      }
      px[i] = px[i + 1] = px[i + 2] = 255
      px[i + 3] = a
      if (a > 40) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) throw new Error('We could not find a logo in this image. Try a clearer file.')
  ctx.putImageData(data, 0, 0)

  const cw = maxX - minX + 1
  const ch = maxY - minY + 1
  const out = document.createElement('canvas')
  out.width = cw
  out.height = ch
  out.getContext('2d').drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch)
  return { maskUrl: out.toDataURL('image/png'), width: cw, height: ch }
}
