// Collects everything one frame shows. Painters' order: later covers earlier.
const world = { width: 640, height: 427 }
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

function makePicture() {
  const most = 2600, f = {
    sprites: new Float32Array(most * 16), count: 0, runs: [], air: new Float32Array(3000 * 12), airCount: 0,
    lamps: new Float32Array(24 * 4), lampColors: new Float32Array(24 * 4), lampCount: 0,
    margin: 0, rise: 0, width: 640, height: 427, time: 0, shakeX: 0, shakeY: 0, red: 0, sky: null, dx: 0, dy: 0
  }
  let run
  const row = type => {
    if (run?.type !== type) f.runs.push(run = { type, first: f.count, count: 0 })
    run.count++
    return Math.min(most - 1, f.count++) * 16
  }
  // `top` is the row of the world at the top of the screen. A wide or tall
  // screen simply sees more of the desert and the sky.
  f.begin = (width, height, top) => {
    f.width = width
    f.height = height
    f.margin = f.dx = Math.floor((width - world.width) / 2)
    f.rise = f.dy = -top
    f.count = f.airCount = f.lampCount = 0
    f.runs.length = 0
    run = null
  }
  // From here on everything sits on the glass, not in the world.
  f.onGlass = () => { f.dx = f.dy = 0 }
  f.inWorld = () => {
    f.dx = f.margin
    f.dy = f.rise
  }
  // x and y say where the picture's own anchor goes.
  f.put = (name, x, y, mirror = false, far = 0, white = 0, fade = 0) => {
    const a = atlas[name], i = row('sprite'), s = f.sprites
    if (!a) throw Error('no picture ' + name)
    const [ax, ay, w, h, ox, oy] = a
    s[i] = Math.round(x) - (mirror ? w - 1 - ox : ox) + f.dx
    s[i + 1] = Math.round(y) - oy + f.dy
    s[i + 2] = w
    s[i + 3] = h
    s[i + 4] = ax
    s[i + 5] = ay
    s[i + 6] = w
    s[i + 7] = h
    s[i + 8] = s[i + 9] = s[i + 10] = s[i + 11] = 0
    s[i + 12] = +mirror
    s[i + 13] = far
    s[i + 14] = white
    s[i + 15] = fade
    return i
  }
  // Bends what was just put down. The room around it grows by the padding.
  f.bend = (i, kind, a = 0, b = 0, wide = 0, high = 0) => {
    const s = f.sprites
    s[i] -= wide
    s[i + 1] -= high
    s[i + 2] += 2 * wide
    s[i + 3] += 2 * high
    s[i + 8] = kind
    s[i + 9] = wide || high
    s[i + 10] = a
    s[i + 11] = b
    return i
  }
  f.shade = (x, y, rx, ry, strength = 1, hard = 2) => {
    const s = f.sprites, left = Math.round(x - rx) + f.dx, top = Math.round(y - ry) + f.dy
    const w = Math.round(2 * rx), h = Math.round(2 * ry)
    if (left + w <= 0 || left >= f.width || top + h <= 0 || top >= f.height) return
    // Batch shadows across disjoint sprites. Stop at the first overlap:
    // a shadow falling on a previous object must still darken that object.
    let i
    if (run?.type === 'sprite' && f.runs.length > 1) {
      let j = run.first * 16
      for (; j < f.count * 16; j += 16) {
        if (left + w > s[j] && left < s[j] + s[j + 2] && top + h > s[j + 1] && top < s[j + 1] + s[j + 3]) break
      }
      if (j === f.count * 16) {
        i = run.first++ * 16
        s.copyWithin(i + 16, i, j)
        f.runs[f.runs.length - 2].count++
        f.count++
      }
    }
    i ??= row('shade')
    s.fill(0, i, i + 16)
    s[i] = left
    s[i + 1] = top
    s[i + 2] = w
    s[i + 3] = h
    s[i + 8] = strength
    s[i + 9] = hard
  }
  f.lamp = (x, y, radius, strength, r, g, b) => {
    if (f.lampCount >= 24 || strength <= 0) return
    const i = f.lampCount++ * 4
    f.lamps[i] = x
    f.lamps[i + 1] = y
    f.lamps[i + 2] = radius
    f.lamps[i + 3] = strength
    f.lampColors[i] = r
    f.lampColors[i + 1] = g
    f.lampColors[i + 2] = b
    f.lampColors[i + 3] = 1 / (radius * radius)
  }
  // Kind 0 is plain pixels, 1 a puff, 2 a ring.
  f.speck = (kind, x, y, w, h, r, g, b, a, glow = 0, seed = 0, age = 0) => {
    if (f.airCount >= 3000) return
    const i = f.airCount++ * 12, d = f.air
    d[i] = Math.round(x) + f.dx
    d[i + 1] = Math.round(y) + f.dy
    d[i + 2] = w
    d[i + 3] = h
    d[i + 4] = r
    d[i + 5] = g
    d[i + 6] = b
    d[i + 7] = a
    d[i + 8] = kind
    d[i + 9] = seed
    d[i + 10] = glow
    d[i + 11] = age
  }
  return f
}
