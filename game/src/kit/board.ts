import { drawPal, pen, shirts } from './pals'
import { doors, trampoline, type Player, type Point, type State } from './types'

const milk = '#fff7df',
  white = '#fffef3',
  red = '#fa655a',
  gold = '#ffcb44',
  mint = '#53d7c1',
  blue = '#479edf',
  plum = '#b18bec'
const colors = [
  red,
  mint,
  plum,
  blue,
  gold,
  blue,
  red,
  gold,
  mint,
  '#fc85a1',
  gold,
  mint,
  plum,
  '#fc85a1',
  blue,
]
const tau = 2 * Math.PI
const dx = 10,
  dz = 8.6
type Context = CanvasRenderingContext2D

// Draw the harbour in poster coordinates. A shorter vertical tile makes room
// for the roofs and gives the walkways a gentle foreshortening.
function pens(c: Context) {
  c.lineCap = c.lineJoin = 'round'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  function paint(fill: string, line: number, stroke = pen) {
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.strokeStyle = stroke
      c.lineWidth = line
      c.stroke()
    }
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    line = 0,
    stroke = pen,
  ) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, tau)
    paint(color, line, stroke)
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
    line = 0,
    stroke = pen,
  ) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    paint(color, line, stroke)
  }
  function path(d: string, fill = '', line = 1.3, stroke = pen) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (line) {
      c.strokeStyle = stroke
      c.lineWidth = line
      c.stroke(p)
    }
  }
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    color: string,
    maxWidth: number,
  ) {
    c.font = size + 'px "Lilita One",sans-serif'
    c.fillStyle = color
    c.fillText(str, x, y, maxWidth)
  }
  function at(x: number, y: number, angle = 0, scale = 1) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(scale, scale)
  }
  function star(x: number, y: number, r: number, color: string, line = 0) {
    at(x, y, 0, r / 10)
    path('M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z', color, line)
    c.restore()
  }
  return { oval, box, path, text, at, star }
}
type Pens = ReturnType<typeof pens>

// The souvenirs on the roofs are silhouettes of actual play objects.
function souvenir(c: Context, { path, oval, box, star, at }: Pens, i: number) {
  switch (i) {
    case 0: // Fry Fight
      for (const j of [-1, 0, 1]) {
        at(j * 5, -3, j * 0.23)
        box(-2.5, -9 + 2 * Math.abs(j), 5, 16, 1, gold, 1.4)
        c.restore()
      }
      path('M-10 -3Q0 2 10 -3L8 10L-8 10Z', red, 1.6)
      star(0, 5, 4, milk)
      break
    case 1:
      path('M-11 -3 C-12 -16 12 -16 11 -3Z', gold, 1.6)
      path('M-5 -7l1 -1M1 -9l1 1M5 -6l1 -1', '', 1.5, milk)
      box(-11, 4, 22, 6, 3, gold, 1.4)
      box(-12, 0, 24, 6, 3, '#9e5546', 1.5)
      path('M-12 -2H12L9 1H5L1 4L-3 1H-11Z', mint)
      break
    case 2:
      path(
        'M-10 -1 C-13 -13 9 -15 12 -4 C15 4 4 14 -1 10 C-6 7 0 3 -5 3 Q-10 4 -10 -1Z',
        milk,
        1.6,
      )
      oval(-5, -4, 2.5, 2.5, red)
      oval(2, -6, 2.5, 2.5, gold)
      oval(6, 0, 2.5, 2.5, mint)
      path('M-12 8L1 -2Q5 -2 4 2L-10 11Z', blue)
      break
    case 3:
      path(
        'M-6 -3L-13 -8Q-10 0 -13 7L-6 3C2 13 14 6 13 -1Q4 -14 -6 -3Z',
        mint,
        1.6,
      )
      oval(8, -1, 1.5, 1.5, pen)
      path('M4 -6Q0 0 4 6M-1 -2L-5 -1L-2 2')
      break
    case 4:
      path('M-5 11L-9 -11Q-3 -8 3 -10L11 -11L7 -5L13 0Q3 0 -6 2', red, 1.6)
      path('M-6 0L-8 -10M-4 -3L-2 -5L1 -3L5 -7', '', 1.5, milk)
      break
    case 5:
      box(-10, 2, 5, 9, 1.5, pen)
      box(5, 2, 5, 9, 1.5, pen)
      path('M-12 7V0L-8 -4L-6 -10H6L8 -4L12 0V7Z', red, 1.6)
      path('M-7 -3L-5 -8H5L7 -3Z', milk)
      oval(-7, 2, 2.5, 2.5, gold, 1.3)
      oval(7, 2, 2.5, 2.5, gold, 1.3)
      break
    case 6:
      path('M0 -5V-10')
      oval(0, -11, 2.5, 2.5, gold, 1.4)
      box(-13, -1, 26, 7, 2, blue, 1.4)
      box(-10, -7, 20, 17, 4, milk, 1.5)
      box(-7, -3, 14, 8, 3, pen)
      oval(-3, 1, 1.5, 2, mint)
      oval(3, 1, 1.5, 2, mint)
      break
    case 7:
      path(
        'M-10 -4 C-16 -12 -9 -11 -7 -8 Q-1 -11 6 -8 C13 -12 15 -8 11 -5Q13 0 10 6 C14 12 10 12 7 9 Q1 11 -6 8 C-12 11 -14 10 -11 4Q-13 -1 -10 -4Z',
        milk,
        1.6,
      )
      path('M-7 -4Q-6 -6 -1 -6M2 6Q7 6 7 3', '', 2, '#f39c9a')
      break
    case 8:
      path('M0 -12C6 -12 15 9 0 9C-15 9 -6 -12 0 -12Z', white, 1.6)
      oval(-1, 1, 4, 4, gold)
      path('M-12 4Q-1 8 12 4Q8 13 -6 10Z', '#d08753')
      path('M-10 6L0 10M11 6L5 9')
      break
    case 9:
      path('M-7 0H7L0 13Z', gold, 1.5)
      path(
        'M-9 0Q-8 -10 0 -10Q10 -10 9 0C13 5 6 5 5 2Q0 7 -5 2Q-11 6 -9 0Z',
        milk,
        1.6,
      )
      oval(1, -10, 3, 3, red, 1)
      path('M-5 -3L-3 -5M3 -5L5 -2', '', 1.6, red)
      break
    case 10:
      box(-9, -3, 18, 13, 1, milk, 1.5)
      path(
        'M-12 -2L-8 -10H8L12 -2Q10 3 6 0Q2 3 0 0Q-3 3 -6 0Q-10 3 -12 -2Z',
        red,
        1.6,
      )
      path('M-5 -8L-6 -2M5 -8L6 -2', '', 2.6, milk)
      box(-6, 3, 7, 6, 1, pen)
      break
    case 11:
      path('M-12 -3L-6 -10H6L12 -3L0 11Z', blue, 1.6)
      path('M-12 -3H12M0 11L-4 -3L-2 -9M0 11L4 -3L2 -9')
      path('M-9 -4L-6 -8H-4', '', 2, milk)
      break
    case 12:
      path('M-12 -6Q0 -3 12 -6Q13 10 3 7L0 4L-3 7Q-12 10 -12 -6Z', pen, 1.5)
      path('M-9 -2Q-8 6 -3 2ZM9 -2Q8 6 3 2Z', milk, 0)
      break
    case 13:
      oval(0, 0, 10, 10, blue, 1.6)
      path('M-8 -2L-3 -8L2 -8L1 -4L5 -1L1 1L0 8L-4 3L-3 0Z', mint, 0)
      star(8, -7, 6, gold, 1.7)
      break
    case 14:
      box(-10, -11, 20, 22, 3, milk, 1.6)
      oval(0, 2, 7, 7, blue, 1.3)
      path('M-4 3A4 4 0 1 1 1 6Q-3 4 1 2', '', 1.6, milk)
      box(-7, -9, 6, 2, 1, red)
      oval(6, -8, 1, 1, pen)
  }
}

// Boardwalk kiosks sit outside the playable area. Only their matching
// welcome mats extend into the path, at the actual voting coordinates.
function kiosk(c: Context, p: Pens, i: number) {
  const { x, z, name } = doors[i],
    tint = colors[i],
    { at, box, oval, path, text } = p
  const side = Math.abs(x) === 20 ? Math.sign(x) : 0
  at(x * dx, z * dz)
  at(0, 0, (side * Math.PI) / 2)
  box(-19, -19, 38, 32, 2, '#b6754b', 1.4)
  box(-18, -19, 36, 29, 2, '#f8bc77')
  box(-16, -17, 32, 31, 2, tint, 1.2)
  for (const d of [-1, 1]) box(11 * d - 1, -16, 2, 30, 0, milk)
  path('M-6 2L0 -4L6 2M-6 9L0 3L6 9', '', 2.5, white)
  c.restore()
  if (!side) {
    box(-16, -42, 32, 28, 1, tint, 1.3)
    box(-12, -42, 24, 29, 1, milk)
    for (let y = -33; y <= -18; y += 6) box(-12, y, 24, 1, 0, '#e8b56f')
  } else {
    box(side === 1 ? 18 : -26, -13, 8, 26, 0, tint, 1)
  }
  at(side * 53, side ? 0 : -62)
  box(-30, -11, 60, 39, 4, '#10567280')
  box(-28, -14, 56, 38, 3, '#d0854c', 1.5)
  box(-27, -14, 54, 34, 2, milk)
  box(-24, -9, 48, 26, 2, '#355271', 1.2)
  for (const d of [-1, 1]) {
    box(18 * d - 4, -6, 8, 13, 1.5, '#7fd8ea')
    at(18 * d, 0)
    path('M-2 -1L1 -4M-2 3L2 -1', '', 1, milk)
    c.restore()
  }
  // Sloping candy-striped canopy with a scalloped valance.
  path('M-32 -6L-27 -17H27L32 -6V-4Q32 0 28 0H-28Q-32 0 -32 -4Z', tint, 1.5)
  for (const k of [-3, -1, 1, 3]) {
    at(k * 7, -6)
    path(
      'M-3.5 0L' +
        (-3.2 - k * 1.2) +
        ' -10H' +
        (3.2 - k * 1.2) +
        'L3.5 0V2Q0 8 -3.5 2Z',
      milk,
      0,
    )
    c.restore()
  }
  for (let k = -4; k <= 4; k++) {
    at(k * 7, -6)
    path('M-3.5 0V3Q0 8 3.5 3V0', k % 2 ? milk : tint, 1.2)
    c.restore()
  }
  // Each shop sign has the same backing so its name stays legible at sea.
  box(-36, 7, 72, 18, 4, pen, 1.4)
  text(name, 0, 16, 12.75, milk, 67)
  oval(0, -9, 16, 16, pen)
  oval(0, -10, 15, 15, milk, 1.4)
  at(0, -10, i % 2 ? 0.1 : -0.1)
  souvenir(c, p, i)
  c.restore()
  c.restore()
  c.restore()
}

function buoy(c: Context, { at, oval, path }: Pens, x: number, y: number) {
  at(x, y, -0.3)
  oval(0, 2, 8, 8, '#8d552950')
  oval(0, 0, 7, 7, red, 1)
  for (let i = 0; i < 4; i++) {
    path('M-1.7 -6.6L1.7 -6.6L.9 -2L-.9 -2Z', milk, 0)
    c.rotate(tau / 4)
  }
  oval(0, 0, 3, 3, '#ca824d', 1)
  c.restore()
}

function strand(
  c: Context,
  { at, path, oval }: Pens,
  x: number,
  y: number,
  w: number,
) {
  at(x, y)
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(w / 2, 24, w, 0)
  c.lineWidth = 1.2
  c.strokeStyle = pen
  c.stroke()
  for (let i = 1; i < 12; i++) {
    const p = i / 12
    at(w * p, p * (1 - p) * 48, Math.atan(((1 - 2 * p) * 48) / w))
    if (i % 2) path('M-5 0H5L0 9Z', colors[(i + 3) % colors.length], 1)
    else oval(0, 2, 2, 2, milk, 0.8)
    c.restore()
  }
  c.restore()
}

function pier(c: Context, p: Pens) {
  const { box, oval, path, at, text } = p
  // Broad planks broken by staggered butt joints and a few curled shavings.
  box(-182, -123, 364, 274, 5, '#0f729055')
  box(-181, -131, 362, 273, 5, '#bc7147', 2)
  let state = 1039
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  const wood = ['#ffce87', '#ffd290', '#ffd999', '#ffd18c']
  for (let i = 0; i < 24; i++) {
    const y = -130.5 + i * 11
    box(-180, y, 360, 11, 0, wood[Math.floor(random() * 4)], 0.7, '#eda768')
    const a = random() * 90
    for (let x = -180 + a; x < 180; x += 90) {
      box(x, y, 0.7, 11, 0, '#eda768')
      for (const n of [-1, 1])
        if (Math.abs(x + n * 3) < 176)
          oval(x + n * 3, y + 5, 0.8, 0.8, '#d99756')
      if (x > 135) continue
      const v = x + 7 + random() * 15
      box(v, y + 3, random() * 11 + 7, 0.85, 0.4, '#ffe3a8')
      box(v + 6, y + 6, random() * 17 + 4, 0.8, 0.4, '#f5af68')
      if (random() < 0.17) oval(v + 17, y + 7, 4, 1, '', 0.75, '#e8a35f')
    }
  }
  box(-180, -131, 360, 265, 5, '', 1.4)
  for (const d of [-1, 1]) {
    // Twin rope rails lead towards the northern games.
    for (let n = 0; n < 2; n++) {
      at(d * (126 + 17 * n), -91, 0.13 * d)
      path('M-5 7L0 1L5 7M-5 -1L0 -7L5 -1', '', 2.5, '#d08a50')
      c.restore()
    }
    at(d * 176, 0)
    for (let n = -2; n <= 2; n++) {
      box(-5, dz * n * 6.6 - 20, 10, 40, 0, '#f2ba72')
    }
    c.restore()
  }

  // Mooring posts and lifebelts, between the landing mats.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = d * 178,
        y = (i - 1.5) * 6.6 * dz
      oval(x, y + 3, 5.6, 5.6, '#ae5e43', 1)
      oval(x, y, 5.6, 5.6, '#ffdf99', 1)
      oval(x, y, 2.4, 2.4, '', 0.8, '#ba7945')
      if ((i + d) % 3 === 0) buoy(c, p, x, y)
    }
  }
  for (let j = -2; j < 2; j++) strand(c, p, j * 84, -245, 84)
  for (let i = -2; i <= 2; i++) {
    box(i * 84 - 2, -249, 4, 48, 1, '#a4654d', 1.2)
    oval(i * 84, -249, 4, 4, gold, 1.2)
  }
  doors.forEach((_, i) => kiosk(c, p, i))
  for (let i = -2; i < 2; i++) {
    strand(c, p, i * 84, 131, 84)
  }
  for (let i = -2; i <= 2; i++) {
    box(i * 84 - 4, 130, 8, 16, 2, '#ba7246', 1.1)
    oval(i * 84, 130, 4, 4, '#ffdc9c', 1.1)
    if (Math.abs(i) === 1) buoy(c, p, i * 84, 135)
  }
  for (const d of [-1, 1]) {
    at(126 * d, 78, -0.14 * d)
    path('M0 -14L14 -2H8V9H-8V-2H-14Z', '#ffedb7', 0)
    text('GAMES', 0, 17, 9, '#a65c37', 42)
    c.restore()
  }
  // A faded anchor, stencilled on the timber.
  at(-87, -45, -0.17)
  const paint = '#e99c52'
  oval(0, -17, 6, 6, '', 4, paint)
  path('M0 -10V21M-10 -5H10M-20 6Q-12 18 0 19Q12 18 20 6', '', 5, paint)
  path('M-24 13L-24 0L-11 6ZM24 13L24 0L11 6Z', paint, 0)
  for (const d of [-1, 1]) {
    p.star(32 * d, -7, 5, '#ffedbc')
    p.star(26 * d, -17, 3, '#ffedbc')
  }
  c.restore()
  // A painted compass rose is the meeting point.
  oval(0, 0, 31, 31, '', 2, '#fff0be')
  oval(0, 0, 28, 28, '', 1, '#fff0be')
  at(0, 0)
  for (let j = 0; j < 8; j++) {
    path('M-8 -11L0 -36L8 -11Z', '#ffedbc', 0)
    path('M0 -11L0 -36L8 -11Z', '#f3ae63', 0)
    c.rotate(tau / 8)
  }
  c.restore()
  // Coiled springs and a striped trampoline at its exact bounce radius.
  at(trampoline.x * dx, trampoline.z * dz)
  oval(0, 5, 23, 18, '#9d563a46')
  oval(0, 3, 22, 18, pen, 1.4)
  oval(0, 0, 22, 18, mint, 1.4)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    at(Math.cos(a) * 19, Math.sin(a) * 15, a)
    box(-2, -1.6, 4, 3, 1, white)
    c.restore()
  }
  oval(0, 0, 16, 12, '#324f78', 1.4)
  path('M-6 3L0 -2L6 3M-6 -2L0 -7L6 -2', '', 2.6, mint)
  c.restore()
  text('BOUNCE', trampoline.x * dx, trampoline.z * dz + 29, 8.5, '#a65c37', 48)
}

// Sandy spits visible beyond the kiosks. They sit on their own layer,
// leaving little channels of moving water between them and the pier.
function island(c: Context, p: Pens, x: number, y: number, flip = 1) {
  const { at, path, oval, box, star } = p
  at(x, y)
  c.scale(flip, 1)
  oval(0, 0, 78, 42, '#9aefe0')
  oval(0, 0, 70, 36, white)
  oval(0, -2, 68, 35, '#ffd785')
  oval(14, 5, 32, 10, '#e8b565')
  path('M-12 13Q-7 -8 -29 -33L-23 -36Q3 -9 -4 13Z', '#af6946', 1.4)
  path('M-16 -18L-12 -21M-11 -8L-6 -10M-8 3L-4 2', '', 1.4, pen)
  for (let i = 0; i < 7; i++) {
    at(-26, -33, (i * tau) / 7)
    path(
      'M0 0Q15 -23 37 -3Q27 -3 22 2L18 -1L17 4Q9 5 0 0Z',
      i % 2 ? '#29ae84' : '#a6df6b',
      1.2,
    )
    path('M2 -1Q12 -8 21 -6', '', 1, '#29865b')
    c.restore()
  }
  for (const j of [-1, 1]) oval(-26 + 5 * j, -30, 5.5, 5.5, '#985632', 1)
  star(26, 18, 6, red)
  at(21, -7, -0.3)
  box(-8, -14, 16, 28, 1, red, 1.1)
  for (let j = -1; j <= 1; j++) box(-7, j * 9 - 2, 14, 4, 0, milk)
  c.restore()
  for (const j of [-1, 1]) {
    oval(42, j * 12, 3, 2, '#f4bd66')
    oval(48, j * 8, 1.7, 1.7, '#f4bd66')
  }
  c.restore()
}
function sea(
  c: Context,
  p: Pens,
  t: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
) {
  const { at, path, oval, box } = p
  box(x0, y0, w, h, 0, '#44cfc8')
  for (let j = Math.floor(y0 / 19); j <= (y0 + h) / 19; j++) {
    for (let i = Math.floor(x0 / 54) - 1; i <= (x0 + w) / 54; i++) {
      const seed = 11 * i + j * 27,
        x = i * 54 + Math.sin(seed) * 19 + 6 * Math.cos(seed + t * 0.74),
        y = j * 19 + Math.sin(19 * seed + t) * 3
      if (Math.abs(x) < 164 && y > -126 && y < 130) continue
      at(x, y)
      if (seed % 5) {
        box(-8, 0, 12 + 6 * Math.sin(seed), 2.5, 2, '#28b8bf')
        box(8, -4, 6, 1.6, 1, '#86e8d8')
      } else {
        path('M-10 0q5 4 10 0q5 4 10 0', '', 1.7, '#b5f6db')
      }
      c.restore()
    }
  }
  for (const d of [-1, 1]) {
    at(d * 311 + Math.sin(t) * 5, -94 + Math.sin(0.5 * t) * 32, d * 0.4)
    path('M-19 -3L19 -3Q15 10 4 10H-7Q-15 10 -19 -3Z', milk, 1.4)
    path('M-16 2H15', '', 3, red)
    path('M-2 -5V-31L14 -5Z', gold, 1.3)
    path('M-6 -5V-27L-16 -5Z', milk, 1.3)
    path('M-21 13Q-9 16 -6 13M-3 16Q3 19 8 16', '', 1.4, white)
    c.restore()
    // Sun glints and the occasional pair of gulls.
    for (let i = 0; i < 2; i++) {
      at(
        d * (136 + 45 * Math.sin(t * 0.19)) + i * 21,
        180 + i * 15 + Math.sin(t * 2 + i) * 2,
        d * 0.3,
      )
      path('M-10 1Q-5 -6 0 1Q5 -6 10 1', '', 2.6, white)
      c.restore()
      oval(d * (156 + i * 27), 193 + 8 * i, 1.8, 1.8, white)
    }
  }
}

// Cache the painted scenery, waiting for the sign lettering to load.
// At most 2.8 megapixels, including the transparent shore.
let painting: HTMLCanvasElement | undefined
let signed = false
function scenery(c: Context) {
  const scale = 2.5
  const ready = signed || document.fonts.check('10px "Lilita One"')
  if (!painting || signed !== ready) {
    painting ??= document.createElement('canvas')
    signed = ready
    painting.width = 800 * scale
    painting.height = 560 * scale
    const layer = painting.getContext('2d')!
    layer.scale(scale, scale)
    layer.translate(400, 300)
    const p = pens(layer)
    island(layer, p, -353, 137)
    island(layer, p, 353, 137, -1)
    island(layer, p, -110, 256, -1)
    island(layer, p, 129, 253)
    pier(layer, p)
  }
  c.drawImage(painting, -400, -300, 800, 560)
}

function toys(c: Context, p: Pens, s: State, t: number) {
  const { at, path, oval, box, star } = p
  // The cannon points north, in the actual direction of flight.
  oval(1, 7, 19, 11, '#a85d374b')
  box(-15, 0, 30, 11, 3, '#b75b41', 1.5)
  for (const d of [-1, 1]) {
    oval(d * 12, 7, 6, 6, red, 1.4)
    oval(d * 12, 7, 2.3, 2.3, gold, 0.9)
  }
  at(0, 0)
  if (s.loaded)
    c.scale(1 + 0.04 * Math.cos(t * 12), 1 - 0.04 * Math.cos(t * 12))
  path('M-11 -18L-9 5Q0 12 9 5L11 -18Z', '#375989', 1.4)
  box(-12, -17, 24, 5, 1, red, 1.2)
  oval(0, -17, 12, 5, gold, 1.3)
  oval(0, -17, 8.5, 3.5, pen)
  star(0, -3, 6, gold)
  c.restore()
  const b = s.ball
  oval(b.x * dx, b.z * dz, 8, 4, '#77363550')
  at(b.x * dx, b.z * dz - 2 - b.y * 7, (b.x - b.z) * 0.75)
  oval(0, 0, 7.8, 7.8, milk, 1.4)
  for (const color of [red, gold, blue]) {
    path('M0 -2Q-5 -4 -4 -6A7 7 0 0 1 3 -6.4Q-1 -5 0 -2Z', color, 0)
    c.rotate(tau / 3)
  }
  oval(0, -2, 1.8, 1.8, milk, 0.7)
  c.restore()
}

function score(c: Context, p: Pens, s: State) {
  const { at, box, text, oval, star } = p
  at(92, -45, -0.04)
  box(-37, -27, 74, 55, 5, '#ae604a4d')
  box(-38, -30, 76, 54, 5, milk, 1.5)
  box(-35, -27, 70, 48, 3, '#26506a')
  text('TONIGHT', 0, -18, 11.5, gold, 48)
  for (const d of [-1, 1]) star(25 * d, -18, 4.5, gold)
  s.players.forEach((player, i) => {
    const y = -6 + i * 10
    oval(-28, y, 2.6, 2.6, shirts[i])
    text(player.profile.name, -4, y, 10.5, milk, 40)
    text(String(player.wins), 25, y, 10.5, gold, 14)
  })
  c.restore()
}

export function board(
  c: Context,
  t: number,
  s: State,
  me: Player,
  positions: Map<string, Point>,
) {
  const hero = positions.get(me.id) ?? me
  c.save()
  const p = pens(c),
    { at, path, box, text, oval } = p
  // See all fifteen gates on arrival. Ease in when approaching the edge
  // so thumbs and the corner HUD never cover the selected destination.
  const east = Math.min(1, Math.abs(hero.x) / 20),
    north = Math.max(0, (9 - hero.z) / 25),
    south = Math.max(0, (hero.z - 9) / 7)
  const edge = Math.min(1, Math.max(east, north, south))
  const sx = Math.max(0.95, Math.min(innerWidth / 735, innerHeight / 356))
  const scale = sx * (1 + 0.25 * edge * edge)
  const sy = Math.min(sx, innerHeight / 498)
  const scaleY = sy + (scale - sy) * edge * edge
  const w = innerWidth / scale,
    h = innerHeight / scaleY
  const x0 = hero.x * dx * 0.6 - w * 0.5,
    y0 = hero.z * dz - h * (0.58 + 0.007 * hero.z)
  c.scale(scale, scaleY)
  c.translate(-x0, -y0)
  sea(c, p, t, x0, y0, w, h)
  scenery(c)
  score(c, p, s)
  toys(c, p, s, t)
  for (const { x, z, name } of doors) {
    const count = s.players.filter((q) => q.vote === name).length
    if (!count) continue
    at(x * dx, z * dz)
    oval(0, 0, 22, 22, '#fff8bf66', 2.4, milk)
    c.beginPath()
    c.arc(0, 0, 22, -tau / 4, -tau / 4 + (tau * s.time) / 2)
    c.strokeStyle = gold
    c.lineWidth = 3.5
    c.stroke()
    c.restore()
  }
  const players = s.players
    .map((player, i) => {
      const pos = positions.get(player.id) ?? player
      const loaded = s.loaded === player.id
      const x = loaded ? 0 : pos.x * dx,
        z = loaded ? -17 : pos.z * dz
      const y = loaded ? z : z - pos.y * 5.5
      return { player, i, x, y, z, loaded, mine: player.id === me.id }
    })
    .sort((a, b) => Number(a.mine) - Number(b.mine) || a.z - b.z)
  for (const { x, z, mine, loaded } of players) {
    if (loaded) continue
    oval(x, z, 12, 4.5, '#80442b59')
    if (mine) oval(x, z, 14, 6, '', 1.7, milk)
  }
  const height = 40
  for (const { player, i, x, y, loaded } of players) {
    at(x, y, 0, ((loaded ? 0.72 : 1) * height) / 100)
    c.scale(1, scale / scaleY)
    drawPal(
      c,
      player.profile,
      i,
      s.leader === player.id,
      t,
      Math.hypot(player.vx, player.vz) > 0.15,
      !player.ground,
      player.emote,
      -Math.sin(player.angle),
    )
    c.restore()
  }
  // Friends may stand on the same tile. Keep the local sprite and tag
  // on top, then place names where they clear both the art and other tags.
  const aspect = scale / scaleY
  const labels: { left: number; right: number; cy: number }[] = []
  for (const { player, mine, x, y } of players.reverse()) {
    const str = mine ? 'YOU' : player.bot ? 'BOT' : player.profile.name
    const width = mine ? 29 : Math.min(73, str.length * 6 + 6)
    const cy = y + 15 * aspect
    let center = x
    if (!mine) {
      for (const l of labels) {
        if (Math.abs(cy - l.cy) > 15 * aspect) continue
        if (x < l.left) center = Math.min(center, l.left - width / 2 - 2)
        else if (x > l.right) center = Math.max(center, l.right + width / 2 + 2)
        else center = Infinity
      }
      if (
        Math.abs(center - x) > width / 2 - 5 ||
        players.some(
          (a) =>
            a.player !== player &&
            Math.abs(a.x - center) < width / 2 + 12 &&
            a.y > cy - 9 * aspect &&
            a.y < cy + 47 * aspect,
        )
      )
        continue
    }
    labels.push({ left: center - width / 2, right: center + width / 2, cy })
    at(center, cy)
    c.scale(1, aspect)
    const color = mine ? gold : pen
    box(-width / 2, -6, width, 13, 5, color, 1.2)
    at(x - center, 0)
    path('M-4 -5L0 -10L4 -5', color, 1.2)
    c.restore()
    text(str, 0, 1, mine ? 11.5 : 10.5, mine ? pen : milk, width - 5)
    c.restore()
  }
  c.restore()
}
