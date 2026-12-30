// The night market the boat glides through. Nothing here is a painting:
// houses and stalls come by, no two rides are the same, cats walk along the
// quay, boats pass, the water mirrors it all, and every lamp gives light.
const rail = 505
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const scenes = {
  // The canal through the rainy town.
  alley: {
    sky: ['#1f2647', '#27345b', '#30436e', '#3b5480'].map(rgb), deep: ['#22355a', '#1d2c4e', '#182341'].map(rgb), bright: rgb('#c9d4ee'), stars: 0, streaks: 1,
    before: [.86, .82, .9], dark: [.2, .22, .34], haze: rgb('#2b3b64'), speed: 34, shore: 292, hook: 508, rain: 1, far: 'far/town', quay: rgb('#1b2145'), edge: rgb('#344270'), front: rgb('#12152e')
  },
  // The lotus river at blue hour.
  river: {
    sky: ['#29365f', '#3e427b', '#7a5c8c', '#dd9a92'].map(rgb), deep: ['#5d4f86', '#423f78', '#2b3463'].map(rgb), bright: rgb('#ffd9b8'), stars: .5, streaks: 1,
    before: [.9, .82, .9], dark: [.24, .2, .32], haze: rgb('#5d5a8c'), speed: 26, green: [90, 260], reeds: .12, shore: 300, hook: 508, rain: 0, far: 'far/hills', land: true, floats: .34, willow: [260, 700]
  },
  // The wide lake under the moon, where he lives.
  catfish: {
    sky: ['#1a2044', '#21264a', '#2c3c68', '#3a5680'].map(rgb), deep: ['#20506c', '#1b3f5f', '#16304f'].map(rgb), bright: rgb('#7fa9c9'), stars: 1, streaks: .8,
    before: [.8, .84, .92], dark: [.18, .24, .32], haze: rgb('#27456a'), speed: 20, green: [160, 420], reeds: .55, shore: 352, hook: 330, rain: 0, far: 'far/reeds', moon: [300, 178, 92, 1]
  }
}
const stalls = ['noodles', 'fish', 'lanterns', 'tea', 'fruit', 'masks']

function makeWorld(pen, paint, game, table) {
  const world = { update, back, front, lamps: [], place: '', under: 0, out: 0, rock: 0, swing: 0, hook: 1010, lantern: [1010, 200], gust: 0, before: [1, 1, 1], behind: [1, 1, 1], flash: 0 }
  let shore = 292, clock = 0, gone = 0, scene = scenes.alley, seed = 1, L = 0, R = 1536, T = 0, B = 1024
  let rear = [], bank = [], green = [], folk = [], swim = [], drops = [], rings = [], tunnel = null, nextFolk = 0, nextSwim = 2, nextRaid = 26, spin = 0, wind = 0, blow = -9, lit = 1
  const chance = () => (seed = seed * 48271 % 2147483647) / 2147483647, any = (a, b) => a + (b - a) * chance(), one = list => list[Math.floor(chance() * list.length)]
  const has = name => !!pen.has(name), far = .3, mid = .62

  function enter(place) {
    world.place = place
    scene = scenes[place]
    seed = 1 + Math.floor(Math.random() * 1e6)
    rear = []
    bank = []
    green = []
    folk = []
    swim = []
    tunnel = null
    gone = 0
    fill()
    grow()
    for (let i = 0; i < 5; i++) stroll(any(L, R) + gone * mid)
  }
  // New houses and stalls join on the right before anybody can see them.
  function fill() {
    const next = (list, share, make) => {
      let end = list.length ? list[list.length - 1].x + list[list.length - 1].w : L - 260
      while (end - gone * share < R + 300) {
        const o = make(end)
        list.push(o)
        end = o.x + o.w
      }
      while (list.length && list[0].x + list[0].w - gone * share < L - 300) list.shift()
    }
    if (scene.land) next(bank, mid, end => {
      const last = bank.slice(-3).map(o => o.name), name = one(['temple', 'gate', 'hut', 'stone', 'pines/0', 'pines/1', 'pines/2', 'pines/0', 'pines/1'].map(n => 'river/' + n).filter(n => !last.includes(n) && has(n)) || []) || 'river/none', p = pen.has(name)
      return { name, x: end + any(40, 300), w: p ? p.w : 200, h: p ? p.h : 60, lamp: { 'river/temple': [0, -70, 260, .7], 'river/hut': [0, -50, 150, .5], 'river/stone': [0, -60, 150, .6] }[name], seed: chance() * 99 }
    })
    if (scene.quay) {
      next(rear, far, end => {
        const n = Math.floor(chance() * 6), p = pen.has('house/' + n)
        return { name: 'house/' + n, x: end + any(-30, 40), w: p ? p.w : 240, y: shore - 26 - any(0, 16), seed: chance() * 99 }
      })
      next(bank, mid, end => {
        const bridge = bank.length > 2 && chance() < .16 && has('bridge') && !bank.slice(-4).some(o => o.name === 'bridge')
        const name = bridge ? 'bridge' : 'stall/' + one(stalls.filter(s => !bank.slice(-3).some(o => o.name === 'stall/' + s))), p = pen.has(name)
        return { name, x: end + (bridge ? 40 : any(50, 230)), w: p ? p.w : 200, h: p ? p.h : 120, bridge, seed: chance() * 99 }
      })
    }
  }
  // Lotus and reeds grow in the water. What's nearer passes faster.
  function grow() {
    if (!scene.green) return
    let end = green.length ? green[green.length - 1].at : L - 200
    while (end - gone < R + 1600) {
      end += any(...scene.green)
      const y = shore + 18 + (rail - 40 - shore) * chance() ** 1.3, share = .5 + .9 * (y - shore) / (rail - shore), reeds = chance() < scene.reeds, glow = !reeds && chance() < (scene.floats || 0) && has('float')
      green.push({ at: end, y, share, x: end * share + (1 - share) * gone * 0, glow, name: glow ? 'float' : reeds ? 'reed/' + Math.floor(chance() * 3) : 'pads/' + Math.floor(chance() * 3), bloom: !glow && !reeds && chance() < .6 ? 'lotus/' + Math.floor(chance() * 3) : '', dx: any(-20, 20), seed: chance() * 9 })
    }
    while (green.length && green[0].at - gone < L - 1700) green.shift()
  }
  const kinds = ['red', 'old', 'child', 'monger', 'lady', 'friends']
  function stroll(x) {
    const who = one(kinds)
    if (!scene.quay && !scene.land || !has('folk/' + who + '/0')) return
    folk.push({ who, x, v: (chance() < .5 ? -1 : 1) * any(20, 38) * (who === 'old' ? .6 : 1), step: any(0, 9), stay: 0, bob: 0 })
  }

  function update(seconds, glass, place, s, playing) {
    [L, T] = glass
    R = L + glass[2]
    B = T + glass[3]
    scene = scenes[place]
    // On a wide screen the banner hangs lower, so the bank moves down too.
    shore = Math.max(scene.shore, T + scene.shore - 66)
    if (place !== world.place) enter(place)
    clock += seconds
    const news = playing ? newsNow(s) : 0, dark = news === DARK && s.phase !== TALLY && s.phase !== REVEAL
    // Choppy water makes everybody hiccup.
    world.rock += ((news === HICCUPS ? 1 : 0) - world.rock) * Math.min(1, seconds * 1.2)
    if (clock > blow + 9) blow = clock + any(0, 5)
    const t = clock - blow
    wind = (t > 0 && t < 2.6 ? Math.sin(t / 2.6 * Math.PI) ** 2 : 0) + Math.max(0, table.rainy - 1) * .5
    world.gust = wind
    // The lantern hangs on a rope and swings with the boat.
    const push = .5 * Math.sin(clock * 1.05) * (.2 + .9 * world.rock) + .34 * wind * (1 + .25 * Math.sin(clock * 5.3))
    spin += ((push - world.swing) * 9 - spin * .7) * seconds
    world.swing += spin * seconds
    // On the title it hangs beside the sign, at the table between the two cats on the left.
    world.hook += ((playing ? scene.hook : 1010) - world.hook) * Math.min(1, seconds * 1.4)
    world.lantern = [world.hook + 190 * Math.sin(world.swing), T + 8 + 190 * Math.cos(world.swing)]
    gone += seconds * scene.speed * (tunnel ? 1.6 : 1)
    fill()
    grow()

    // A stone bridge: it comes from the right and stays above us as long as it has to.
    if (dark && !tunnel) tunnel = { from: R + 40, to: null }
    if (tunnel) {
      tunnel.from = Math.max(L - 400, tunnel.from - seconds * 620)
      if (!dark) tunnel.to = tunnel.to == null ? R + 40 : tunnel.to - seconds * 620
      if (tunnel.to != null && tunnel.to < L - 200) tunnel = null
    }
    const cover = tunnel ? clamp((Math.min(R, tunnel.to ?? R) - Math.max(L, tunnel.from)) / (R - L), 0, 1) : 0
    world.under = cover
    // In the draught below the bridge the lantern goes out.
    lit = clamp(lit + seconds * (cover > .55 ? -3 : 1.4), 0, 1)
    world.out = 1 - lit

    if (clock > nextFolk && folk.length < (scene.land ? 3 : 7)) {
      stroll(chance() < .5 ? R + 60 + gone * mid : L - 60 + gone * mid)
      nextFolk = clock + any(1.5, 5)
    }
    if (clock > nextRaid && scene.quay && has('folk/thief/0')) {
      const way = chance() < .5 ? 1 : -1, x = (way > 0 ? L - 60 : R + 60) + gone * mid
      folk.push({ who: 'thief', x, v: way * 150, step: 0, stay: 0, fast: true }, { who: 'guard', x: x - way * 130, v: way * 147, step: 0, stay: 0, fast: true })
      nextRaid = clock + any(30, 60)
    }
    for (let i = folk.length; i--;) {
      const f = folk[i], at = f.x - gone * mid
      if (f.stay > 0) f.stay -= seconds
      else {
        f.x += f.v * seconds
        f.step += Math.abs(f.v) * seconds / (f.fast ? 26 : 15)
        // Now and then somebody stops to see what there is to eat.
        const stall = !f.fast && bank.find(o => !o.bridge && Math.abs(o.x + o.w / 2 - f.x) < 4)
        if (stall && chance() < .5) f.stay = any(2, 6)
      }
      if (at < L - 220 || at > R + 220) folk.splice(i, 1)
    }

    if (clock > nextSwim && swim.length < 5) {
      launch()
      nextSwim = clock + any(3, 8)
    }
    for (let i = swim.length; i--;) {
      const o = swim[i]
      o.x += (o.v - scene.speed * o.share) * seconds
      o.age += seconds
      if (o.x < L - 420 || o.x > R + 420 || o.life && o.age > o.life) swim.splice(i, 1)
    }

    // Rain is made of drops, and where one lands there's a ring.
    const wet = scene.rain * table.rainy
    const want = Math.round(34 * wet)
    while (drops.length < want) drops.push({ x: any(L - 80, R + 260), y: any(T - 200, shore), near: chance() < .45, land: any(shore + 6, rail - 14) })
    while (drops.length > want) drops.pop()
    for (const d of drops) {
      const v = d.near ? 1150 : 760
      d.y += v * seconds
      d.x -= v * seconds * (.05 + .22 * wind)
      const end = d.near ? d.land : shore - 20
      if (d.y > end) {
        if (d.near && rings.length < 40) rings.push({ x: d.x, y: d.land, age: 0 })
        d.y = T - 30 - any(0, 240)
        d.x = any(L - 40, R + 300)
        d.land = shore + (rail - 14 - shore) * chance() ** .8
      }
    }
    for (let i = rings.length; i--;) if ((rings[i].age += seconds) > .55) rings.splice(i, 1)
    shine()
  }
  function launch() {
    const y = any(shore + 40, shore + 120), near = (y - shore) / (rail - shore)
    const pick = chance(), boats = ['lamp', 'crates', 'children', 'rowers'].filter(n => has('boat/' + n + '/0'))
    const add = o => swim.push({ age: 0, share: .7 + .6 * near, y, v: 0, x: R + 200, ...o })
    if (pick < .5 && boats.length && !swim.some(o => o.kind === 'boat')) {
      const left = chance() < .6
      return add({ kind: 'boat', who: one(boats), v: left ? -any(10, 30) : scene.speed + any(16, 34), x: left ? R + 220 : L - 220, y: any(shore + 44, shore + 96) })
    }
    if (pick < .72 && has('hop/0')) return add({ kind: 'hop', x: any(L + 100, R - 100), life: .95, way: chance() < .5 })
    if (pick < .86 && has('duck/0')) return add({ kind: 'duck', v: -any(4, 16) })
    if (has('float')) add({ kind: 'float', v: 0 })
  }

  // Every lamp out there, and ours.
  function shine() {
    const { lamps } = world, open = x => !tunnel || x < tunnel.from || tunnel.to != null && x > tunnel.to ? 1 : 0
    lamps.length = 0
    const flicker = i => 1 + .07 * Math.sin(clock * 2.7 + i * 2.4) + .05 * Math.sin(clock * 7.1 + i * 5)
    const [lx, ly] = world.lantern
    lamps.push([lx, ly, 640, .72 * lit * flicker(0), 1, .74, .42])
    for (const o of bank) {
      const x = o.x - gone * mid + o.w / 2
      if (x < L - 200 || x > R + 200 || scene.land && !o.lamp) continue
      if (o.lamp) lamps.push([x, shore + o.lamp[1], o.lamp[2], o.lamp[3] * open(x) * flicker(o.seed), 1, .66, .34])
      else lamps.push([x, shore - 60, 190, (o.bridge ? .3 : .55) * open(x) * flicker(o.seed), 1, .62, .32])
    }
    for (const o of swim) if (o.kind === 'boat' && o.who === 'lamp' || o.kind === 'float') lamps.push([o.x + (o.kind === 'boat' ? o.v - scene.speed * o.share < 0 ? -65 : 65 : 0), o.y - 56, 170, .5 * open(o.x) * flicker(o.y), 1, .66, .36])
    for (const o of green) if (o.glow) {
      const x = (o.at - gone) * o.share + (1 - o.share) * 768
      if (x > L - 80 && x < R + 80) lamps.push([x, o.y - 24, 150, .5 * open(x) * flicker(o.seed), 1, .68, .36])
    }
    if (scene.moon) lamps.push([scene.moon[0], scene.moon[1], 900, .3 * (1 - world.under), .7, .86, 1])
    const c = world.under, tone = (a, b) => a.map((v, i) => lerp(v, b[i], c))
    world.before = tone(scene.before, scene.dark)
    world.behind = tone([1, 1, 1], [.42, .46, .6])
  }

  // From here on it's drawing. First everything beyond our boat.
  function back(flash) {
    const bob = grid * Math.round(1.1 * Math.sin(clock * .9) + 4.4 * world.rock * Math.sin(clock * 2.6)), line = shore + bob
    paint.sky({ sky: scene.sky, bright: scene.bright, time: clock, line, stars: scene.stars, flash: flash * .7, streaks: scene.streaks, moon: scene.moon || [0, 0, 1, 0] })
    paint.back(() => {
      if (scene.moon) pen.has('moon') && pen.put('moon', scene.moon[0], scene.moon[1] + bob, { lamp: true })
      strip(scene.far, gone * .1, line - 4)
      if (scene.quay) {
        for (const o of rear) house(o, bob)
        band(line - 38, line - 12, scene.quay)
        band(line - 40, line - 37, scene.edge)
        for (const d of drops) if (!d.near) streak(d)
        for (const o of bank) pen.put(o.name, o.x - gone * mid, line - (o.bridge ? 0 : 30), { ax: 0, ay: 1 })
        for (const f of folk) if (!f.fast) person(f, line - 24)
        band(line - 14, line, scene.front)
        for (const f of folk) if (f.fast) person(f, line - 14)
      }
      if (scene.land) {
        strip('river/land', gone * mid, line + 2)
        for (const o of bank) pen.put(o.name, o.x - gone * mid, line - 14, { ax: 0, ay: 1 })
        for (const f of folk) person(f, line - 8)
      }
      if (world.place === 'catfish') giant(line)
    })
    paint.water({ deep: scene.deep, time: clock, line, low: rail + 60, rough: world.rock + .5 * wind, calm: 1, wake: gone })
    paint.back(() => {
      const list = [...swim, ...green.map(o => ({ ...o, kind: 'green', x: (o.at - gone) * o.share + (1 - o.share) * 768 }))].filter(o => o.x > L - 260 && o.x < R + 260)
      for (const o of list.sort((a, b) => a.y - b.y)) o.kind === 'green' ? plant(o, bob) : afloat(o, bob)
      for (const r of rings) pen.put('soft/ring', r.x, r.y + bob, { scale: (.3 + .9 * r.age / .55) * (.35 + .65 * (r.y - shore) / (rail - shore)), alpha: .5 * (1 - r.age / .55) })
      if (scene.willow) willows()
      if (tunnel) stones()
      else for (const d of drops) if (d.near) streak(d)
    })
    paint.front()
    const middle = (L + R) / 2, edge = tables[world.place].edge, across = name => ({ ay: 0, sx: (R - L + 10) / (pen.has(name)?.w || 40) })
    pen.put('boat/board', middle, rail - 14, across('boat/board'))
    for (const x of [110, 512, 1010, 1440, -290, 1840]) pen.put('boat/stake', x, rail - 28, { ay: 0 })
    pen.put('boat/table', middle, edge, across('boat/table'))
  }
  // People come home, put on the light, walk past the window, go to bed.
  function house(o, bob) {
    const x = grid * Math.round((o.x - gone * far) / grid), p = pen.put(o.name, x, o.y + bob, { ax: 0, ay: 1 })
    const panes = worldArt.panes?.[o.name] || []
    if (p) panes.forEach(([px, py, w, h], i) => {
      const beat = clock / (11 + i * 3) + o.seed * 1.7 + i * .61, on = Math.sin(Math.floor(beat) * 91.7 + o.seed * 13 + i * 7) > -.35, part = beat % 1
      const cx = x + (px + w / 2) * grid, cy = o.y + bob - p.h + (py + h / 2) * grid
      if (!on) pen.put('soft/dot', cx, cy, { sx: w * grid / 8, sy: h * grid / 8, tint: [.12, .13, .25] })
      else if (part > .4 && part < .52) pen.put('soft/dot', cx + (w - 2) * grid * ((part - .4) / .12 - .5), cy + grid, { sx: 2 * grid / 8, sy: (h - 1) * grid / 8, tint: [.2, .13, .2] })
    })
  }
  // Branches hang down from a willow we pass below. They're close, so they hurry.
  function willows() {
    const [least, most] = scene.willow, room = (least + most) / 2, first = Math.floor((gone * 1.45 + L) / room) - 1
    for (let i = first; i < first + 9; i++) {
      const h = Math.abs(Math.sin(i * 127.1 + 3) * 43758.5) % 1, x = i * room + h * (most - least) - gone * 1.45
      if (h < .3 || x < L - 160 || x > R + 160) continue
      pen.put('river/willow/' + Math.floor(h * 97) % 4, x, T - 10, { ay: 0, lean: -.03 * Math.sin(clock * .8 + i) - .1 * wind, dull: true })
    }
  }
  const band = (a, b, tint) => pen.put('soft/dot', (L + R) / 2, (a + b) / 2, { sx: (R - L + 20) / 8, sy: (b - a) / 8, tint })
  const streak = d => pen.put('soft/dot', d.x, d.y, { sx: 2.5 / 8, sy: (d.near ? 30 : 17) / 8, tint: d.near ? [.62, .74, .92] : [.42, .52, .74], alpha: d.near ? .55 : .45 })
  function strip(name, shift, y) {
    const p = name && pen.has(name)
    if (!p) return
    for (let x = L - (shift % p.w + p.w) % p.w; x < R; x += p.w) pen.put(name, x, y, { ax: 0, ay: 1 })
  }
  function person(f, y) {
    const frame = f.stay > 0 ? 1 : Math.floor(f.step) % 4
    pen.put('folk/' + f.who + '/' + frame, f.x - gone * mid, y, { ay: 1, flip: f.v < 0, dull: true, tint: [.62, .66, .9] })
  }
  function plant(o, bob) {
    const y = o.y + bob, sway = grid * Math.round(.7 * Math.sin(clock * 1.2 + o.seed))
    if (o.name.startsWith('reed')) {
      pen.put(o.name, o.x, y - 3, { ay: 1, sy: -.7, mirror: true, alpha: .4 })
      return void pen.put(o.name, o.x, y, { ay: 1, lean: .02 * Math.sin(clock * .9 + o.seed) + .07 * wind })
    }
    if (o.glow) {
      const dip = grid * Math.round(Math.sin(clock * 1.5 + o.seed))
      pen.put('float', o.x + sway, y - 2 + dip, { ay: 1, sy: -1.5, mirror: true, alpha: .75 })
      return void pen.put('float', o.x + sway, y + dip, { ay: 1 })
    }
    pen.put(o.name, o.x + sway, y, { ay: 1 })
    if (o.bloom) pen.put(o.bloom, o.x + o.dx + sway, y - 12, { ay: 1, dull: true })
  }
  function afloat(o, bob) {
    const y = o.y + bob + grid * Math.round(.8 * Math.sin(clock * 1.7 + o.y)), flip = o.kind === 'boat' || o.kind === 'duck' ? o.v - scene.speed * o.share < 0 : !!o.way
    let name = '', lift = 0
    if (o.kind === 'boat') name = 'boat/' + o.who + '/' + (Math.sin(clock * 2.1 + o.y) > 0 ? 0 : 1)
    if (o.kind === 'duck') name = 'duck/' + (Math.floor(clock * 3) % 2)
    if (o.kind === 'float') name = 'float'
    if (o.kind === 'hop') {
      const t = o.age / o.life
      if (t > .82) return void pen.put('splash/' + Math.min(2, Math.floor((t - .82) / .06)), o.x + (o.way ? -60 : 60), y, { ay: 1 })
      name = 'hop/' + (t < .3 ? 0 : t < .52 ? 1 : 2)
      lift = 92 * Math.sin(t / .82 * Math.PI)
      o.dx = (o.way ? -60 : 60) * t / .82
      if (t < .12) pen.put('splash/' + Math.floor(t / .04), o.x, y, { ay: 1 })
    }
    const deep = o.kind === 'boat' ? 8 : 0, x = o.x + (o.dx || 0)
    if (!lift) pen.put(name, x, y - deep, { ay: 1, sy: -1, flip, mirror: true, alpha: .45 })
    pen.put(name, x, y + deep - lift, { ay: 1, flip })
  }
  // The bridge from below: big stones, an arch on either side, one iron ring.
  function stones() {
    const m = pen.has('tunnel/middle'), a = pen.has('tunnel/left'), z = pen.has('tunnel/right')
    if (!m) return
    const from = grid * Math.round(tunnel.from / grid), to = grid * Math.round((tunnel.to ?? R + 900) / grid), top = rail - 12 - m.h
    for (let x = from; x < Math.min(R, to); x += m.w) if (x + m.w > L) for (let y = top - m.h; y > T - m.h; y -= m.h) pen.put('tunnel/middle', Math.min(x, to - m.w), y, { ax: 0, ay: 0 })
    for (let x = from + a.w; x < Math.min(R, to - z.w); x += m.w) if (x + m.w > L) pen.put('tunnel/middle', x, top, { ax: 0, ay: 0 })
    pen.put('tunnel/left', from, top, { ax: 0, ay: 0 })
    if (tunnel.to != null) pen.put('tunnel/right', to - z.w, top, { ax: 0, ay: 0 })
  }
  // The giant catfish. He keeps up with us, looks at whoever talks, frowns
  // when he smells a lie, and comes up when he's hungry.
  function giant(line) {
    if (!has('giant/body')) return
    const eaten = clock - table.gulp, wide = table.gulp && eaten < 3 ? smooth(Math.min(1, eaten * 3.4, (3 - eaten) * 3)) : 0
    // From time to time his tail comes up far behind him.
    const lift = Math.sin(clamp((clock % 17 - 9) / 3.4, 0, 1) * Math.PI)
    if (lift > 0) pen.put('giant/tail', 1330, line + 150 - 160 * smooth(lift), { ay: 1, turn: .12 * Math.sin(clock * 2.2) })
    const x = grid * Math.round((770 + 34 * Math.sin(clock * .21)) / grid), y = grid * Math.round((line - 84 + 8 * Math.sin(clock * .8) - 74 * wide) / grid)
    const at = (name, dx, dy, o) => pen.put('giant/' + name, x + dx * grid, y + dy * grid, o)
    at('body', -151, -58, { ax: 0, ay: 0 })
    if (wide > .05) at('mouth', 0, 16, { sx: .7 + .3 * wide, sy: wide })
    const angry = table.omen > .4 && !wide, shut = clock % 5.7 < .15 || wide > .8, look = [-(table.leaning || 0) * 5, 1.4]
    const state = shut ? 'shut' : angry ? 'angry' : 'open', height = shut ? 2.5 : angry ? -1 : 1
    for (const [side, s] of [['l', -1], ['r', 1]]) {
      at(state + '-' + side, s * (shut ? 90 : 89), height)
      if (!shut) at('pupil-' + side, s * 87 + Math.round(look[0]), 3 + Math.round(look[1]))
      at('whisker-' + side, s * 110, 7 + Math.round(1.6 * Math.sin(clock * 1.3 + s)), { turn: s * .05 * Math.sin(clock * 1.1 + s) })
    }
  }
  // Last, what hangs above the table, in front of the cats.
  function front() {
    pen.put('boat/post', L - 8, T - 60, { ax: 0, ay: 0 })
    pen.put('boat/post', R + 8, T - 60, { ax: 1, ay: 0 })
    const roof = pen.has('boat/awning')?.w || 900
    for (const i of [-1, 0, 1]) pen.put('boat/awning', 768 + i * (roof - 2.5), T - 12, { ay: 0, flip: !!i })
    const [x, y] = world.lantern
    for (let i = 0; i < 4; i++) pen.put('soft/dot', lerp(world.hook, x, (i + .5) / 5.6), lerp(T, y, (i + .5) / 5.6), { sx: 2.5 / 8, sy: 40 / 8, turn: -world.swing, tint: [.12, .09, .16] })
    pen.put('boat/lantern', x, y, { ay: .5, turn: -world.swing, ...(lit > .5 ? { lamp: true } : {}), tint: lit > .5 ? null : [.5, .46, .55] })
  }
  return world
}
