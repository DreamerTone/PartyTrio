// All the light there is. The paintings show every lamp burning quietly. Here
// is how each one burns right now, and what else shines: lightning, an open
// lid, fireflies. Everything in the shaders is compared with the painting, so a
// quiet moment looks exactly like it.
function makeLight(table, air) {
  const most = 24, extra = 12
  const light = {
    update, shadow, lamps: new Float32Array(most * 4), glow: new Float32Array(most * 4), more: new Float32Array(extra * 4), tone: new Float32Array(extra * 4),
    count: 0, also: 0, rumble: () => {}, ambient: [1, 1, 1], bolt: [.72, .9, 1.25, 0], cam: [0, 0], wind: 0, haze: [0, 0, 0], mist: 0, gone: 0
  }
  // The colour of the night when the lamps are out, and of the mist.
  const nights = {
    alley: { dark: [.19, .22, .33], haze: [.20, .22, .36], mist: .36 },
    river: { dark: [.27, .21, .28], haze: [.86, .66, .66], mist: .26 },
    catfish: { dark: [.17, .23, .28], haze: [.16, .27, .33], mist: .42 }
  }
  let clock = 0, name = '', order = [], gust = -9, next = 5, way = 1, far = 9, side = 0
  function move(to) {
    name = to
    const lamps = lampArt[name] || []
    light.count = lamps.length
    lamps.forEach(([x, y, size, r, g, b, kind], i) => {
      const reach = kind === 2 ? 620 : 90 + 5.2 * size
      light.lamps.set([x, y, reach * reach, kind === 2 ? .9 : Math.min(2.3, size / 15)], i * 4)
      light.glow.set([r, g, b, 1], i * 4)
    })
    // They go out one after another, the farthest first.
    order = lamps.map((l, i) => i).sort((a, b) => lamps[a][2] - lamps[b][2])
    order = lamps.map((_, i) => order.indexOf(i) / lamps.length)
  }
  function update(seconds, place, dark) {
    if (place !== name) move(place)
    if (!lampArt[name]) return
    clock += seconds
    light.gone = clamp(light.gone + seconds * (dark ? .75 : -1.2), 0, 1)
    // Every now and then a gust of wind runs through the picture.
    const rough = Math.max(0, table.rainy - 1)
    if (clock > next) {
      gust = clock
      way = Math.random() < .7 ? 1 : -1
      next = clock + (rough ? 3 : 7) + 6 * Math.random()
    }
    const blow = x => {
      const t = (clock - gust) - (way > 0 ? x : 1536 - x) / 1150 - .15
      return t < -.4 || t > 1.6 ? 0 : Math.exp(-t * t * 22) - .42 * Math.exp(-(t - .55) * (t - .55) * 16)
    }
    const windy = clamp((clock - gust) / .3, 0, 1) * clamp(2.1 - (clock - gust), 0, 1)
    light.wind = rough * .5 + .75 * windy
    lampArt[name].forEach(([x, , size, , , , kind], i) => {
      const b = i * 2.4
      let burn = 1 + .09 * Math.sin(clock * 2.3 + b) + .06 * Math.sin(clock * 5.9 + b * 2) + .05 * Math.sin(clock * 11.3 + b * 3) - .62 * blow(x)
      if (kind === 2) burn = 1 + .05 * Math.sin(clock * .5)
      // Before a lamp goes out it struggles.
      const out = clamp((light.gone * 1.35 - order[i]) / .3, 0, 1)
      if (kind === 1) burn = lerp(burn, .72 + 1.6 * (burn - 1), light.gone)
      else if (kind === 2) burn *= 1 - .75 * light.gone
      else if (out > 0) burn *= out < .55 ? (Math.sin(clock * 47 + b) > -.2 ? 1 : .3) : (1 - out) / .45
      light.glow[i * 4 + 3] = Math.max(0, burn)
    })
    const night = nights[name], calm = 1 + .025 * Math.sin(clock * .43) + .02 * Math.sin(clock * .9 + 2), g = smooth(light.gone)
    light.ambient = night.dark.map(v => lerp(calm, v, g))
    light.haze = night.haze
    light.mist = night.mist * (1 + .5 * rough)
    // Far away there's a thunderstorm in the alley, and in the rain it's here.
    if (name === 'alley' && clock > far + 12) {
      far = clock + 9 * Math.random()
      light.rumble(far - clock + 1.6)
    }
    const t = clock - far, sheet = name === 'alley' && t > 0 && t < .55 ? Math.max(0, Math.sin(t * 24)) * (1 - t / .55) * .3 : 0
    light.bolt[3] = Math.max(sheet, air.flash * .95)
    more()
    side += ((table.leaning || 0) - side) * Math.min(1, seconds * 1.6)
    light.cam = [13 * Math.sin(clock * .27) + 11 * side, 5 * Math.sin(clock * .37 + 1)]
  }
  function more() {
    let n = 0
    const add = (x, y, reach, strong, r, g, b) => {
      if (n === extra || strong < .02) return
      light.more.set([x, y, reach * reach, strong], n * 4)
      light.tone.set([r, g, b, 1], n++ * 4)
    }
    for (const g of table.golds) add(...g)
    // Somebody lit a candle.
    if (table.candle) add(table.candle[0], table.candle[1] - 160, 430, light.gone * (1.5 + .1 * Math.sin(clock * 9.1) + .08 * Math.sin(clock * 23.7)), 1, .66, .32)
    for (const b of air.bits) if (b.shine > .05) add(b.px, b.py, 92, 1.1 * b.shine, .62, 1, .3)
    light.also = n
  }
  // A shadow falls away from the light. How far, at this spot?
  function shadow(x, y) {
    let sx = 0, sy = 0
    for (let i = 0; i < light.count + light.also; i++) {
      const from = i < light.count ? light.lamps : light.more, k = (i < light.count ? i : i - light.count) * 4
      const dx = from[k] - x, dy = from[k + 1] - y, r = dx * dx + dy * dy, w = from[k + 3] / (1 + r / from[k + 2]) ** 2 * (i < light.count ? light.glow[k + 3] : 1) / Math.sqrt(r + 2500)
      sx -= dx * w
      sy -= dy * w
    }
    sx += light.bolt[3]
    sy += 1.8 * light.bolt[3]
    const long = 1 + Math.hypot(sx, sy)
    return [sx / long * 34, sy / long * 20]
  }
  return light
}
