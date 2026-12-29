import { drawPal, pen } from './pals'
import type { Profile } from './types'

const milk = '#fff9e9',
  coral = '#fa655a',
  gold = '#ffcb44',
  aqua = '#53d7c1'
export function seaside(c: CanvasRenderingContext2D, p: Profile, t: number) {
  const W = innerWidth,
    H = innerHeight,
    portrait = W < H
  const horizon = H * (portrait ? 0.255 : 0.51)
  const shore = H * (portrait ? 0.385 : 0.77)
  const mid = W * (portrait ? 0.5 : 0.714)
  const u = Math.min(W / (portrait ? 690 : 1380), H / (portrait ? 1340 : 780))
  const left = -mid / u,
    right = (W - mid) / u
  const y = (horizon - shore) / u,
    top = -shore / u
  const bottom = (H - shore) / u
  c.save()
  c.translate(mid, shore)
  c.scale(u, u)
  c.lineJoin = c.lineCap = 'round'
  const line = (path: Path2D, color: string, width = 0, stroke = pen) => {
    if (color) {
      c.fillStyle = color
      c.fill(path)
    }
    if (width) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(path)
    }
  }
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    r = 0,
    width = 0,
  ) => {
    const path = new Path2D()
    path.roundRect(x, y, w, h, r)
    line(path, fill, width)
  }
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    width = 0,
    stroke = pen,
    start = 0,
    end = 2 * Math.PI,
  ) => {
    const path = new Path2D()
    path.ellipse(x, y, w, h, 0, start, end)
    line(path, fill, width, stroke)
  }
  const d = (path: string, fill = '', w = 0, s = pen) =>
    line(new Path2D(path), fill, w, s)
  const sky = c.createLinearGradient(0, top, 0, y)
  sky.addColorStop(0, '#7edcfa')
  sky.addColorStop(0.76, '#ffedbb')
  sky.addColorStop(1, '#ffce92')
  c.fillStyle = sky
  c.fillRect(left, top, right - left, -top)
  const sunY = y - 132
  oval(175, sunY, 104, 104, '#ffefac')
  oval(175, sunY, 91, 91, '#ffca49')
  for (let n = 0; n < 18; n++) {
    c.save()
    c.translate(175, sunY)
    c.rotate(n * 0.349)
    rect(-3, -124, 6, 12, '#fff7c5', 3)
    c.restore()
  }
  // Low, scalloped clouds.
  for (const [x, z, k] of [
    [left + 82, top + 96, 1.3],
    [-380, y - 171, 1.25],
    [-107, y - 242, 0.88],
    [300, y - 90, 1.3],
    [right - 20, top + 72, 1.22],
    [left + 70, y - 84, 1.2],
  ]) {
    c.save()
    c.translate(x + 11 * Math.sin(t * 0.16 + k * 7), z)
    c.scale(k, k)
    d(
      'M-99 0 Q-100 -12 -74 -16 Q-76 -36 -40 -34 C-37 -79 34 -77 38 -37 Q71 -42 76 -15 Q106 -16 111 0Z',
      milk,
    )
    rect(-80, 7, 54, 6, milk, 3)
    rect(74, 10, 64, 6, milk, 3)
    c.restore()
  }
  for (let n = 0; n < 4; n++) {
    c.save()
    c.translate(
      89 + n * 39 + 12 * Math.sin(t * 0.42 + n),
      y - 193 + (n % 3) * 20,
    )
    c.rotate(-0.32 + n * 0.16)
    const wing = 7 + Math.sin(4 * t + n * 2) * 4
    d('M-14 0 Q-6 ' + -wing + ' 0 2 Q6 ' + -wing + ' 14 0', '', 3.25, '#374862')
    c.restore()
  }
  // A distant fairground on a breakwater.
  c.save()
  c.translate(-278, y - 104)
  const rim = '#e78274'
  for (const k of [-1, 1]) d('M0 0L' + k * 40 + ' 108', '', 10, rim)
  for (const r of [79, 69, 34]) oval(0, 0, r, r, '', 4, rim)
  for (let n = 0; n < 12; n++) {
    const a = (n * Math.PI) / 6 + t * 0.08,
      x = 79 * Math.cos(a),
      z = 79 * Math.sin(a)
    d('M0 0L' + x + ' ' + z, '', 2, rim)
    rect(x - 11, z - 3, 22, 16, n % 2 ? '#ff9e5f' : '#ed7364', 6)
    rect(x - 13, z - 3, 26, 5, milk, 2)
  }
  oval(0, 0, 12, 12, gold, 3, rim)
  c.restore()
  for (let n = 0; n < 17; n++) {
    const x = left + 55 * n,
      h = 25 + Math.sin(n * 17) * 14
    if (x > -174) break
    rect(x, y - h, 55, h, '#f5b788')
    d('M' + x + ' ' + (y - h) + 'l28 -19 27 19Z', '#e68e7a')
    for (let j = 0; j < 3; j++)
      rect(x + 9 + j * 14, y - h + 7, 7, 11, '#ffedd0', 2)
  }
  rect(left, y, right - left, -y + 80, '#33bdc7')
  rect(left, y, right - left, 7, milk)
  rect(left, y + 7, right - left, 15, '#8ce1d8')
  for (let n = 0; n < 93; n++) {
    const x =
      left + ((right - left) * ((n * 71) % 93)) / 93 + Math.sin(t + 4 * n) * 6
    const z = y + 27 + ((n * 37) % Math.round(-y - 16))
    rect(x, z, 12 + (n % 8) * 5, 3 + (n % 3), n % 3 ? '#71dcd4' : '#fcf9d4', 3)
  }
  for (const [x, z, k] of [
    [right - 82, y + 60, 1],
    [left + 104, y + 97, 1.24],
    [-276, y + 64, 0.72],
  ]) {
    c.save()
    c.translate(x, z + Math.sin(t * 2 + k) * 4)
    c.scale(k, k)
    c.rotate(0.04 * Math.cos(t * 2))
    d('M-39 -10L42 -10L26 7H-24Z', '#ea6559', 3)
    d('M0 -14V-89', '', 4)
    d('M-5 -84L-32 -18L-5 -18Z M5 -74 L34 -18H5Z', milk, 2.6)
    d('M0 -89L19 -82L0 -76Z', gold, 2)
    rect(-38, 6, 78, 5, milk, 2.5)
    c.restore()
  }
  // Plank seams and moorings.
  rect(left, 0, right - left, bottom + 5, '#f6b773')
  for (let i = 0, z = 0; z < bottom; i++, z += 31 + i * 6) {
    rect(left, z, right - left, 5, '#cc8050')
    rect(left, z + 5, right - left, 5, '#ffda94')
    for (let x = left + (i % 2) * 192; x < right; x += 427) {
      rect(x, z + 4, 4, 27 + (i + 1) * 6, '#cc8050')
      for (const j of [-1, 1]) oval(x + j * 11, z + 19, 3, 3, '#c78755')
      rect(x + 62, z + 19, 70, 4, '#ffd18a', 2)
      rect(x + 194, z + 27, 102, 3, '#e39a5c', 1)
    }
  }
  for (const x of [left + 36, -350, 337, right + 62]) {
    rect(x - 20, -96, 40, 130, '#ca724c', 8, 4)
    rect(x - 16, -94, 10, 124, '#f79c63', 4)
    oval(x, -96, 20, 9, '#ffcd82', 4)
    for (let j = 0; j < 3; j++) rect(x - 26, -81 + j * 9, 52, 11, milk, 6, 3)
  }
  c.save()
  c.translate(337, -18)
  c.rotate(0.32)
  oval(0, 0, 42, 42, '', 26, pen)
  oval(0, 0, 42, 42, '', 18, milk)
  for (let n = 0; n < 4; n++)
    oval(0, 0, 42, 42, '', 18, coral, n * 1.57 - 0.19, n * 1.57 + 0.19)
  c.restore()
  // Pennants hanging above the pier.
  const sag = (x: number) => top + 32 + 44 * Math.cos(x / 187)
  for (let x = left - 10; x < right; x += 8)
    d('M' + x + ' ' + sag(x) + 'L' + (x + 8) + ' ' + sag(x + 8), '', 4)
  for (let x = 0; x < right - left + 90; x += 70) {
    const X = right - x - 32
    c.save()
    c.translate(X, sag(X))
    c.rotate(-0.24 * Math.sin(X / 187) + 0.085 * Math.sin(t * 1.9 + X))
    d('M-23 0 H23 L2 51Z', [milk, coral, gold, aqua][(x / 70) % 4], 3)
    c.restore()
  }
  const friends = [1, 3, 2, 0].filter((a) => a !== p.animal)
  for (const [i, x, z, k] of [
    [1, -197, 29, 2.25],
    [2, 197, 28, 2.21],
    [0, 0, 90, 3.48],
  ]) {
    oval(x, z, 27 * k, 4 * k, '#b16448ae')
    c.save()
    c.translate(x, z)
    c.scale(k, k)
    drawPal(
      c,
      i ? { name: '', animal: friends[i - 1], hat: i } : p,
      i,
      false,
      t,
      false,
      false,
      t % 6 > 4 && i === 1 ? 1 : 0,
      i === 1 ? 0.9 : i === 2 ? -0.9 : Math.sin(t * 0.9) * 0.39,
    )
    c.restore()
  }
  c.translate(0, -288 + Math.sin(3 * t) * 4)
  d(
    'M-49 -18 H49 Q67 -18 67 0 Q67 18 49 18 H9 L0 29 L-9 18 H-49 Q-67 18 -67 0 Q-67 -18 -49 -18Z',
    pen,
  )
  c.fillStyle = milk
  c.font = '24px "Lilita One",sans-serif'
  c.textAlign = 'center'
  c.fillText('YOU', 0, 8)
  c.restore()
}
