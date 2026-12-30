// One pixel of the picture is this many units wide.
const grid = 2.5
// Every picture has a name. Pictures of a place win over common ones with the
// same name, so "dish/left" is silver in the alley and bamboo on the river.
function makePen(paint) {
  const books = { common: {} }
  let place = 'alley', wanted = null
  const pen = { put, say, wide, find, has: name => books[place]?.[name] || books.common[name] || books.world?.[name] || null, add, missing: new Set(), set place(name) { place = name }, get place() { return place }, set also(name) { wanted = name } }
  // A piece comes in every size the game shows it in: v holds the pictures, w
  // and h say how big it is in units. Older sheets have just one picture.
  function add(book, file, { pieces }) {
    books[book] ??= {}
    for (const name in pieces) {
      const list = pieces[name]
      if (Array.isArray(list[0])) {
        const [, , , , , , ox, oy, w, h] = list[list.length - 1]
        books[book][name] = { w, h, ox, oy, v: list.map(([n, x, y, sw, sh, s]) => ({ sheet: file + '-' + n, x, y, w: sw, h: sh, s })) }
      } else {
        const [n, x, y, w, h, ox, oy] = list
        books[book][name] = { w, h, ox, oy, v: [{ sheet: file + '-' + n, x, y, w, h, s: 1 }] }
      }
    }
  }
  function find(name) { return books[place]?.[name] || books.common[name] || books[wanted]?.[name] || books.world?.[name] || (pen.missing.add(name), null) }
  function nearest(list, size) {
    let best = list[0], off = 9
    for (const v of list) {
      const d = Math.abs(Math.log(v.s / size))
      if (d < off) off = d, best = v
    }
    return best
  }
  // x, y is where the anchor (ax, ay) of the picture lands: 0 left or top, 1
  // right or bottom. `lean` pushes the top to one side, for swaying bodies.
  function put(name, x, y, o = {}) {
    const p = find(name)
    if (!p) return null
    const scale = o.scale ?? 1, wide = Math.abs(scale * (o.sx ?? 1)), high = Math.abs(scale * (o.sy ?? 1))
    if (!wide || !high) return p
    const v = p.v.length > 1 ? nearest(p.v, Math.sqrt(wide * high)) : p.v[0]
    const sx = wide * p.w / v.w * (o.flip ? -1 : 1) * Math.sign(scale), sy = high * p.h / v.h * Math.sign(scale * (o.sy ?? 1)), lean = -(o.lean || 0)
    const cos = Math.cos(o.turn || 0), sin = Math.sin(o.turn || 0), ax = (o.ax ?? .5) * v.w, ay = (o.ay ?? .5) * v.h
    const a = cos * sx, b = sin * sx, c = (cos * lean - sin) * sy, d = (sin * lean + cos) * sy
    paint.quad(v.sheet, v.x, v.y, v.w, v.h, a, b, c, d, x - a * ax - c * ay, y - b * ax - d * ay, o)
    return p
  }
  // Letters are drawn anew for every height, never stretched.
  const heights = Object.keys(letterArt.widths).map(Number), base = { s: 33, m: 45, l: 75 }
  const capOf = units => heights.reduce((a, b) => Math.abs(b - units / grid) < Math.abs(a - units / grid) ? b : a)
  function wide(text, size = 'm') {
    const cap = capOf(base[size]), w = letterArt.widths[cap]
    let n = 0
    for (const ch of String(text).toUpperCase()) n += w[ch] ?? w[' ']
    return n * base[size] / cap
  }
  // `align`: 0 starts at x, .5 is centred, 1 ends at x. y is the middle.
  function say(text, x, y, size = 'm', o = {}) {
    text = String(text).toUpperCase()
    const units = base[size] * Math.abs(o.scale ?? 1)
    if (units < 6) return
    const cap = capOf(units), w = letterArt.widths[cap], s = units < heights[0] * grid * .8 ? units / (cap * grid) : 1
    let total = 0
    for (const ch of text) total += w[ch] ?? w[' ']
    x -= total * grid * s * (o.align ?? .5)
    const plain = { ...o, sx: 1, sy: 1, turn: 0 }
    for (const ch of text) {
      if (w[ch] && ch !== ' ') letter(ch, cap, x - grid * s, y - (cap / 2 + 1) * grid * s + (o.wave ? Math.round(o.wave(x)) : 0), s, plain)
      x += (w[ch] ?? w[' ']) * grid * s
    }
  }
  function letter(ch, cap, x, y, s, o) {
    const p = find('letter/' + ch), v = p?.v.find(v => v.s === cap)
    if (v) paint.quad(v.sheet, v.x, v.y, v.w, v.h, grid * s, 0, 0, grid * s, x, y, o)
  }
  return pen
}
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
// Jumps past the goal and comes back: everything here is a little bouncy.
const bounce = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
const lerp = (a, b, t) => a + (b - a) * t
