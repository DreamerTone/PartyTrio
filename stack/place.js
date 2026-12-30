// The desert that passes by, the tortoise, and the shack on its back.
const horizon = 226, feet = 424, stroll = 24, sandTop = 236
const passing = y => (y - horizon) / (feet - horizon)
const chance = (lane, n) => {
  let h = Math.imul(lane * 7919 + n, 0x9E3779B1) ^ 0x5bd1e995
  h = Math.imul(h ^ h >>> 15, 0x85ebca6b)
  h = Math.imul(h ^ h >>> 13, 0xc2b2ae35)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}

// Rows of things standing on the sand, from far to near: base line, distance
// between spots, how often a spot is taken, and what can stand there.
const lanes = [
  { y: 243, gap: 46, full: .5, far: .24, what: ['bush1', 'cactus2', 'rock2', 'bush1', 'rock4'] },
  { y: 250, gap: 74, full: .55, far: .17, what: ['cactus2', 'bush0', 'rock1', 'cactus2', 'palm0'] },
  { y: 262, gap: 190, full: .8, far: .11, what: ['arch', 'cactus1', 'balance', 'cactus1', 'rock0', 'tree', 'palm1'] },
  { y: 284, gap: 120, full: .6, far: .06, what: ['cactus1', 'bush2', 'rock3', 'signpost', 'cactus0'] },
  { y: 312, gap: 104, full: .55, far: .02, what: ['cactus0', 'bush0', 'rock0', 'barrel0', 'flowers0', 'tree'] },
  { y: 344, gap: 132, full: .6, far: 0, what: ['ribs', 'bush2', 'barrel2', 'rock1', 'cactus1', 'flowers1', 'skull'] },
  { y: 384, gap: 118, full: .5, far: 0, what: ['bush0', 'flowers0', 'rock2', 'barrel1', 'pot', 'rock4', 'bush1'] }
]
const front = [
  { y: 440, gap: 96, full: .5, far: 0, what: ['flowers1', 'bush1', 'rock2', 'bush0', 'rock4'] },
  { y: 466, gap: 150, full: .62, far: 0, what: ['rock0', 'barrel2', 'rock3', 'bush2', 'barrel0', 'rock1'] }
]

function makePlace(f) {
  const marks = Object.keys(atlas).filter(name => name.startsWith('mark/')).map(name => ({ name, y: sandTop + atlas[name][6] }))
  const wide = name => atlas[name][2]
  const place = { travel: 0, gait: 0, speed: 1, lift: 0, wind: 0, wheel: 0, update, behind, below, shack, roof, before }

  let sparse = 0
  function update(s, seconds, quality = 0) {
    sparse = smooth(2, 3, quality)
    const walking = s.tortoise.at === 'walk' ? 1 : 0
    place.speed += clamp(walking - place.speed, -1.4 * seconds, .8 * seconds)
    place.travel += stroll * place.speed * seconds
    place.gait += place.speed * seconds
    place.wind += (s.wind / 150 - place.wind) * Math.min(1, 4 * seconds)
    place.wheel += seconds * (9 + 26 * Math.abs(place.wind))
    // The whole kitchen dips a little with every step.
    place.lift = Math.round(place.speed * 1.3 * Math.abs(Math.sin(Math.PI * place.gait)))
  }

  function strip(name, base, speed, far) {
    const i = f.put(name, 0, base, false, far), s = f.sprites
    s[i] = 0
    s[i + 2] = f.width
    f.bend(i, 4, Math.floor(-place.travel * speed - f.margin))
  }

  function things(list, lane0, edge = f.height) {
    list.forEach(({ y, gap, full, far, what }, k) => {
      const shift = place.travel * passing(y), first = Math.floor((-f.margin - 90 - shift) / gap), last = Math.floor((f.width - f.margin + 90 - shift) / gap)
      for (let n = first; n <= last; n++) {
        if (chance(lane0 + k, n) > full) continue
        // The same half of the scenery fades on every frame, with its shadow.
        const fade = (n + k) & 1 ? sparse : 0
        if (fade === 1) continue
        const name = 'land/' + what[Math.floor(chance(lane0 + k + 40, n) * what.length)], x = n * gap + chance(lane0 + k + 80, n) * gap * .8 + shift
        const base = y + Math.round(3 * chance(lane0 + k + 120, n))
        const width = wide(name)
        if (base + f.rise - Math.max(atlas[name][5], 12) >= edge) continue
        if (x + f.margin < -width || x + f.margin > f.width + width) continue
        if (base < 450) f.shade(x + 4, base - 1, width * .55 + 3, 3 + width * .04, .8 * (1 - far * 2) * (1 - fade))
        f.put(name, x, base, false, far, 0, fade)
      }
    })
  }

  // The tortoise walks to the left, so the land moves to the right.
  function behind(time, edge = f.height) {
    if (f.sky.moon[3] > .02) f.put('moon', f.sky.moon[0], f.sky.moon[1], false, .96, 0, 1 - f.sky.moon[3])
    for (let k = 0; k < 9; k++) {
      const gone = k % 3 ? f.sky.moon[3] : 0
      if (gone >= 1) continue
      const speed = .012 + .006 * (k % 4), span = f.width + 340, y = [70, 118, 54, 150, 96, 34, 134, 82, 160][k]
      const x = ((k * 197 + 90 + place.travel * speed * 2.2 + time * (1.4 + k % 3)) % span + span) % span - 170 - f.margin
      f.put('cloud/' + [0, 6, 2, 10, 4, 1, 8, 5, 12][k], x, y, k % 2 > 0, .94, 0, gone)
    }
    strip('range/far', 216, .03, .5)
    strip('range/near', 241, .075, .17)
    const i = f.put('sand', 0, sandTop), s = f.sprites
    s[i] = 0
    s[i + 2] = f.width
    s[i + 3] = Math.max(0, edge - s[i + 1])
    f.bend(i, 5, -place.travel / (feet - horizon), sandTop - horizon)
    if (sparse < 1) marks.forEach((m, k) => {
      if (m.y + f.rise - atlas[m.name][5] >= edge) return
      const span = 380 + 60 * (k % 5), shift = place.travel * passing(m.y), half = 170
      for (let n = Math.floor((-f.margin - half - shift) / span); n <= Math.floor((f.width - f.margin + half - shift) / span); n++) {
        if (chance(k + 200, n) < .3) continue
        const x = n * span + chance(k + 260, n) * span * .7 + shift
        if (x + f.margin < -half || x + f.margin > f.width + half) continue
        f.put(m.name, x, m.y, chance(k + 320, n) > .5, m.y < 262 ? .16 : 0, 0, sparse)
      }
    })
    things(lanes, 0, edge)
  }

  // Feet stand still on the sand while the body moves on, then swing forward.
  function leg(name, x, y, phase) {
    const t = ((place.gait / 2 + phase) % 1 + 1) % 1, stance = .66, reach = 14
    const shift = t < stance ? -reach + 2 * reach * t / stance : reach - 2 * reach * smooth(0, 1, (t - stance) / (1 - stance))
    const up = t < stance ? 0 : 9 * Math.sin(Math.PI * (t - stance) / (1 - stance)) * place.speed
    const a = atlas[name], i = f.put(name, x, y + place.lift), s = f.sprites
    s[i + 3] = a[3] - Math.round(up) - place.lift
    f.bend(i, 1, shift, 0, 18)
    // A leg cycles every two seconds. Follow the toe as the ground moves
    // underneath it, even when the walk slows or resumes after supper.
    if (t < .25 && place.speed > .1) f.put('ui/dust' + Math.floor(t * 24), x + shift - 12, y - 11)
  }

  function below(s, time, head) {
    f.shade(330, 425, 262, 12, 1, 3)
    leg('leg/farHind', 393, 419, .62)
    leg('leg/farFront', 264, 418, .12)
    head()
    f.put('body', 0, place.lift)
    leg('leg/hind', 534, 423, .12)
    leg('leg/front', 162, 424, .62)
  }

  const strings = [[450, 72], [481, 80], [510, 83], [539, 83], [569, 78]]
  const colors = [[1, .34, .2], [1, .74, .42], [.3, .86, .78], [1, .74, .42], [1, .34, .2]]
  function shack(s, time) {
    const lift = place.lift
    f.put('wheel' + Math.floor(place.wheel) % 8, 165, 44 + lift)
    f.put('shack', 0, lift)
    const swing = Math.sin(time * 1.6) * .8 + place.wind * 3
    f.put('lamp', 213 + Math.round(swing * .7), 93 + lift)
    f.lamp(213, 112 + lift, 150, 1.05 * f.sky.lamps * (1 + .04 * Math.sin(time * 13)), 1, .66, .28)
    strings.forEach(([x, y], i) => {
      const dx = Math.round(Math.sin(time * 1.9 - i * .9) * (.6 + Math.abs(place.wind)) + place.wind * 2.6)
      f.put('lantern' + i, x + dx, y + lift)
      f.lamp(x + dx, y + 10 + lift, 118, .92 * f.sky.lamps * (1 + .03 * Math.sin(time * 9 + 2 * i)), ...colors[i])
    })
  }

  function roof(time) {
    f.bend(f.put('cloth', 0, place.lift), 2, time, Math.abs(place.wind), 0, 7)
  }

  function before() {
    things(front, 20)
  }
  return place
}
