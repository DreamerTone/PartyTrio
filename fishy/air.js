// What drifts through the air: drops and rings in the rain, petals and mist
// on the river, fireflies around the big fish. Steam rises from the pots.
function makeAir(pen, table) {
  const bits = [], most = 150
  let clock = 0, spare = 0, bolt = -99
  const air = { update, behind, before, thunder: () => { bolt = clock }, get flash() { const t = clock - bolt; return t < .5 ? Math.max(0, Math.sin(t * 26)) * (1 - t * 2) * .8 : 0 }, bits }
  const add = o => { if (bits.length < most) bits.push({ age: 0, seed: Math.random() * 9, ...o }) }
  const any = (a, b) => a + (b - a) * Math.random()

  const makers = {
    alley() {},
    river(n) { if (n % 14 === 0) add({ kind: 'petal', x: any(-40, 1200), y: any(-20, 60), life: 9, front: Math.random() < .35 }) },
    catfish(n) { if (n % 11 === 0) add({ kind: 'fly', x: any(20, 1516), y: any(180, 640), life: any(4, 8), front: Math.random() < .3 }) }
  }
  let count = 0
  function update(seconds) {
    clock += seconds
    spare += seconds * (pen.place === 'alley' ? 24 * Math.min(2, table.rainy) : 24)
    for (; spare >= 1; spare--) makers[pen.place]?.(count++)
    for (let i = bits.length; i--;) if ((bits[i].age += seconds) >= bits[i].life) bits.splice(i, 1)
  }

  function one(b) {
    const t = b.age / b.life, fade = Math.min(1, t * 5, (1 - t) * 4), dim = 1 - table.shade * .7
    switch (b.kind) {
      case 'ring': return pen.put('soft/ring', b.x, b.y, { scale: (b.small ? .35 : .6) + t * (b.small ? .5 : .8), alpha: .55 * (1 - t) })
      case 'drop': return pen.put('soft/drop', b.x, b.y + 1700 * t * t, { alpha: .8 * fade })
      case 'steam': return pen.put('soft/puff', b.x + 26 * Math.sin(b.age * 1.3 + b.seed) + 18 * t, b.y - (b.small ? 90 : 170) * t, { scale: (b.small ? .25 : .5) + t * (b.small ? .5 : 1.1), turn: b.seed + b.age * .4, tint: b.tint, alpha: (b.small ? .3 : .26) * fade })
      case 'mist': return pen.put('soft/spot', b.x + 60 * b.age * .5, b.y + 8 * Math.sin(b.age * .5 + b.seed), { sx: 5.2, sy: .9, tint: b.tint, alpha: .2 * fade })
      case 'petal': return pen.put('soft/petal', b.x + b.age * 46 + 30 * Math.sin(b.age * 1.4 + b.seed), b.y + b.age * 84, { sx: Math.cos(b.age * 2.7 + b.seed), turn: b.age * .9 + b.seed, scale: b.front ? 1.25 : .8, alpha: fade })
      case 'glint': return pen.put('soft/spot', b.x, b.y, { sx: .24, sy: .05, tint: [1, .9, .6], alpha: .9 * Math.sin(t * Math.PI) * dim, add: true })
      case 'fly': {
        const x = b.x + 70 * Math.sin(b.age * .7 + b.seed) + 26 * Math.sin(b.age * 1.9 + b.seed * 3), y = b.y + 34 * Math.cos(b.age * .9 + b.seed * 2), glow = fade * (.45 + .55 * Math.max(0, Math.sin(b.age * 2.6 + b.seed)))
        b.px = x
        b.py = y
        b.shine = glow
        pen.put('soft/spot', x, y, { scale: .34, tint: [.75, 1, .3], alpha: .55 * glow, add: true })
        return pen.put('soft/dot', x, y, { scale: .6, tint: [.95, 1, .55], alpha: glow })
      }
    }
  }
  function behind() { for (const b of bits) if (!b.front) one(b) }
  function before() { for (const b of bits) if (b.front) one(b) }
  return air
}
