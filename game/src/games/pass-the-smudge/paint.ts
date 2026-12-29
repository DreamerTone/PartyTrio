import { colors, type Stroke } from './sketch'

export function sheet() {
  const sheet = document.createElement('canvas')
  sheet.width = 768
  sheet.height = 576
  return sheet
}

export function paint(
  canvas: HTMLCanvasElement,
  lines: Stroke[],
  progress = 1,
) {
  const c = canvas.getContext('2d')!
  c.setTransform(3, 0, 0, 3, 0, 0)
  c.fillStyle = colors[6]
  c.fillRect(0, 0, 256, 192)
  c.lineCap = c.lineJoin = 'round'
  let remaining = Math.ceil(
    progress * lines.reduce((n, l) => n + l.dots.length, 0),
  )
  for (const { color, dots } of lines) {
    if (!dots.length) continue
    const length = Math.min(remaining, dots.length)
    if (!length) return
    let [x, y] = dots[0]
    c.strokeStyle = c.fillStyle = colors[color]
    for (let k = 0; k < length; k++) {
      const [cx, cy, w] = dots[k]
      c.lineWidth = 1.05 + w * 1.14
      const q = dots[Math.min(k + 1, length - 1)]
      const endX = (cx + q[0]) / 2,
        endY = (cy + q[1]) / 2
      c.beginPath()
      if (length === 1) {
        c.arc(cx, cy, c.lineWidth * 0.5, 0, Math.PI * 2)
        c.fill()
      } else {
        c.moveTo(x, y)
        c.quadraticCurveTo(cx, cy, endX, endY)
        c.stroke()
      }
      x = endX
      y = endY
    }
    remaining -= length
  }
}

// Use the same source for every distortion. Nothing is baked back into the
// stored painting, so the gallery can replay the original brush strokes.
export function damage(
  canvas: HTMLCanvasElement,
  src: HTMLCanvasElement,
  effect: number,
  t: number,
) {
  const c = canvas.getContext('2d')!
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = colors[6]
  c.fillRect(0, 0, 768, 576)
  c.save()
  if (effect === 0) {
    for (let x = 0; x < 768; x += 4) {
      const y = (1 + Math.sin(x * 0.033 + t) * Math.cos(0.009 * x)) * 70
      c.drawImage(src, x, 0, 4, 576, x, 0, 4, 510 + y)
    }
  } else if (effect === 1) {
    c.fillStyle = '#ddbb85'
    c.fillRect(0, 0, 768, 576)
    for (const side of [-1, 1]) {
      c.save()
      c.beginPath()
      c.moveTo(384 + side * 400, 0)
      for (let k = 0; k <= 24; k++)
        c.lineTo(
          384 + Math.sin(k * 2.16) * 28 + 70 * Math.cos(k * 0.21),
          k * 24,
        )
      c.lineTo(384 + side * 400, 576)
      c.clip()
      c.drawImage(src, side * 62, side * (21 + Math.sin(t) * 8))
      c.restore()
    }
  } else if (effect === 2) {
    c.drawImage(src, 0, 0)
    c.fillStyle = '#511eb6'
    for (let j = 0; j < 36; j++) {
      const a = j * 2.39,
        r = (j % 7) * 33 + 11
      c.beginPath()
      c.arc(
        350 + Math.sin(a) * r,
        289 + Math.cos(a) * r,
        8 + (j % 6) * 5,
        0,
        Math.PI * 2,
      )
      c.fill()
    }
  } else if (effect === 3) {
    for (let y = 0; y < 576; y += 3) {
      const dx = Math.sin(y * 0.024 - t * 1.8) * 78
      c.drawImage(src, 0, y, 768, 3, 59 + dx, y, 648, 3)
    }
  } else if (effect === 4) {
    c.translate(768, 0)
    c.scale(-1, 1)
    c.drawImage(src, 0, 0)
  } else if (effect === 5) {
    c.drawImage(src, 0, 0)
    for (let y = -74; y < 596; y += 93) {
      const top = y + Math.sin(t * 2) * 28
      c.fillStyle = '#271942'
      c.fillRect(0, top, 768, 38)
      c.fillStyle = '#613da4'
      c.fillRect(0, top, 768, 28)
    }
  } else if (effect === 6) {
    c.drawImage(src, 0, 0)
    for (let j = 0; j < 7; j++) {
      const x = 110 + j * 91,
        y = 288 + Math.cos(j * 2.39 + t) * 135
      c.save()
      c.beginPath()
      c.arc(x, y, 83, 0, Math.PI * 2)
      c.clip()
      c.drawImage(src, x - 43, y - 43, 86, 86, x - 83, y - 83, 166, 166)
      c.strokeStyle = '#27c5eb'
      c.lineWidth = 10
      c.stroke()
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(x - 44, y - 41, 13, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
  } else {
    const bits = document.createElement('canvas')
    bits.width = 31
    bits.height = 23
    bits.getContext('2d')!.drawImage(src, 0, 0, 31, 23)
    c.imageSmoothingEnabled = false
    c.drawImage(bits, 0, 0, 768, 576)
  }
  c.restore()
}
