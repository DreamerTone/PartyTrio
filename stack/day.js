// The colours of one day. 0 sunrise, 1 morning, 2 midday, 3 golden hour,
// 4 dusk, 5 night, and 6 is the next sunrise. Sky from top to horizon.
const hours = [
  { sky: ['405c96', '7e8cb8', 'f4b096', 'ffd6a0'], haze: 'ecb4a8', ambient: [.82, .74, .84], sunlight: [.42, .28, .17], lit: 'ffd6b4', shade: 'aa8caa', sun: [612, 214], moon: 0, stars: .12, lamps: .5 },
  { sky: ['2496ac', '48aebc', '96d2cc', 'dcead0'], haze: 'aed0d0', ambient: [.88, .90, .94], sunlight: [.24, .20, .11], lit: 'fffaec', shade: 'd0ccd6', sun: [560, 60], moon: 0, stars: 0, lamps: 0 },
  { sky: ['158c98', '28a2a8', '62bfba', 'b8dfcc'], haze: '9cc6ca', ambient: [.91, .91, .93], sunlight: [.22, .19, .11], lit: 'fff8e6', shade: 'c8c6d0', sun: [250, -70], moon: 0, stars: 0, lamps: 0 },
  { sky: ['3a5c96', '9a749e', 'f69a6c', 'ffd270'], haze: 'f6a47a', ambient: [.84, .68, .68], sunlight: [.54, .31, .06], lit: 'ffc682', shade: 'b87084', sun: [52, 176], moon: 0, stars: 0, lamps: .45 },
  { sky: ['22245e', '58367e', 'c65274', 'ff965c'], haze: '965078', ambient: [.56, .43, .61], sunlight: [.30, .12, .10], lit: 'ec7678', shade: '58346c', sun: [40, 262], moon: 0, stars: .4, lamps: .92 },
  { sky: ['0a0c26', '101840', '1e2e5e', '3a4e7e'], haze: '222e60', ambient: [.30, .35, .60], sunlight: [.13, .18, .32], lit: '4c5e92', shade: '1c2450', sun: [0, 400], moon: 1, stars: 1, lamps: 1 }
].map(h => {
  const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  return { ...h, sky: h.sky.flatMap(rgb), haze: rgb(h.haze), lit: rgb(h.lit), shade: rgb(h.shade) }
})

function makeDay() {
  const day = {
    hour: 1, colors: new Float32Array(12), haze: new Float32Array(3), ambient: new Float32Array(3), sunlight: new Float32Array(3),
    cloudLit: new Float32Array(3), cloudShade: new Float32Array(3), sun: new Float32Array(4), moon: new Float32Array([500, 34, 14, 0]),
    stars: 0, lamps: 0, storm: 0, flash: 0, update
  }
  function goal(s) {
    const g = s.tortoise, age = (s.tick - g.since) / second
    if (g.at === 'stop' || g.at === 'hungry') return 5
    if (g.at === 'happy' || g.at === 'cross') return 5 + .8 * smooth(1.6, 4, age)
    if (s.choosing) return s.day === 1 ? 1 : 6 + smooth(0, 5, (s.tick - s.since) / second)
    // Let the last diners see dusk and the lamps before the supper curtain.
    if (s.seated >= quota(s) && game.phase === 'play') {
      const age = (s.tick - Math.max(...s.guests.map(o => o.seen))) / second
      return 3.3 + 1.7 * smooth(0, 7, age)
    }
    const t = s.clock / dayLength(s.day)
    return t < .3 ? 1 + t / .3 : t < .62 ? 2 : Math.min(3.3, 2 + (t - .62) / .34)
  }
  function update(s, seconds) {
    // Time only runs forward. For a new game one whole night rushes past.
    let want = goal(s)
    while (want < day.hour - .5) want += 6
    if (want > day.hour + 5.4) want = day.hour
    const ahead = want - day.hour
    day.hour += clamp(ahead, 0, (ahead > 1.8 ? 3.4 : 1.6) * seconds)
    if (day.hour >= 6) day.hour -= 6
    paint(day.hour)
  }
  function paint(hour) {
    const a = hours[Math.floor(hour) % 6], b = hours[(Math.floor(hour) + 1) % 6], t = smooth(0, 1, hour % 1)
    const mix = (to, from, next) => { for (let i = 0; i < to.length; i++) to[i] = from[i] * (1 - t) + next[i] * t }
    mix(day.colors, a.sky, b.sky)
    mix(day.haze, a.haze, b.haze)
    mix(day.ambient, a.ambient, b.ambient)
    mix(day.sunlight, a.sunlight, b.sunlight)
    mix(day.cloudLit, a.lit, b.lit)
    mix(day.cloudShade, a.shade, b.shade)
    day.stars = a.stars * (1 - t) + b.stars * t
    day.lamps = a.lamps * (1 - t) + b.lamps * t
    // The sun climbs on the right and goes down on the left, where the tortoise is heading.
    const up = hour < 4.9
    day.sun[0] = hour >= 5 ? 660 : a.sun[0] * (1 - t) + b.sun[0] * t
    day.sun[1] = hour >= 5 ? 300 - 86 * t : hour >= 4 ? a.sun[1] + 60 * t : a.sun[1] * (1 - t) + b.sun[1] * t
    day.sun[2] = 15
    day.sun[3] = up ? 1 : hour >= 5.4 ? smooth(5.4, 6, hour) : 0
    day.moon[3] = smooth(4.35, 5, hour) * (1 - smooth(5.1, 5.7, hour))
    day.moon[1] = 34 + 26 * (1 - smooth(4.35, 5, hour)) + 20 * smooth(5.1, 5.9, hour)
  }
  day.paint = paint
  paint(1)
  return day
}
