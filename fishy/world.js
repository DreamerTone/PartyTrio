// The three places he picked, brought to life. `still` is the picture without
// anything that moves. Everything else lies on top of it, each thing in its own
// spot: lanterns swing on their strings, the cook stirs, squid sway in the
// wind, cats look around, people walk by, boats rock, and the big fish breathes.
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
    paths: [[[430, 690], [728, 384]], [[1070, 690], [826, 384]], [[560, 560], [752, 384]], [[960, 560], [800, 384]]],
    near: /fish$/, smoke: [[330, 392, 313, .5, .95, .86, .8]], ground: [400, 1130, 430, 742], soft: 3.2, dim: .5, fog: .2, haze: [.075, .085, .17]
  },
  river: {
    before: [1, .98, 1.02], behind: [1, 1, 1], dark: [.24, .2, .32], night: [.34, .32, .46], rain: 0,
    lamps: [[1020, 147, 420, .5], [1335, 872, 300, .7, 1]], poles: [[1020, 268, 54, 300, .5, 1, .5, .36]],
    arch: [[985, 212], [1040, 186], [1080, 170], [1120, 156], [1160, 147], [1200, 141], [1240, 139], [1280, 141], [1320, 148], [1360, 162], [1420, 188]],
    near: /willow/, smoke: [], ground: [30, 1500, 420, 742], halo: [1, .56, .3], glints: [1, .74, .68], mist: [.96, .78, .84], bank: 252, soft: 2.2, dim: .27, fog: .1, haze: [.42, .26, .36]
  },
  catfish: {
    before: [.96, 1, 1.02], behind: [1, 1, 1], dark: [.18, .24, .32], night: [.28, .36, .46], rain: 0,
    lamps: [[840, 82, 420, .45], [1455, 850, 300, .7, 1], [160, 960, 200, .5, 1]], poles: [[840, 480, 70, 270, .3, .95, .9, .6]],
    arch: [[758, 116], [800, 130], [840, 136], [880, 138], [920, 134], [960, 124], [990, 112]],
    near: /willow|reed/, smoke: [[482, 498, 50, .5, .5, .56, .68], [978, 992, 30, .5, .5, .56, .68]], ground: [30, 1500, 500, 756], halo: [.62, .6, .46], glints: [.6, .8, .78], mist: [.5, .6, .74], bank: 466, shore: [250, 1290, 484], soft: 2.2, dim: .4, fog: .16, haze: [.06, .1, .17]
  }
}

function makeWorld(pen, paint, game, table) {
  const world = { update, back, front, seat, lamps: [], place: '', out: 0, rock: 0, under: 0, gust: 0, before: [1, 1, 1], behind: [1, 1, 1], lift: 0 }, poles = new Float32Array(96), hues = new Float32Array(96)
  let streaks = 0, clock = 0, scene = scenes.alley, L = 0, R = 1536, T = 0, B = 1024, blow = 3, way = 1, nextFolk = 0, up = 0, down = 0, look = '', lookNext = 2, wink = 3
  let hung = [], strands = [], stage = [], folk = [], floats = [], boats = [], koi = [], drops = [], rings = [], steam = [], glints = [], mist = []
  const any = (a, b) => a + (b - a) * Math.random(), art = name => pen.has(name), here = name => world.place + '/' + name
  const list = head => Object.keys(worldArt.pieces).filter(k => k.startsWith(head))
  const heads = (kind, deep) => [...new Set(list(here(kind + '/')).map(k => k.split('/').slice(0, deep).join('/')))]

  function enter(place) {
    world.place = place
    // What hangs: each on its own hook, longer things swing slower.
    hung = list(here('hang/')).filter(n => !/ours|dots|willow/.test(n)).map((name, i) => {
      const p = art(name)
      return { name, x: p.ox + p.w / 2, y: p.oy, w: p.w, h: p.h, a: 0, v: 0, slow: 5.2 / Math.sqrt(p.h / 60 + .6), lamp: name.includes('/lamp/'), seed: i * 1.7 }
    })
    // Willow strands are cut into short pieces. Each one follows the one above.
    strands = heads('hang/willow', 4).map((name, i) => {
      const parts = list(name + '/').sort((a, b) => a.split('/')[4] - b.split('/')[4]).map(n => ({ name: n, p: art(n) }))
      return { parts, x: parts[0].p.ox, seed: i * 1.3 }
    })
    // Who stands: always in the same spot, in one of several poses.
    stage = heads('cast', 3).map((name, i) => ({ name, n: list(name + '/').length, pose: 0, next: any(0, 3), seed: i }))
    // What floats, from far to near.
    floats = list(here('float/')).map((name, i) => {
      const p = art(name)
      return { name, x: p.ox + p.w / 2, y: p.oy + p.h, w: p.w, h: p.h, lamp: name.includes('/lamp/'), reed: name.includes('/reed/'), seed: i * 2.3 }
    })
    boats = heads('boat', 3).map((name, i) => {
      const p = art(name + '/0')
      return { name, n: list(name + '/').length, x: p.ox + p.w / 2, y: p.oy + p.h, w: p.w, h: p.h, seed: i * 1.9, far: p.w < 130, row: any(0, 4) }
    })
    koi = []
    const fish = heads('koi', 3)
    for (let i = 0; fish.length && i < 6; i++) koi.push(swimmer(fish[i % fish.length], true))
    folk = []
    steam = []
    glints = []
    mist = scene.mist ? Array.from({ length: 9 }, (_, i) => ({ x: any(-100, 1640), y: any(-26, 26), k: any(1.5, 2.6), v: any(5, 12) * (i % 2 ? 1 : -1), seed: i })) : []
    for (let i = 0; i < 4; i++) stroll(Math.random())
  }
  function swimmer(name, first) {
    const right = Math.random() < .5, y = any(372, 540)
    return { name, right, x: first ? any(60, 1480) : right ? -90 : 1626, y, home: y, v: any(16, 30), t: any(0, 9) }
  }
  function stroll(t) {
    const kinds = [...new Set(list(here('walk/')).map(k => k.split('/')[2]))]
    if (!kinds.length) return
    const who = kinds[Math.floor(Math.random() * kinds.length)]
    if (scene.arch) {
      const right = Math.random() < .5
      return folk.push({ who, right, t: t ?? (right ? 0 : 1), v: (right ? 1 : -1) * any(.018, .03), step: any(0, 4), stay: 0 })
    }
    const away = who.startsWith('back')
    folk.push({ who, path: Math.floor(Math.random() * scene.paths.length), t: t ?? (away ? 0 : 1), v: (away ? 1 : -1) * any(.022, .036), side: any(-34, 34), step: any(0, 4), stay: 0 })
  }
  // Every few seconds a gust runs through, in the storm it never stops.
  function wind(x, late = 0) {
    const t = clock - late - blow - (way > 0 ? x : 1536 - x) / 1300, storm = Math.max(0, table.rainy - 1) * .6
    return way * ((t > 0 && t < 2.4 ? Math.sin(t / 2.4 * Math.PI) ** 2 : 0) + storm * (.5 + .5 * Math.sin(clock * 2.1 + x * .004)))
  }

  function update(seconds, glass, place, s, playing) {
    [L, T] = glass
    R = L + glass[2]
    B = T + glass[3]
    // A wide phone cuts off the top. What's behind the table slides down for it.
    down = grid * Math.round(.75 * Math.max(0, T) / grid)
    scene = scenes[place]
    if (place !== world.place) enter(place)
    clock += seconds
    const news = playing ? newsNow(s) : 0, dark = news === DARK && s.phase !== TALLY && s.phase !== REVEAL
    world.rock += ((news === HICCUPS ? 1 : 0) - world.rock) * Math.min(1, seconds * 1.2)
    // While there's a sign up there, the wooden fish is pulled up behind the awning.
    world.lift += ((playing ? 1 : 0) - world.lift) * Math.min(1, seconds * 2.4)
    world.out = clamp(world.out + seconds * (dark ? .75 : -1.2), 0, 1)
    if (clock > blow + 9) {
      blow = clock + any(0, 5)
      way = Math.random() < .7 ? 1 : -1
    }
    world.gust = Math.abs(wind(768))
    // The big fish breathes, slowly. When he has the hiccups, he jumps.
    up = grid * Math.round(.9 * Math.sin(clock * .8) + .9) + (world.rock > .1 ? grid * Math.round(3 * world.rock * Math.max(0, Math.sin(clock * 2.6)) ** 6) : 0)
    faces(seconds, s, playing)
    for (const h of hung) {
      const push = wind(h.x) * (h.lamp ? .42 : .24) + .035 * Math.sin(clock * .9 + h.seed)
      h.v += ((push - h.a) * h.slow * h.slow - h.v * .9) * seconds
      h.a += h.v * seconds
    }
    for (const c of stage) if ((c.next -= seconds) < 0) {
      const busy = /cook|trade|sell/.test(c.name)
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
    for (const b of boats) b.row += seconds * (b.far ? .5 : 1.15)
    koi.forEach((k, i) => {
      k.t += seconds
      k.x += k.v * seconds * (k.right ? 1 : -1) * (1 + .5 * Math.sin(k.t * .7))
      k.y = k.home + 16 * Math.sin(k.t * .33)
      if (k.x < -110 || k.x > 1646) koi[i] = swimmer(k.name)
    })
    weather(seconds)
    shine()
  }
  // He blinks, watches whoever is talking, frowns at a lie, and in the end his
  // mouth opens.
  function faces(seconds, s, playing) {
    if (!art(here('fish'))) return look = ''
    const eaten = table.clock - table.gulp
    wink -= seconds
    if (wink < -.16) wink = any(2.5, 6)
    if ((lookNext -= seconds) < 0) {
      lookNext = any(1.5, 4)
      const slot = playing && s.seller >= 0 && s.seller !== game.seat ? table.slotOf(s.seller) : Math.floor(Math.random() * 3)
      look = ['left', '', 'right'][slot]
    }
    world.face = table.gulp && eaten < 2.6 && eaten > .1 ? 'open' : table.omen > .5 ? 'angry' : wink < 0 ? 'blink' : look
  }
  // Rain is made of drops, and where one lands there's a ring.
  function weather(seconds) {
    const want = Math.round(46 * (scene.rain ? table.rainy : Math.max(0, table.rainy - 1.05))), [x0, x1, y0, y1] = scene.ground
    const land = () => Math.random() < .3 ? { x: any(120, 1420), y: any(775, 1012), near: true } : { x: any(x0, x1), y: any(y0, y1) }
    while (drops.length < want) drops.push({ y: any(T - 300, 700), ...from(land()) })
    while (drops.length > want) drops.pop()
    const slant = .06 + .16 * world.gust * way
    for (const d of drops) {
      const v = d.near ? 1300 : 640 + 520 * (d.end - 430) / 312
      d.y += v * seconds
      d.x -= v * seconds * slant
      if (d.y < d.end) continue
      if (rings.length < 50) rings.push({ x: d.x, y: d.end, near: d.near, age: 0 })
      Object.assign(d, from(land()), { y: T - (d.near ? 0 : down) - any(20, 260) })
    }
    for (let i = rings.length; i--;) if ((rings[i].age += seconds) > .5) rings.splice(i, 1)
    for (const [a, b, y, k, ...tint] of scene.smoke) if (Math.random() < seconds * 3.3) steam.push({ x: any(a, b), y: any(y - 13, y + 13), k, tint, age: 0, seed: Math.random() * 9 })
    for (let i = steam.length; i--;) if ((steam[i].age += seconds) > 2.6) steam.splice(i, 1)
    // Slow gleams on the water, wider the nearer they are.
    if (scene.glints && glints.length < 26 && Math.random() < seconds * 9) {
      const t = Math.random() ** 1.4
      glints.push({ x: any(L, R), y: lerp(y0 - 130, y1, t), w: lerp(14, 60, t) * any(.7, 1.4), v: any(-7, 7), age: 0, life: any(2.4, 5) })
    }
    for (let i = glints.length; i--;) if ((glints[i].age += seconds) > glints[i].life) glints.splice(i, 1)
    for (const m of mist) {
      m.x += m.v * (1 + 2 * world.gust) * seconds
      if (m.x < -260) m.x = 1790
      if (m.x > 1800) m.x = -250
    }
  }
  const from = o => ({ x: o.x + 40 * way * world.gust, end: o.y, near: !!o.near })
  // On the water everything goes up and down a little, but never together.
  const bob = (seed, high = 1) => grid * Math.round(high * (.8 * Math.sin(clock * 1.05 + seed) + (world.rock > .1 ? 2.4 * world.rock * Math.sin(clock * 2.6 + seed * .4) : 0)))
  const drift = (seed, wide) => wide * Math.sin(clock * .13 + seed * 1.7)

  // Every lamp there is. When they go out, the farthest goes first.
  function shine() {
    const { lamps } = world, lit = hung.filter(h => h.lamp).sort((a, b) => a.w - b.w), afloat = floats.filter(f => f.lamp)
    lamps.length = streaks = 0
    const flicker = i => 1 + .07 * Math.sin(clock * 2.7 + i * 2.4) + .05 * Math.sin(clock * 7.1 + i * 5)
    // Every streak burns and sways like the lantern above it.
    const streak = (x, y, wide, long, strong, r, g, b) => {
      if (streaks === 24 || strong < .02) return
      poles.set([x, y, wide, long], streaks * 4)
      hues.set([r, g, b, strong], streaks++ * 4)
    }
    const burning = (seed, i, n) => {
      const gone = clamp((world.out * 1.35 - i / n) / .3, 0, 1)
      return gone >= 1 ? 0 : gone > 0 ? (Math.sin(clock * 47 + seed) > -.2 ? 1 - gone * .6 : .25) : flicker(seed)
    }
    lit.forEach((h, i) => {
      h.burn = burning(h.seed, i, lit.length) * (1 - .3 * Math.abs(wind(h.x)))
      const k = Math.min(1, h.w / 66)
      lamps.push([h.x - Math.sin(h.a) * h.h * .55, h.y + down + riding(h) + Math.cos(h.a) * h.h * .55, 60 + h.w * 3.2, k * h.burn, 1, .58, .3, k])
    })
    afloat.forEach((f, i) => {
      f.burn = burning(f.seed, i, afloat.length)
      const k = Math.min(1, f.w / 60), x = f.x + drift(f.seed, 12)
      lamps.push([x, f.y + down - f.h * .5, 50 + f.w * 2.4, .7 * k * f.burn, 1, .66, .34, .7 * k])
      streak(x, f.y - 4, f.w * .3, 60 + f.w * 1.9, .8 * f.burn, 1, .58, .2)
    })
    for (const [x, y, wide, long, strong, ...hue] of scene.poles) {
      const h = lit.reduce((a, b) => !a || Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a, null), ours = y > 800, sky = !!scene.arch
      streak(x - (h && !ours && !sky ? 26 * Math.sin(h.a) : 0), y, wide, long, strong * (ours ? flicker(3) * (1 - .4 * world.out) : sky ? 1 - .6 * world.out : h ? h.burn : 1), ...hue)
    }
    // Lanterns that hang above the ground, or above the water.
    for (const h of lit) if (!scene.arch) streak(h.x - 26 * Math.sin(h.a), 338 + 1.7 * h.w, h.w * .24, 3.6 * h.w, .4 * h.burn, 1, .48, .12)
    else if (h.w > 34) streak(h.x - 26 * Math.sin(h.a), world.place === 'river' ? 300 + 1.2 * h.w : 500, h.w * .3, 60 + 2.4 * h.w, .6 * h.burn, 1, .44, .14)
    for (const [x, y, reach, strong, ours] of scene.lamps) lamps.push([x, y + (ours ? 0 : down), reach, strong * flicker(x) * (ours ? 1 - .45 * world.out : 1 - world.out), 1, .7, .38, strong])
    const g = smooth(world.out), tone = (a, b) => a.map((v, i) => lerp(v, b[i], g))
    world.before = tone(scene.before, scene.dark)
    world.behind = tone(scene.behind, scene.night)
  }
  // What hangs from the big fish goes up and down with him.
  const riding = () => world.place === 'catfish' ? -up : 0

  const spot = (name, o) => {
    const p = art(name)
    if (p) pen.put(name, p.ox + (o?.dx || 0), p.oy + (o?.dy || 0), { ax: 0, ay: 0, ...o })
  }
  function back() {
    const { edge } = table.tableNow(), mask = world.place + '-wet'
    paint.slide(down)
    paint.back(() => {
      const still = here('still'), p = art(still)
      if (p) {
        pen.put(still, 0, 0, { ax: 0, ay: 0 })
        // Beyond the edges it goes on as in a mirror.
        if (L < 0) pen.put(still, 0, 0, { ax: 0, ay: 0, flip: true, tint: [.7, .7, .78] })
        if (R > 1536) pen.put(still, 1536, 0, { ax: 1, ay: 0, flip: true, tint: [.7, .7, .78] })
      }
      if (scene.arch) {
        const shine = 1 - .55 * world.out, sky = art(here('over/sky'))
        // Sun and moon have a halo that breathes.
        if (sky) pen.put('soft/spot', sky.ox + sky.w / 2, sky.oy + sky.h / 2, { scale: (sky.w + 150) / 60 * (1 + .04 * Math.sin(clock * .5)), tint: scene.halo, alpha: .5 * shine, add: true })
        spot(here('over/sky'), { lamp: true, tint: [shine, shine, shine] })
        behindWater()
      }
      strings()
      for (const h of hung) if (h.lamp) swing(h)
      const far = 1 - clamp(world.out * 4, 0, 1)
      spot(here('hang/dots'), { lamp: true, tint: [far, far, far] })
    })
    paint.wet({ time: clock, rough: world.gust, mask, count: streaks, poles, hues, edge })
    paint.back(() => {
      if (scene.arch) onWater()
      else for (const f of [...folk].sort((a, b) => place(a)[1] - place(b)[1])) walker(f)
      for (const c of stage) spot(c.name + '/' + c.pose, { dull: true, dy: riding() })
      vapour()
      for (const h of hung) if (!h.lamp && !scene.near.test(h.name)) swing(h)
      wetness(false)
    })
    // When he frowns we look at him.
    const eye = world.place === 'catfish' ? .7 * Math.max(table.omen, world.face === 'open' ? 1 : 0) : 0
    paint.far({ mask, soft: scene.soft * (1 - eye), dim: scene.dim * (1 - .6 * eye), fog: scene.fog, haze: scene.haze, edge })
    paint.back(() => { for (const f of floats) if (f.reed) pen.put(f.name, f.x, f.y, { ay: 1, dull: true, lean: .05 * Math.sin(clock * .9 + f.seed) + .16 * wind(f.x), tint: [.8, .8, .86] }) })
    // And this is close to us: the table, and what hangs from above.
    paint.slide(0)
    paint.back(() => {
      const wood = art(here('table'))
      if (!wood) return
      if (L < 0) pen.put(here('plank'), L, wood.oy, { ax: 0, ay: 0, sx: -L / 20, tint: [.86, .86, .9] })
      if (R > 1536) pen.put(here('plank'), 1536, wood.oy, { ax: 0, ay: 0, sx: (R - 1536) / 20, tint: [.86, .86, .9] })
      spot(here('table'))
    })
    paint.wet({ time: clock, rough: world.gust, mask, count: streaks, poles, hues, edge, table: true })
    paint.back(() => {
      const burn = 1 + .06 * Math.sin(clock * 7.3) - .4 * world.out
      for (const h of hung) if (!h.lamp && scene.near.test(h.name) && world.lift < .98) swing(h, Math.max(0, T) - 230 * smooth(world.lift))
      for (const s of strands) strand(s)
      for (const name of list(here('hang/ours'))) spot(name, { lamp: true, tint: [burn, burn, burn] })
      wetness(true)
    })
    paint.front()
  }
  // The far bank, the bridge, and what's below the surface.
  function behindWater() {
    for (const f of folk) crosser(f)
    spot(here('over/bridge'), { dull: true })
    const body = here('under/body')
    if (art(body)) {
      spot(body, { dull: true, alpha: .5 })
      const paddle = Math.sin(clock * .7)
      for (const [i, side] of [[0, 1], [1, -1]]) {
        const name = here('under/fin/' + i), p = art(name)
        if (p) pen.put(name, side > 0 ? p.ox + p.w : p.ox, p.oy, { ax: side > 0 ? 1 : 0, ay: 0, dull: true, alpha: .55, turn: side * .07 * paddle, sy: 1 + .05 * paddle })
      }
    }
    if (art(here('fish'))) {
      spot(here('fish'), { dy: -up })
      // On a wide phone his whiskers go on beyond the picture.
      if (L < 0) pen.put(here('over/whisker-left'), 0, art(here('fish')).oy - up, { ax: 0, ay: 0, flip: true, dull: true, tint: [.7, .7, .78] })
      if (R > 1536) pen.put(here('over/whisker-right'), 1536, art(here('fish')).oy - up, { ax: 1, ay: 0, flip: true, dull: true, tint: [.7, .7, .78] })
      if (world.face) spot(here('face/' + world.face), { dy: -up })
      spot(here('village'), { dy: -up })
      for (const f of folk) crosser(f)
    }
    for (const k of koi) {
      const size = lerp(.62, 1, clamp((k.y - 372) / 170, 0, 1)), name = k.name + '/' + [0, 1, 2, 3, 2, 1][Math.floor(k.t * 5) % 6]
      pen.put(name, k.x, k.y, { scale: size, flip: k.right, dull: true, alpha: .85, tint: [.82, .92, .95] })
    }
  }
  function onWater() {
    for (const g of glints) {
      const t = g.age / g.life
      pen.put('soft/dot', g.x + g.v * g.age, g.y, { sx: g.w * (.5 + .5 * Math.sin(t * Math.PI)) / 8, sy: 2.5 / 8, tint: scene.glints, alpha: .26 * Math.sin(t * Math.PI), dull: true })
    }
    // Little waves around the big fish, wider when he breathes out.
    if (scene.shore) {
      const [x0, x1, y] = scene.shore
      for (let i = 0; i < 30; i++) {
        const x = lerp(x0, x1, (i + .5) / 30) + 9 * Math.sin(clock * .5 + i * 2.7), w = 24 + 15 * Math.sin(clock * .9 + i * 1.9) - up
        pen.put('soft/dot', x, y + grid * (i % 3), { sx: w / 8, sy: 2.5 / 8, tint: scene.glints, alpha: .2 + .16 * Math.sin(clock * 1.1 + i * 2.3), dull: true })
      }
    }
    for (const m of mist) pen.put('soft/spot', m.x, scene.bank + m.y, { sx: 3.4 * m.k, sy: .5 * m.k, tint: scene.mist, alpha: .16 })
    const all = [...floats.filter(f => !f.reed), ...boats].sort((a, b) => a.y - b.y)
    for (const f of all) {
      if (f.row !== undefined) {
        const pose = f.far ? 0 : [0, 1, 2, 1][Math.floor(f.row) % 4]
        pen.put(f.name + '/' + Math.min(pose, f.n - 1), f.x + drift(f.seed, f.far ? 60 : 22), f.y + bob(f.seed), { ay: 1, dull: true })
      } else pen.put(f.name, f.x + drift(f.seed, f.lamp ? 12 : 5), f.y + bob(f.seed), { ay: 1, ...(f.lamp ? glowing(f.burn) : { dull: true }) })
    }
  }
  function vapour() {
    for (const m of steam) {
      const t = m.age / 2.6
      pen.put('soft/puff', m.x + 26 * Math.sin(m.age * 1.3 + m.seed) + 90 * t * world.gust * way, m.y + riding() - 170 * t, { scale: m.k + 1.1 * t, turn: m.seed + m.age * .4, tint: m.tint, alpha: .3 * Math.min(1, t * 5, (1 - t) * 3) })
    }
  }
  // Each of the three cats on the river sits in a boat, and it rocks with them.
  function seat(slot, sway) {
    const name = here('seat/' + slot), p = art(name)
    if (p) pen.put(name, p.ox + p.w / 2, p.oy + p.h, { ay: 1, ...sway })
  }
  function wetness(near) {
    for (const r of rings) if (!r.near === !near) pen.put('soft/ring', r.x, r.y, { scale: (.25 + .8 * r.age / .5) * (near ? .9 : .3 + .5 * (r.y - 430) / 312), alpha: .5 * (1 - r.age / .5) })
    for (const d of drops) if (!d.near === !near && d.y > T - 40) pen.put('soft/dot', d.x, d.y, { sx: 2.5 / 8, sy: (near ? 34 : 14 + 14 * (d.end - 430) / 312) / 8, tint: near ? [.66, .78, .95] : [.5, .6, .82], alpha: near ? .6 : .5 })
  }
  const glowing = burn => burn > .3 ? { lamp: true, tint: [burn, burn, burn].map(v => Math.min(1.08, .72 + .3 * v)) } : { tint: [.42, .38, .5] }
  function swing(h, higher = 0) {
    pen.put(h.name, h.x, h.y + higher + riding(), { ay: 0, turn: -h.a, ...(h.lamp ? glowing(h.burn) : { dull: true }) })
  }
  function strand(s) {
    let x = s.x
    s.parts.forEach(({ name, p }, j) => {
      const far = Math.min(j, 6), push = p.h * ((.035 + .012 * far) * Math.sin(clock * .8 + s.seed - j * .5) + (.1 + .03 * far) * wind(s.x, .1 * j))
      pen.put(name, x + p.ox - s.x, p.oy + Math.max(0, T), { ax: 0, ay: 0, lean: -push / p.h, tint: [.82, .82, .86], dull: true })
      x += push
    })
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
    const [x, y, k] = place(f), name = here('walk/' + f.who + '/' + (f.stay > 0 ? 1 : Math.floor(f.step) % 4))
    if (!art(name)) return
    const fade = Math.min(1, f.t * 12, (1 - f.t) * 12)
    pen.put(name, x, y - 2, { ay: 1, scale: k, sy: -1, mirror: true, alpha: .3 * fade })
    pen.put(name, x, y, { ay: 1, scale: k, alpha: fade, dull: true, tint: [.78, .78, .92].map(v => lerp(v, v * .62, f.t)) })
  }
  // Over the bridge they walk from one side to the other.
  function crosser(f) {
    const name = here('walk/' + f.who + '/' + (f.stay > 0 ? 1 : Math.floor(f.step) % 4)), n = scene.arch.length - 1, at = clamp(f.t, 0, .9999) * n, i = Math.floor(at)
    if (!art(name)) return
    const [ax, ay] = scene.arch[i], [bx, by] = scene.arch[i + 1]
    pen.put(name, lerp(ax, bx, at - i), lerp(ay, by, at - i) + riding(), { ay: 1, flip: !f.right, alpha: Math.min(1, f.t * 14, (1 - f.t) * 14), dull: true })
  }
  // What stands on the table and is tall: teapot, bottle, chopsticks.
  function front() {
    const all = list(here('tall/'))
    if (all.length) paint.back(() => { for (const name of all) spot(name, { dull: true }) })
    paint.front()
  }
  return world
}
