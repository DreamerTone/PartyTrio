// Every picture has a name. Pictures of a place win over common ones with the
// same name, so "dish/left" is silver in the alley and bamboo on the river.
function makePen(paint) {
  const books = { common: {} }
  let place = 'alley', wanted = null
  const pen = { put, say, wide, find, add, missing: new Set(), set place(name) { place = name }, get place() { return place }, set also(name) { wanted = name } }
  function add(book, file, { pieces }) {
    books[book] ??= {}
    for (const name in pieces) {
      const [n, x, y, w, h, ox, oy] = pieces[name]
      books[book][name] = { sheet: file + '-' + n, x, y, w, h, ox, oy }
    }
  }
  function find(name) { return books[place]?.[name] || books.common[name] || books[wanted]?.[name] || (pen.missing.add(name), null) }
  // x, y is where the anchor (ax, ay) of the picture lands: 0 left or top, 1
  // right or bottom. `lean` pushes the top to one side, for swaying bodies.
  function put(name, x, y, o = {}) {
    const p = find(name)
    if (!p) return null
    const scale = o.scale ?? 1, sx = scale * (o.sx ?? 1) * (o.flip ? -1 : 1), sy = scale * (o.sy ?? 1), lean = -(o.lean || 0)
    const cos = Math.cos(o.turn || 0), sin = Math.sin(o.turn || 0), ax = (o.ax ?? .5) * p.w, ay = (o.ay ?? .5) * p.h
    const a = cos * sx, b = sin * sx, c = (cos * lean - sin) * sy, d = (sin * lean + cos) * sy
    paint.quad(p.sheet, p.x, p.y, p.w, p.h, a, b, c, d, x - a * ax - c * ay, y - b * ax - d * ay, o)
    return p
  }
  function wide(text, size = 'm') {
    const { widths } = letterArt, w = widths[size]
    let n = 0
    for (const ch of String(text).toUpperCase()) n += w[ch] ?? w[' ']
    return n
  }
  // `align`: 0 starts at x, .5 is centred, 1 ends at x. y is the middle.
  function say(text, x, y, size = 'm', o = {}) {
    text = String(text).toUpperCase()
    const scale = o.scale ?? 1, w = letterArt.widths[size]
    x -= wide(text, size) * scale * (o.align ?? .5)
    for (const ch of text) {
      const step = (w[ch] ?? w[' ']) * scale
      if (w[ch] && ch !== ' ') put('letter/' + size + '/' + ch, x - 3 * scale, y + (o.wave ? Math.round(o.wave(x)) : 0), { ...o, scale, ax: 0, ay: .5 })
      x += step
    }
  }
  return pen
}
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
// Jumps past the goal and comes back: everything here is a little bouncy.
const bounce = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
const lerp = (a, b, t) => a + (b - a) * t
