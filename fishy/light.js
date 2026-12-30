// Collects all the light there is, twenty-four lamps at most, the strongest
// first: our lantern, the stalls that glide past, a candle, an open lid,
// fireflies, lightning.
function makeLight(table, air, world) {
  const most = 24
  const light = { update, shadow, lamps: new Float32Array(most * 4), glow: new Float32Array(most * 4), count: 0, bolt: [.72, .9, 1.25, 0], before: [1, 1, 1], behind: [1, 1, 1], gone: 0, rumble: () => {} }
  let clock = 0, far = 6
  function update(seconds) {
    clock += seconds
    light.gone = world.out
    light.before = world.before
    light.behind = world.behind
    const list = [...world.lamps]
    for (const g of table.golds) list.push(g)
    if (table.candle) list.push([table.candle[0], table.candle[1] - 160, 430, light.gone * (1.1 + .1 * Math.sin(clock * 9.1) + .08 * Math.sin(clock * 23.7)), 1, .66, .32])
    for (const b of air.bits) if (b.shine > .05) list.push([b.px, b.py, 92, 1.1 * b.shine, .62, 1, .3])
    list.sort((a, b) => Math.max(b[3], b[7] || 0) * b[2] - Math.max(a[3], a[7] || 0) * a[2])
    light.count = Math.min(most, list.length)
    for (let i = 0; i < light.count; i++) {
      // The last number: how bright it is in the painting. Zero for lights that aren't in it.
      const [x, y, reach, strong, r, g, b, painted = 0] = list[i]
      light.lamps.set([x, y, reach * reach, strong], i * 4)
      light.glow.set([r, g, b, painted], i * 4)
    }
    // Far away there's a thunderstorm over the town, and in the rain it's here.
    const town = world.place === 'alley'
    if (town && clock > far + 12) {
      far = clock + 9 * Math.random()
      light.rumble(far - clock + 1.6)
    }
    const t = clock - far, sheet = town && t > 0 && t < .55 ? Math.max(0, Math.sin(t * 24)) * (1 - t / .55) * .3 : 0
    light.flash = Math.max(sheet, air.flash)
    // Keep the sky flash at full strength, with headroom for pale fur at the table.
    light.bolt[3] = Math.max(sheet, air.flash * .6)
  }
  // A shadow falls away from the light. How far, at this spot?
  function shadow(x, y) {
    let sx = 0, sy = 0
    for (let k = 0; k < light.count * 4; k += 4) {
      const dx = light.lamps[k] - x, dy = light.lamps[k + 1] - y, r = dx * dx + dy * dy, w = light.lamps[k + 3] / (1 + r / light.lamps[k + 2]) ** 2 / Math.sqrt(r + 2500)
      sx -= dx * w
      sy -= dy * w
    }
    sx += light.bolt[3]
    sy += 1.8 * light.bolt[3]
    const long = 1 + Math.hypot(sx, sy)
    return [sx / long * 60, sy / long * 30]
  }
  return light
}
