// A postcard is 256 by 192. Pack x / y / pressure in three printable bytes.
// A # plus a palette index starts each new stroke.
export type Dot = [number, number, number]
export type Stroke = { color: number; dots: Dot[] }
const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const colors = [
  '#241844',
  '#e13d58',
  '#fd9f14',
  '#19af88',
  '#348ced',
  '#ab54da',
  '#fff9dd',
]
const byte = (v: number, max: number) =>
  Math.round(Math.max(0, Math.min(max, v)))
export function encode(lines: Stroke[]) {
  let data = ''
  for (const { color, dots } of lines) {
    if (!dots.length) continue
    data += '#' + color
    for (const [x, y, w] of dots) {
      const v =
        (byte(x, 255) << 10) | (byte((y * 127) / 191, 127) << 3) | byte(w, 7)
      data += abc[v >> 12] + abc[(v >> 6) & 63] + abc[v & 63]
    }
  }
  return data
}
export function decode(data = '') {
  const lines: Stroke[] = []
  for (const part of data.split('#').slice(1)) {
    const color = Number(part[0]),
      dots: Dot[] = []
    if (!colors[color]) continue
    for (let i = 1; i + 2 < part.length; i += 3) {
      const v =
        (abc.indexOf(part[i]) << 12) |
        (abc.indexOf(part[i + 1]) << 6) |
        abc.indexOf(part[i + 2])
      if (v >= 0) dots.push([v >> 10, (((v >> 3) & 127) * 191) / 127, v & 7])
    }
    if (dots.length) lines.push({ color, dots })
  }
  return lines
}
function picture(prompt: string) {
  const lines: Stroke[] = []
  function line(color: number, ...coords: number[]) {
    const dots: Dot[] = []
    for (let i = 0; i < coords.length; i += 2)
      dots.push([coords[i], coords[i + 1], 3])
    lines.push({ color, dots })
  }
  function oval(color: number, x: number, y: number, w: number, h = w) {
    const xy = []
    for (let k = 0; k <= 18; k++) {
      const a = (k * Math.PI) / 9
      xy.push(x + w * Math.cos(a), y + h * Math.sin(a))
    }
    line(color, ...xy)
  }
  function face(x: number, y: number) {
    oval(0, x - 15, y, 3, 5)
    oval(0, x + 15, y, 3, 5)
    line(0, x - 8, y + 13, x - 4, y + 19, x + 4, y + 19, x + 8, y + 13)
  }
  const has = (term: string) => prompt.toLowerCase().includes(term)
  if (has('fish') || has('whale')) {
    oval(4, 120, 104, 65, 38)
    line(4, 59, 105, 25, 75, 34, 107, 25, 134, 59, 105)
    line(4, 104, 102, 81, 85, 86, 116, 104, 102)
    face(149, 98)
    if (has('whale'))
      line(4, 108, 64, 104, 45, 90, 36, 79, 44, 105, 40, 115, 28, 128, 35)
    else {
      oval(4, 198, 80, 6)
      oval(4, 209, 59, 9)
    }
  } else if (has('ice cream') || has('pizza')) {
    line(2, 72, 86, 128, 176, 180, 86, 72, 86)
    if (has('pizza')) {
      line(2, 68, 86, 67, 67, 174, 55, 185, 86)
      oval(1, 102, 90, 11)
      oval(1, 144, 84, 10)
    } else {
      oval(1, 126, 67, 52, 39)
      oval(1, 130, 22, 11)
      line(2, 102, 131, 148, 93)
    }
    face(126, has('pizza') ? 113 : 53)
  } else if (has('snail')) {
    oval(2, 102, 105, 43)
    line(
      2,
      100,
      110,
      96,
      101,
      103,
      94,
      115,
      98,
      120,
      116,
      99,
      130,
      78,
      120,
      73,
      90,
      96,
      76,
    )
    line(3, 32, 152, 145, 142, 158, 65, 194, 62, 199, 149, 32, 152)
    line(3, 160, 68, 157, 33)
    line(3, 192, 65, 195, 34)
    face(176, 33)
  } else if (has('ghost')) {
    line(
      5,
      72,
      159,
      72,
      69,
      87,
      39,
      130,
      28,
      169,
      39,
      180,
      73,
      180,
      159,
      155,
      138,
      127,
      165,
      103,
      138,
      72,
      159,
    )
    face(127, 88)
  } else if (has('crab')) {
    oval(1, 125, 109, 56, 32)
    face(125, 97)
    for (const side of [-1, 1]) {
      const x = 125 + side * 50
      line(
        1,
        x,
        105,
        x + side * 32,
        88,
        x + side * 44,
        52,
        x + side * 33,
        73,
        x + side * 18,
        48,
        x + side * 24,
        83,
        x + side * 32,
        88,
      )
      for (let n = 0; n < 3; n++)
        line(
          1,
          x,
          105 + n * 8,
          x + side * 24,
          103 + n * 14,
          x + side * 36,
          113 + n * 16,
        )
    }
  } else if (has('rocket')) {
    line(4, 91, 141, 91, 67, 128, 11, 161, 67, 161, 141, 91, 141)
    oval(4, 127, 78, 24)
    face(127, 72)
    line(1, 91, 93, 49, 156, 91, 135)
    line(1, 161, 93, 197, 156, 161, 135)
    line(2, 117, 145, 127, 185, 136, 145)
  } else if (has('cactus')) {
    line(3, 101, 169, 101, 61, 126, 24, 152, 61, 152, 169, 101, 169)
    line(3, 102, 115, 62, 107, 60, 67, 75, 65, 80, 90, 100, 93)
    line(3, 152, 123, 187, 118, 204, 80, 182, 78, 176, 105, 151, 106)
    face(127, 73)
  } else if (has('bird')) {
    oval(2, 125, 103, 56, 49)
    face(145, 84)
    line(1, 178, 99, 214, 109, 175, 116)
    line(2, 107, 107, 55, 107, 81, 132, 107, 107)
    line(1, 110, 151, 110, 170, 119, 171)
    line(1, 140, 151, 140, 170, 150, 171)
  } else if (has('frog')) {
    oval(3, 128, 110, 69, 39)
    for (const x of [94, 162]) {
      oval(3, x, 71, 24)
      oval(0, x, 68, 6, 10)
    }
    line(0, 91, 111, 127, 132, 165, 110)
  } else {
    line(
      0,
      70,
      110,
      72,
      38,
      103,
      67,
      147,
      66,
      183,
      38,
      184,
      112,
      153,
      148,
      95,
      147,
      70,
      110,
    )
    face(128, 99)
    for (const x of [-1, 1])
      for (const n of [-1, 1])
        line(0, 128 + x * 33, 111, 128 + x * 84, 111 + n * 11)
  }
  if (has('glasses')) {
    oval(5, 112, 92, 17)
    oval(5, 146, 92, 17)
  }
  if (has('hat')) line(5, 83, 53, 176, 53, 158, 53, 138, 14, 107, 15, 97, 53)
  if (has('bow'))
    line(1, 129, 134, 104, 123, 104, 149, 151, 122, 151, 149, 129, 134)
  if (has('balloon')) {
    oval(1, 211, 37, 21, 25)
    line(0, 211, 63, 209, 80, 177, 109)
  }
  if (has('sun')) oval(2, 31, 31, 21)
  if (has('star')) line(2, 32, 13, 46, 56, 10, 32, 53, 32, 21, 56, 32, 13)
  if (has('rain'))
    for (let i = 0; i < 6; i++) line(4, 40 * i + 24, 14, 40 * i + 20, 29)
  return lines
}
export function botSketch(
  prompt: string,
  prior: string,
  pass: number,
  seat: number,
  progress: number,
) {
  const from = pass ? decode(prior) : picture(prompt)
  if (!from.length)
    return encode([
      {
        color: seat,
        dots: [
          [91, 71, 3],
          [113, 46, 3],
          [150, 53, 3],
          [147, 79, 3],
          [119, 102, 3],
          [121, 124, 3],
        ],
      },
      { color: seat, dots: [[122, 145, 6]] },
    ])
  const strokes = from.map(({ color, dots }, n) => ({
    color: pass && n === seat ? 1 + ((pass + seat) % 5) : color,
    dots: dots.map(([x, y, w], k): Dot => [
      x + Math.sin(k * 0.5 + n + seat * 2) * (pass ? 6 : 1.5),
      y + Math.cos(k * 0.6 + n + pass) * (pass ? 5 : 1.2),
      w,
    ]),
  }))
  return encode(
    strokes.slice(0, Math.ceil(Math.min(1, progress * 1.16) * strokes.length)),
  )
}
