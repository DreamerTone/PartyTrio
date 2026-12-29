import type { Profile } from './types'

export const pen = '#172c49'
export const shirts = ['#fa655a', '#2acead', '#6e9eff']
// All art is drawn in the same little coordinate system. The origin sits
// between the feet so jumps and costume changes never move the landing spot.
export function drawPal(
  c: CanvasRenderingContext2D,
  p: Profile,
  i: number,
  crown: boolean,
  t: number,
  moving: boolean,
  air: boolean,
  emote: number,
  faceX: number,
) {
  const a = p.animal,
    h = p.hat,
    gull = !a,
    cat = a === 1,
    bear = a === 2,
    bunny = a === 3
  const fur = ['#fffef3', '#ffb35a', '#b86b45', '#fff1ef'][a],
    shade = ['#cbdee7', '#ef8846', '#914732', '#f9bfcb'][a]
  const pop = shirts[i % 3],
    milk = '#fff8de',
    gold = '#ffca43'
  const phase = t * 14 + i * 2,
    walk = moving ? Math.sin(phase) : 0,
    bounce =
      Math.abs(walk) * 4 + (emote === 3 ? Math.abs(Math.sin(7 * t)) * 10 : 0)
  const idle = Math.sin(t * 2.8 + i),
    face = faceX * 4
  const two = (fn: (s: number) => void) => {
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      fn(s)
      c.restore()
    }
  }
  c.save()
  c.strokeStyle = pen
  c.lineCap = c.lineJoin = 'round'
  const paint = (fill: string, w = 2.5) => {
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (w) {
      c.lineWidth = w
      c.stroke()
    }
  }
  const path = (d: string, fill = '', w = 2.5) => {
    const part = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(part)
    }
    if (w) {
      c.lineWidth = w
      c.stroke(part)
    }
  }
  const dot = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    line = 0,
    r = 0,
  ) => {
    c.beginPath()
    c.ellipse(x, y, w, h, r, 0, Math.PI * 2)
    paint(fill, line)
  }
  c.translate(0, -bounce)
  if (emote === 4) c.scale(Math.cos(t * 9), 1)
  c.rotate(walk * 0.045 + (emote === 2 ? Math.sin(t * 17) * 0.19 : 0))
  // Shoes, tail and a striped sailor top.
  if (cat)
    path('M12 -24 Q32 -18 30 -34 C28 -45 41 -43 40 -32 Q39 -10 13 -14Z', fur)
  two((s) => {
    dot(
      10 + walk * s * 4,
      -6 - Math.max(0, s * walk) * 7 - (air ? 5 : 0),
      8.3,
      5,
      gull ? gold : shade,
      2.5,
      walk * s * 0.35,
    )
  })
  c.scale(1 - idle * 0.009, 1 + idle * 0.016)
  path('M-15 -43 Q-27 -22 -18 -13 C-13 -6 13 -6 18 -13 Q27 -22 15 -43Z', pop)
  path('M-19 -21 Q0 -16 19 -21 L18 -17 Q0 -12 -18 -17Z', milk, 0)
  path('M-7 -33 L0 -24 L8 -33', milk, 2)
  two((s) => {
    c.translate(18, -32)
    c.rotate(
      (air ? -1.01 + Math.sin(t * 20) * 0.2 : 0) +
        walk * 0.47 * s +
        (emote === 1 && s === -1 ? -1.95 + 0.25 * Math.sin(18 * t) : 0),
    )
    path('M-2 4 Q0 14 9 17 Q17 19 15 10 Q13 -1 3 -4Z', fur)
  })
  c.translate(0, -55)
  c.rotate(0.033 * idle + 0.035 * walk)
  if (bear || bunny)
    two(() => {
      if (bear) {
        dot(23, -21, 11, 11, fur, 2.6)
        dot(23, -21, 6, 6, '#f7b280')
      } else {
        dot(19, -24, 8, 21, fur, 2.5, 0.29)
        dot(19, -25, 4, 15, '#fa91a0', 0, 0.29)
      }
    })
  path(
    cat
      ? 'M-30 -7 Q-33 -38 -25 -34 L-10 -24 Q0 -27 11 -24 L26 -34 Q33 -38 30 -6 C40 21 20 27 0 27 C-23 27 -40 19 -30 -7Z'
      : 'M-31 -3 C-29 -35 26 -39 31 -5 C39 16 24 27 0 27 C-26 27 -38 13 -31 -3Z',
    fur,
    2.9,
  )
  if (cat)
    two(() => {
      path('M19 -23 L27 -29 L27 -17Z', '#ff7778', 0)
      path('M32 0 L24 -2 M31 6 L26 5', '', 2.3)
    })
  path(
    'M-29 10 Q-23 20 -3 21 Q20 23 29 11 Q23 25 0 25 Q-24 25 -29 10',
    shade,
    0,
  )
  c.save()
  c.translate(face, 0)
  if (cat || bear)
    path('M-17 12 Q-15 -1 0 3 Q16 -1 17 12 C16 24 -16 24 -17 12Z', milk, 0)
  two((s) => {
    dot(20, 8, 5.1, 2.78, bear ? '#ff957d' : '#ff9993')
    if (Math.abs(((t + i * 0.51) % 4.4) - 2) < 0.08 || emote === 3)
      path('M9 2 Q13 -4 17 2', '', 2.8)
    else {
      dot(13, -0.6, 4.3, 6.2, pen)
      dot(12 - s * 1, -3, 1.52, 1.8, 'white')
    }
    if (gull || bear) path('M10 -11 Q12 -12 15 -12', '', 1.85)
  })
  if (gull) {
    path('M-10 8 Q-2 -1 5 4 Q17 10 7 14 Q0 19 -9 13 Q-14 11 -10 8Z', gold, 2.2)
    path('M-10 10 Q0 13 8 9', '', 1.8)
  } else {
    path('M-4 5 Q0 3 4 5 Q3 9 0 9 Q-3 9 -4 5', bunny ? '#f56579' : pen, 1.35)
    path('M-7 11 Q-4 15 0 10 Q4 15 7 11 M0 8 L0 10', '', 2)
    if (cat) two(() => path('M25 11 L35 10 M25 15 L34 18', '', 1.65))
  }
  c.restore()
  c.translate(face * 0.5, -21)
  c.rotate(0.095 + idle * 0.025)
  if (crown) {
    path('M-18 5 L-23 -14 L-9 -7 L0 -21 L10 -7 L22 -16 L18 5Z', gold)
    dot(0, -3, 3, 3, pop, 1.4)
  } else if (h === 0) {
    dot(-1, -12, 4, 3, pop, 2)
    path('M-21 3 C-21 -16 14 -19 19 2 L13 6 L-18 6Z', pop)
    path('M-8 -10 Q-13 -6 -11 1', '', 1.6)
    path(
      'M-18 3 Q4 -2 20 3 C43 9 30 14 15 11 Q-5 6 -18 8 Q-23 7 -18 3Z',
      pop,
      2.3,
    )
    dot(5, -5, 3, 3, milk)
  } else if (h === 1) {
    path('M-23 5 L-18 -10 Q-3 -17 16 -11 L23 5Z', gold)
    path('M-20 -1 Q0 -5 20 -1 L21 3 L-21 3Z', pop, 0)
    path('M-22 2 Q0 -2 22 2 L28 10 Q1 6 -27 10Z', gold, 2.2)
  } else if (h === 2) {
    dot(2, -17, 6, 6, gold, 2.4)
    path('M-20 4 Q-18 -19 5 -13 Q19 -12 21 4Z', pop)
    path('M-22 1 Q0 -4 22 1 L23 9 Q1 5 -23 9Z', pop, 2)
    for (let x = -16; x < 19; x += 6) {
      c.strokeStyle = pen
      c.beginPath()
      c.moveTo(x, 2)
      c.lineTo(x, 4)
      paint('', 1.35)
    }
  } else if (h === 3) {
    path(
      'M-25 8 Q-38 -8 -25 -6 Q-18 -3 -12 -12 Q0 -26 12 -12 Q18 -4 25 -6 Q38 -8 25 8Z',
      pen,
    )
    dot(0, -6, 6, 5, milk)
    dot(-2, -6, 1, 1, pen)
    dot(2, -6, 1, 1, pen)
    path('M-23 2 Q0 5 23 2 L24 6 L-23 6Z', gold, 0)
  } else {
    dot(0, -14, 22, 6, gold, 2.3)
    dot(0, -14, 14, 2.4, milk, 1.5)
  }
  c.restore()
}
