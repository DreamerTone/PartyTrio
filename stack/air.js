// Everything loose: steam, dust, crumbs, sparks, rain and fireflies. Nothing in
// here changes the game, it only shows what happened.
const crumbOf = [, 'bun', 'bun', 'meat', 'meat', 'meat', 'bun', 'green', 'red', 'red', 'green', 'red', 'meat', 'bun', 'bun', 'meat', 'bun', '', '', 'meat', 'meat', 'green', 'bun', 'bun', 'red']
const splatOf = { 6: 'cheese', 7: 'lettuce', 8: 'tomato', 9: 'lettuce', 10: 'lettuce', 13: 'egg', 14: 'egg', 21: 'lettuce', 22: 'cheese', 24: 'tomato' }

function makeAir(f, place) {
  const most = 900, specks = Array.from({ length: most }, () => ({ life: 0 })), crumbs = [], stains = []
  const effects = []
  let next = 0, now = 0, thin = 1, kitchen
  const roll = (a, b) => a + Math.random() * (b - a)
  function add(x, y, vx, vy, life, more) {
    Object.assign(specks[next++ % most], { x, y, vx, vy, life, age: 0, kind: 0, w: 1, h: 1, grow: 0, pull: 0, drag: 0, r: 1, g: 1, b: 1, a: 1, glow: 0, seed: Math.random(), lit: true, wind: 0, blink: 0 }, more)
  }
  const dust = (x, y, n, power, size = 7) => {
    for (let i = 0; i < n; i++) {
      if (Math.random() > thin) continue
      const side = roll(-1, 1)
      add(x + side * size, y - roll(0, 3), side * power, -roll(.1, .5) * power, roll(.5, 1.1), { kind: 1, w: roll(.6, 1.2) * size, grow: size * 1.1, drag: 2.4, r: .98, g: .87, b: .70, a: .95, wind: .3 })
    }
  }
  const steam = (x, y, dark = 0) => add(x + roll(-8, 8), y, roll(-4, 4), -roll(16, 30), roll(.9, 1.7), { kind: 1, w: roll(4, 7), grow: 8, drag: .4, r: .95 - .62 * dark, g: .95 - .66 * dark, b: .97 - .64 * dark, a: .62 + .3 * dark, wind: 1 })
  const sparks = (x, y, n, power, r, g, b, life = .5) => {
    for (let i = 0; i < n; i++) {
      const a = roll(0, 6.283), v = roll(.35, 1) * power
      add(x, y, Math.cos(a) * v, Math.sin(a) * v - power * .25, roll(.5, 1) * life, { pull: 260, drag: 1.2, r, g, b, glow: .9, w: Math.random() < .3 ? 2 : 1, h: 1, lit: false })
    }
  }
  const ring = (x, y, size, life = .3, r = 1, g = .95, b = .8) => add(x, y, 0, 0, life, { kind: 2, w: 4, grow: size * 2 / life, r, g, b, a: .9, seed: 3, glow: .25, lit: false })
  const crumble = (kind, x, y, n, power = 90) => {
    const sort = crumbOf[kind]
    if (sort) for (let i = 0; i < n; i++) crumbs.push({ name: 'bit/' + sort + Math.floor(roll(0, 9)), x: x + roll(-12, 12), y, vx: roll(-1, 1) * power, vy: -roll(.3, 1.3) * power, age: 0 })
  }

  // Short painted sequences stay behind the food, even on a crowded counter.
  function enter(s) {
    if (s !== kitchen) {
      kitchen = s
      effects.length = 0
    }
  }

  function effect(name, x, y, frames = 6) {
    if (effects.length === 4) effects.shift()
    effects.push({ name, x, y, frames, start: now })
  }

  function behindFood() {
    for (const p of effects) {
      const age = now - p.start, frame = Math.floor(age * 12)
      if (p.name === 'halo') {
        const radius = 32 + 20 * smooth(0, .38, age)
        for (let i = 0; i < 8; i++) {
          const angle = i * Math.PI / 4 + .18 * age
          const k = Math.floor((age - (i % 2) * .085) * 10)
          if (k >= 0 && k < 4) f.put('ui/burst' + k, p.x + radius * Math.cos(angle), p.y + place.lift + radius * Math.sin(angle))
        }
      } else if (p.name === 'love') {
        const start = Math.max(50 - f.dy, p.y)
        f.put('ui/love', p.x + Math.sin(age * 10) * 3, start - age * 54, false, 0, 0, smooth(.45, .7, age))
      } else {
        f.put('ui/' + p.name + frame, p.x, p.y + place.lift)
      }
    }
  }

  function hear(s, e) {
    enter(s)
    const { type, x, y, value } = e
    switch (type) {
      case 'jump': dust(x, y, 3, 26, 4); break
      case 'land':
        // Let the dust spread out from the leading foot, clear of the tail.
        if (value > 260) effect('dust', x + 13 * s.cooks[e.id].facing, y - 11)
        break
      case 'boing': ring(x, y, 20, .25); break
      case 'stack': crumble(value, x, y, 3, 60); break
      case 'perfect':
        effect('burst', x, y - 6, 4)
        crumble(value, x, y, 2, 50)
        break
      case 'pinned': sparks(x, y, 10, 90, 1, .8, .4); break
      case 'splat':
        crumble(value, x, y, 7, 110)
        dust(x, y, 4, 30, 4)
        if (splatOf[value]) stains.push({ name: 'splat/' + splatOf[value], x, y, age: 0 })
        break
      case 'netted': ring(x, y, 16, .22); break
      case 'topple': ring(x, y, 34, .3, 1, .7, .5); break
      case 'grab': case 'catch': ring(x, y, 11, .16); break
      case 'ready': sparks(x, y, 14, 110, 1, .86, .4); ring(x, y, 24, .3, 1, .9, .5); break
      case 'burnt': for (let i = 0; i < 12; i++) steam(x, y, 1); break
      case 'fed': effect('love', 87, 280, 9); crumble(value, 80, 321, 6, 70); break
      case 'gulp': crumble(value, x, y, 4, 60); break
      case 'served':
        sparks(x, y - 40, 26, 170, 1, .84, .35, .8)
        ring(x, y - 30, 40, .35, 1, .9, .5)
        if (e.straight) effect('halo', x, y - 31, 6)
        break
      case 'chomp':
        effect('love', 111, y - s.tortoise.need - 43, 9)
        for (let k = 1; k < 9; k++) crumble([1, 4, 7, 8][k % 4], x, y - 18 * k, 4, 150)
        ring(x, y - 60, 60, .4)
        break
      case 'snort': for (let i = 0; i < 14; i++) add(x + roll(-16, 4), y - roll(90, 150), roll(60, 190), roll(-16, 16), roll(.5, 1), { kind: 1, w: roll(4, 8), grow: 13, drag: 1.6, r: .96, g: .96, b: .98, a: .7 }); break
      case 'set': effect('poof', x, y - (value === NET ? netHeight : 24)); break
      case 'clean': effect('poof', x, y - 16); break
      case 'lost': dust(x, feet, 3, 20, 5)
    }
  }

  function update(s, seconds, budget = 0) {
    enter(s)
    now += seconds
    for (let i = effects.length; i-- > 0;) {
      const p = effects[i]
      if ((now - p.start) * 12 >= p.frames) effects.splice(i, 1)
    }
    thin = 1 - .55 * smooth(1, 2, budget)
    const wind = place.wind * 150
    for (const p of specks) {
      if (p.age >= p.life) continue
      p.age += seconds
      p.vy += p.pull * seconds
      const slow = Math.exp(-p.drag * seconds)
      p.vx = p.vx * slow + wind * p.wind * seconds * 2
      p.vy *= slow
      p.x += p.vx * seconds
      p.y += p.vy * seconds
      p.w += p.grow * seconds
    }
    for (const list of [crumbs, stains]) for (let i = list.length; i-- > 0;) if ((list[i].age += seconds) > (list === crumbs ? 1.6 : 5)) list.splice(i, 1)
    for (const c of crumbs) {
      if (c.still) continue
      c.vy += 620 * seconds
      c.x += (c.vx + wind * .3) * seconds
      c.y += c.vy * seconds
      const floor = c.x > stage.edge[0] - 8 && c.x < stage.edge[1] + 8 && c.y < stage.floor + 12 ? stage.floor : feet
      if (c.y >= floor && c.vy > 0) {
        c.y = floor
        c.vy *= -.35
        c.vx *= .5
        if (Math.abs(c.vy) < 30) c.still = true
      }
    }
    // Steam is painted at the stove. Dark smoke still drifts with the wind.
    for (const g of s.grill) if (g.kind && g.ticks > 7.5 * second && Math.random() < seconds * (isBurnt(g.kind) ? 16 : 9)) steam(g.x, g.y - 34 + place.lift, isBurnt(g.kind) ? 1 : clamp((g.ticks / second - 7.5) / 3, 0, .8))
    for (const g of s.grill) if (g.x && Math.random() < seconds * 3.4) add(g.x + roll(-14, 14), g.y - 24, roll(-6, 6), -roll(16, 42), roll(.7, 1.6), { r: 1, g: roll(.45, .75), b: .15, glow: .9, drag: .3, lit: false, wind: 1 })
    // Sand in the wind, fireflies at night.
    const blow = Math.abs(place.wind)
    if (blow > .1) for (let n = blow * 150 * thin * seconds; n > Math.random(); n--) add(wind > 0 ? -f.margin - 10 : f.width - f.margin + 10, roll(120, 420), Math.sign(wind) * roll(280, 520), roll(-14, 14), 2.6, { w: Math.round(roll(2, 7)), r: 1, g: .86, b: .64, a: .75 })
    if (f.sky.lamps > .6 && Math.random() < seconds * 2.2 * f.sky.lamps) add(roll(-f.margin, f.width - f.margin), roll(250, 410), roll(-9, 9), roll(-9, 3), roll(3, 6), { r: .85, g: 1, b: .42, glow: 1, lit: false, blink: roll(1.6, 3) })
  }

  function stainsAndCrumbs() {
    for (const s of stains) f.put(s.name, s.x, s.y + 1 + place.lift, false, 0, 0, clamp(s.age - 4, 0, 1))
    for (const c of crumbs) f.put(c.name, c.x, c.y + (c.still ? place.lift : 0), false, 0, 0, clamp((c.age - 1.1) * 2, 0, 1))
  }

  function draw() {
    const { ambient, sunlight, lamps } = f.sky, tone = [0, 1, 2].map(i => Math.min(1, ambient[i] + .5 * sunlight[i] + [.16, .10, .02][i] * lamps))
    for (const p of specks) {
      const t = p.age / p.life
      if (t >= 1 || !p.life) continue
      const [r, g, b] = p.lit ? tone : [1, 1, 1], w = Math.max(1, Math.round(p.w))
      const a = p.kind === 1 ? p.a * (1 - t * t) : p.kind === 2 ? p.a * (1 - t) : p.blink ? Math.max(0, Math.sin(p.age * p.blink * 3)) * Math.min(1, 4 - 4 * t) : p.a * Math.min(1, 3 - 3 * t)
      if (p.kind) f.speck(p.kind, p.x - w / 2, p.y - w / 2, w, w, p.r * r, p.g * g, p.b * b, a, p.glow, p.seed, t)
      else f.speck(0, p.x, p.y, w, p.h, p.r * r, p.g * g, p.b * b, a, p.glow)
    }
  }
  return { hear, update, behindFood, stainsAndCrumbs, draw, sparks, dust, steam, ring }
}
