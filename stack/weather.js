// Every third day a thunderstorm crosses the desert, and on windy days dry
// bushes roll past. It changes the light and the picture, never the rules.
const stormy = (() => {
  const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  return { sky: ['191c36', '30345a', '5c5678', '9a7a80'].flatMap(rgb), haze: rgb('57546e'), ambient: [.60, .62, .76], sunlight: [.07, .07, .10], lit: rgb('77738e'), shade: rgb('302f4a') }
})()

function makeWeather(f, place, day, audio) {
  const drops = Array.from({ length: 260 }, () => ({ x: 0, y: 999, fast: 1 })), splashes = [], weeds = []
  const weather = { update, things, draw, flash: 0 }
  let next = 4, since = 9, bolt = [], thunder = null, wait = 3
  const roll = (a, b) => a + Math.random() * (b - a)
  // Where the rain is stopped: the slanted boards, the cloth, the deck.
  const roof = x => x > 160 && x < 246 ? 84 - (x - 160) * .62 : x >= 246 && x < 432 ? 34 + (x - 246) * .115 : x > 100 && x < 596 ? stage.floor - 4 : 330 + (x * 37 % 90 + 90) % 90

  function update(s, seconds, budget) {
    const wet = s.day % 3 === 0 && s.tortoise.at === 'walk' && !s.choosing && s.clock > 7 * second && s.clock < dayLength(s.day) - 9 * second
    day.storm = clamp(day.storm + (wet ? .22 : -.3) * seconds, 0, 1)
    const t = smooth(0, 1, day.storm)
    since += seconds
    if (t > .75 && (next -= seconds) <= 0) strike()
    const glow = since < .05 ? 1 : since < .1 ? .15 : since < .17 ? .75 : Math.max(0, .55 - (since - .17) * 1.7)
    day.flash = glow * t
    if (thunder && since > thunder.after) {
      audio.play('thunder', thunder.x, -13 - 5 * thunder.after, roll(.86, 1.1))
      thunder = null
    }
    if (t > 0) {
      const mix = (to, goal) => { for (let i = 0; i < to.length; i++) to[i] += (goal[i] - to[i]) * t }
      mix(day.colors, stormy.sky)
      mix(day.haze, stormy.haze)
      mix(day.ambient, stormy.ambient)
      mix(day.sunlight, stormy.sunlight)
      mix(day.cloudLit, stormy.lit)
      mix(day.cloudShade, stormy.shade)
      day.lamps += (.95 - day.lamps) * t
      day.sun[3] *= 1 - t
    }
    rain(t, seconds, budget)
    tumble(s, seconds)
  }

  // A bolt grows from the top of the sky down to the mountains.
  function strike() {
    const left = Math.random() < .5, from = left ? roll(-f.margin + 20, 140) : roll(446, Math.min(700, f.width - f.margin - 20))
    next = roll(5, 11)
    since = 0
    bolt = []
    let x = from, y = -f.rise - 6
    while (y < 176) {
      const long = Math.round(roll(3, 9)), side = Math.random() < .5 ? -1 : 1
      bolt.push([Math.round(x), Math.round(y), 2, long])
      x += side * roll(1, 5)
      y += long - 1
      if (Math.random() < .14) for (let k = 1, bx = x, by = y; k < 7; k++) bolt.push([Math.round(bx += side * 3), Math.round(by += 4), 1, 4])
    }
    thunder = { x: from, after: roll(.25, 1.1) }
  }

  function rain(t, seconds, budget) {
    const some = drops.length * t * (1 - .55 * smooth(1, 2, budget)), slant = 60 + place.wind * 330
    drops.forEach((d, i) => {
      if (d.y > d.end || d.y === 999) {
        if (i >= some) return void (d.y = 999)
        d.x = roll(-f.margin - 60, f.width - f.margin + 60)
        d.y = -f.rise - roll(4, 200)
        d.fast = roll(.8, 1.2)
        d.end = 0
      }
      d.x -= slant * d.fast * seconds
      d.y += 560 * d.fast * seconds
      d.end = closeup.on ? closeup.base - f.rise - 6 : roof(d.x)
      if (d.y > d.end && splashes.length < 60) splashes.push({ x: d.x, y: d.end, age: 0 })
    })
    for (let i = splashes.length; i-- > 0;) if ((splashes[i].age += seconds) > .16) splashes.splice(i, 1)
  }

  function tumble(s, seconds) {
    const blow = Math.abs(place.wind)
    wait -= seconds * (blow > .15 ? 1 : 0)
    if (wait <= 0 && weeds.length < 3) {
      const way = Math.sign(place.wind) || -1
      weeds.push({ x: way > 0 ? -f.margin - 30 : f.width - f.margin + 30, y: roll(0, 14), way, age: 0 })
      wait = roll(1.2, 3.6)
    }
    for (let i = weeds.length; i-- > 0;) {
      const w = weeds[i]
      w.age += seconds
      w.x += w.way * (70 + 150 * blow) * seconds
      if (w.x < -f.margin - 60 || w.x > f.width - f.margin + 60) weeds.splice(i, 1)
    }
  }

  // Drawn with the sand in front, so the bushes get the same light.
  function things() {
    for (const w of weeds) {
      const hop = Math.abs(Math.sin(w.age * 5 + w.y)) * 15, base = feet + 2 + w.y
      f.shade(w.x, base + 14, 14 - hop * .3, 3, .8)
      f.put('weed' + ((Math.floor(w.x / 5) % 16) + 16) % 16, w.x, base - hop)
    }
  }
  function draw() {
    const slant = 60 + place.wind * 330
    for (const d of drops) if (d.y < d.end && d.y > -f.rise - 12) {
      const long = 5 + Math.round(4 * d.fast), lean = slant / 560
      f.speck(0, d.x, d.y - long, 1, long, .74, .82, .96, .42)
      f.speck(0, d.x + lean * long, d.y - 2 * long, 1, long, .74, .82, .96, .26)
    }
    for (const p of splashes) {
      const k = Math.floor(p.age / .055) + 1
      f.speck(0, p.x - k, p.y - 2 + (k > 2), 1, 1, .84, .9, 1, .7)
      f.speck(0, p.x + k, p.y - 2 + (k > 2), 1, 1, .84, .9, 1, .7)
    }
    if (since < .2 && day.storm > .5) for (const [x, y, w, h] of bolt) f.speck(0, x, y, w, h, .93, .95, 1, since < .1 ? 1 : .7, 1)
  }
  return weather
}
