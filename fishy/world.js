// The three places he picked, brought to life. `still` is the picture without
// anything that moves. Everything else lies on top of it, each thing in its own
// spot: lanterns swing on their strings, the cook stirs, squid sway in the
// wind, cats look around, people walk by below their umbrellas.
const scenes = {
  alley: {
    before: [1, .98, 1.02], behind: [1, 1, 1], dark: [.2, .22, .34], night: [.3, .33, .5], rain: 1,
    // Lamps that don't hang: windows, the fire below the pot, the lantern on our table.
    lamps: [[536, 269, 150, .4], [1225, 133, 170, .4], [1237, 303, 160, .4], [374, 390, 150, .5], [404, 40, 110, .25], [1473, 926, 330, .8, 1]],
    // The streaks on the wet ground, where they are in his picture: x, top, half
    // its width, length, strength, colour. The last ones lie on our table.
    poles: [[484, 440, 34, 290, 1, 1, .5, .12], [418, 560, 26, 190, .55, 1, .66, .18], [962, 346, 14, 330, .72, 1, .42, .12], [1050, 468, 33, 300, 1, 1, .5, .12], [870, 330, 170, 130, .3, 1, .52, .2],
      [1392, 868, 24, 190, .5, 1, .62, .26], [1052, 757, 34, 190, .16, 1, .5, .24], [470, 757, 34, 170, .14, 1, .5, .24]],
    // Where the strings are tied to the houses.
    strings: [[470, 96], [1400, 150]],
    paths: [[[430, 690], [728, 384]], [[1070, 690], [826, 384]], [[560, 560], [752, 384]], [[960, 560], [800, 384]]]
  },
  river: { before: [1, .98, 1.02], behind: [1, 1, 1], dark: [.24, .2, .32], night: [.34, .32, .46], rain: 0, lamps: [] },
  catfish: { before: [.96, 1, 1.02], behind: [1, 1, 1], dark: [.18, .24, .32], night: [.28, .36, .46], rain: 0, lamps: [] }
}

function makeWorld(pen, paint, game, table) {
  const world = { update, back, front, lamps: [], place: '', out: 0, rock: 0, under: 0, gust: 0, before: [1, 1, 1], behind: [1, 1, 1], lift: 0 }, poles = new Float32Array(96), hues = new Float32Array(96)
  let streaks = 0, clock = 0, scene = scenes.alley, L = 0, R = 1536, T = 0, B = 1024, hung = [], stage = [], folk = [], drops = [], rings = [], steam = [], blow = 3, way = 1, nextFolk = 0, puff = 0
  const any = (a, b) => a + (b - a) * Math.random(), art = name => pen.has(name)
  const list = head => Object.keys(worldArt.pieces).filter(k => k.startsWith(head))

  function enter(place) {
    world.place = place
    const of = kind => list(place + '/' + kind + '/')
    // What hangs: each on its own hook, longer things swing slower.
    hung = of('hang').filter(n => !/ours|dots/.test(n)).map((name, i) => {
      const p = art(name)
      return { name, x: p.ox + p.w / 2, y: p.oy, w: p.w, h: p.h, a: 0, v: 0, slow: 5.2 / Math.sqrt(p.h / 60 + .6), lamp: name.includes('/lamp/'), seed: i * 1.7 }
    })
    // Who stands: always in the same spot, in one of several poses.
    stage = [...new Set(of('cast').map(k => k.split('/').slice(0, 3).join('/')))].map((name, i) => ({ name, n: list(name + '/').length, pose: 0, next: any(0, 3), seed: i }))
    folk = []
    for (let i = 0; i < 4; i++) stroll(Math.random())
  }
  function stroll(t) {
    const kinds = [...new Set(list(world.place + '/walk/').map(k => k.split('/')[2]))]
    if (!kinds.length || !scene.paths) return
    const who = kinds[Math.floor(Math.random() * kinds.length)], away = who.startsWith('back')
    folk.push({ who, path: Math.floor(Math.random() * scene.paths.length), t: t ?? (away ? 0 : 1), v: (away ? 1 : -1) * any(.022, .036), side: any(-34, 34), step: any(0, 4), stay: 0 })
  }

  function update(seconds, glass, place, s, playing) {
    [L, T] = glass
    R = L + glass[2]
    B = T + glass[3]
    scene = scenes[place]
    if (place !== world.place) enter(place)
    clock += seconds
    const news = playing ? newsNow(s) : 0, dark = news === DARK && s.phase !== TALLY && s.phase !== REVEAL
    world.rock += ((news === HICCUPS ? 1 : 0) - world.rock) * Math.min(1, seconds * 1.2)
    // While there's a sign up there, the wooden fish is pulled up behind the awning.
    world.lift += ((playing ? 1 : 0) - world.lift) * Math.min(1, seconds * 2.4)
    world.out = clamp(world.out + seconds * (dark ? .75 : -1.2), 0, 1)
    // Every few seconds a gust runs through the street, in the storm it never stops.
    if (clock > blow + 9) {
      blow = clock + any(0, 5)
      way = Math.random() < .7 ? 1 : -1
    }
    const storm = Math.max(0, table.rainy - 1) * .6, wind = x => {
      const t = clock - blow - (way > 0 ? x : 1536 - x) / 1300
      return way * ((t > 0 && t < 2.4 ? Math.sin(t / 2.4 * Math.PI) ** 2 : 0) + storm * (.5 + .5 * Math.sin(clock * 2.1 + x * .004)))
    }
    world.gust = Math.abs(wind(768))
    for (const h of hung) {
      const push = wind(h.x) * (h.lamp ? .42 : .24) + .035 * Math.sin(clock * .9 + h.seed)
      h.v += ((push - h.a) * h.slow * h.slow - h.v * .9) * seconds
      h.a += h.v * seconds
    }
    for (const c of stage) if ((c.next -= seconds) < 0) {
      const busy = /cook|trade/.test(c.name)
      c.pose = busy ? (c.pose + 1) % c.n : Math.floor(Math.random() * c.n)
      c.next = c.name.includes('cook') ? .42 : c.name.includes('sleep') ? 1.3 : c.name.includes('wave') ? any(.25, .5) : any(1.4, 4)
      if (c.name.includes('sleep')) c.pose = (c.pose + 1) % c.n
    }
    for (let i = folk.length; i--;) {
      const f = folk[i]
      if (f.stay > 0) f.stay -= seconds
      else {
        f.t += f.v * seconds
        f.step += seconds * 4.4
        if (Math.random() < seconds * .02) f.stay = any(1, 4)
      }
      if (f.t < -.02 || f.t > 1.02) folk.splice(i, 1)
    }
    if (clock > nextFolk && folk.length < 6) {
      stroll()
      nextFolk = clock + any(2, 6)
    }
    weather(seconds)
    shine(wind)
  }
  // Rain is made of drops, and where one lands there's a ring.
  function weather(seconds) {
    const want = Math.round(46 * scene.rain * table.rainy)
    const land = () => Math.random() < .3 ? { x: any(120, 1420), y: any(775, 1012), near: true } : { x: any(400, 1130), y: any(430, 742) }
    while (drops.length < want) drops.push({ y: any(T - 300, 700), ...from(land()) })
    while (drops.length > want) drops.pop()
    const slant = .06 + .16 * world.gust * way
    for (const d of drops) {
      const v = d.near ? 1300 : 640 + 520 * (d.end - 430) / 312
      d.y += v * seconds
      d.x -= v * seconds * slant
      if (d.y < d.end) continue
      if (rings.length < 50) rings.push({ x: d.x, y: d.end, near: d.near, age: 0 })
      Object.assign(d, from(land()), { y: T - any(20, 260) })
    }
    for (let i = rings.length; i--;) if ((rings[i].age += seconds) > .5) rings.splice(i, 1)
    if ((puff -= seconds) < 0 && scene.rain) {
      puff = .3
      steam.push({ x: any(330, 392), y: any(300, 326), age: 0, seed: Math.random() * 9 })
    }
    for (let i = steam.length; i--;) if ((steam[i].age += seconds) > 2.6) steam.splice(i, 1)
  }
  const from = o => ({ x: o.x + 40 * way * world.gust, end: o.y, near: !!o.near })

  // Every lamp in the street. When they go out, the farthest goes first.
  function shine(wind) {
    const { lamps } = world, lit = hung.filter(h => h.lamp).sort((a, b) => a.w - b.w)
    lamps.length = 0
    const flicker = i => 1 + .07 * Math.sin(clock * 2.7 + i * 2.4) + .05 * Math.sin(clock * 7.1 + i * 5)
    lit.forEach((h, i) => {
      const gone = clamp((world.out * 1.35 - i / lit.length) / .3, 0, 1)
      h.burn = gone >= 1 ? 0 : gone > 0 ? (Math.sin(clock * 47 + h.seed) > -.2 ? 1 - gone * .6 : .25) : flicker(h.seed) * (1 - .3 * Math.abs(wind(h.x)))
      lamps.push([h.x - Math.sin(h.a) * h.h * .55, h.y + Math.cos(h.a) * h.h * .55, 60 + h.w * 3.2, Math.min(1, h.w / 66) * h.burn, 1, .58, .3, Math.min(1, h.w / 66)])
    })
    for (const [x, y, reach, strong, ours] of scene.lamps) lamps.push([x, y, reach, strong * flicker(x) * (ours ? 1 - .45 * world.out : 1 - world.out), 1, .7, .38, strong])
    // Every streak burns and sways like the lantern above it.
    streaks = 0
    const streak = (x, y, wide, long, strong, r, g, b) => {
      if (streaks === 24 || strong < .02) return
      poles.set([x, y, wide, long], streaks * 4)
      hues.set([r, g, b, strong], streaks++ * 4)
    }
    for (const [x, y, wide, long, strong, ...hue] of scene.poles || []) {
      const h = lit.reduce((a, b) => !a || Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a, null), ours = y > 800
      streak(x - (h && !ours ? 26 * Math.sin(h.a) : 0), y, wide, long, strong * (ours ? flicker(3) * (1 - .4 * world.out) : h ? h.burn : 1), ...hue)
    }
    for (const h of lit) streak(h.x - 26 * Math.sin(h.a), 338 + 1.7 * h.w, h.w * .24, 3.6 * h.w, .4 * h.burn, 1, .48, .12)
    const g = smooth(world.out), tone = (a, b) => a.map((v, i) => lerp(v, b[i], g))
    world.before = tone(scene.before, scene.dark)
    world.behind = tone(scene.behind, scene.night)
  }

  const spot = (name, o) => {
    const p = art(name)
    if (p) pen.put(name, p.ox + (o?.dx || 0), p.oy + (o?.dy || 0), { ax: 0, ay: 0, ...o })
  }
  function back() {
    paint.back(() => {
      const still = world.place + '/still'
      if (art(still)) {
        pen.put(still, 768, 512, {})
        // Beyond the edges it goes on as in a mirror.
        for (const x of [-768, 2304]) if (x < 0 ? L < 0 : R > 1536) pen.put(still, x, 512, { flip: true, tint: [.7, .7, .78] })
      }
      strings()
      for (const h of hung) if (h.lamp) swing(h)
      const far = 1 - clamp(world.out * 4, 0, 1)
      spot(world.place + '/hang/dots', { lamp: true, tint: [far, far, far] })
    })
    paint.wet({ time: clock, rough: world.gust, mask: world.place + '-wet', count: streaks, poles, hues })
    paint.back(() => {
      const near = [...folk].sort((a, b) => place(a)[1] - place(b)[1])
      for (const f of near) walker(f)
      for (const c of stage) spot(c.name + '/' + c.pose, { dull: true })
      for (const m of steam) {
        const t = m.age / 2.6
        pen.put('soft/puff', m.x + 26 * Math.sin(m.age * 1.3 + m.seed) + 90 * t * world.gust * way, m.y - 170 * t, { scale: .5 + 1.1 * t, turn: m.seed + m.age * .4, tint: [.95, .86, .8], alpha: .3 * Math.min(1, t * 5, (1 - t) * 3) })
      }
      for (const h of hung) if (!h.lamp && !/fish$/.test(h.name)) swing(h)
      wetness(false)
    })
    paint.far({ mask: world.place + '-wet', soft: 3.2, dim: .5, fog: .2 })
    // And this is close to us.
    paint.back(() => {
      const burn = 1 + .06 * Math.sin(clock * 7.3) - .4 * world.out
      for (const h of hung) if (/fish$/.test(h.name) && world.lift < .98) swing(h, -230 * smooth(world.lift))
      spot(world.place + '/hang/ours', { lamp: true, tint: [burn, burn, burn] })
      wetness(true)
    })
    paint.front()
  }
  function wetness(near) {
    for (const r of rings) if (!r.near === !near) pen.put('soft/ring', r.x, r.y, { scale: (.25 + .8 * r.age / .5) * (near ? .9 : .3 + .5 * (r.y - 430) / 312), alpha: .5 * (1 - r.age / .5) })
    for (const d of drops) if (!d.near === !near && d.y > T - 40) pen.put('soft/dot', d.x, d.y, { sx: 2.5 / 8, sy: (near ? 34 : 14 + 14 * (d.end - 430) / 312) / 8, tint: near ? [.66, .78, .95] : [.5, .6, .82], alpha: near ? .6 : .5 })
  }
  function swing(h, up = 0) {
    pen.put(h.name, h.x, h.y + up, { ay: 0, turn: -h.a, ...(h.lamp ? h.burn > .3 ? { lamp: true, tint: [h.burn, h.burn, h.burn].map(v => Math.min(1.08, .72 + .3 * v)) } : { tint: [.42, .38, .5] } : { dull: true }) })
  }
  // The strings go from lantern to lantern and give a little when they swing.
  function strings() {
    const lamps = hung.filter(h => h.lamp).sort((a, b) => a.x - b.x), ends = scene.strings
    if (!ends || !lamps.length) return
    const points = [ends[0], ...lamps.map(h => [h.x, h.y + 2]), ends[1]]
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], long = Math.hypot(bx - ax, by - ay), n = Math.ceil(long / 14), sag = Math.min(16, long * .07) * (1 + .3 * Math.sin(clock * 1.3 + i))
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, x = lerp(ax, bx, t), y = lerp(ay, by, t) + sag * 4 * t * (1 - t)
        pen.put('soft/dot', x, y, { sx: (long / n + 2) / 8, sy: 2.5 / 8, turn: Math.atan2(by - ay + sag * 4 * (1 - 2 * t), bx - ax), tint: [.1, .09, .16], dull: true })
      }
    }
  }
  // Down the street everything gets smaller towards the end.
  function place(f) {
    const [a, b] = scene.paths[f.path], k = f.t ** .7
    return [lerp(a[0], b[0], k) + f.side * (1 - k), lerp(a[1], b[1], k), lerp(.86, .26, k)]
  }
  function walker(f) {
    const [x, y, k] = place(f), name = world.place + '/walk/' + f.who + '/' + (f.stay > 0 ? 1 : Math.floor(f.step) % 4)
    if (!art(name)) return
    const fade = Math.min(1, f.t * 12, (1 - f.t) * 12)
    pen.put(name, x, y - 2, { ay: 1, scale: k, sy: -1, mirror: true, alpha: .3 * fade })
    pen.put(name, x, y, { ay: 1, scale: k, alpha: fade, dull: true, tint: [.78, .78, .92].map(v => lerp(v, v * .62, f.t)) })
  }
  // What hangs in front of everything: the awnings above us.
  function front() {}
  return world
}
