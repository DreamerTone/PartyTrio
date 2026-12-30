// What drifts through the air: drops and rings in the rain, petals and mist
// on the river, fireflies around the big fish. Steam rises from the pots.
function makeAir(pen, table) {
  const bits = [], most = 150
  let clock = 0, spare = 0, bolt = -99
  const air = { update, behind, before, thunder: () => { bolt = clock }, get flash() { const t = clock - bolt; return t < .5 ? Math.max(0, Math.sin(t * 26)) * (1 - t * 2) * .8 : 0 }, bits }
  const add = o => { if (bits.length < most) bits.push({ age: 0, seed: Math.random() * 9, ...o }) }
  const any = (a, b) => a + (b - a) * Math.random()

  const makers = {
    alley(n) {
      const wild = table.rainy
      if (n % 2 === 0 || wild > 1.5) add({ kind: 'ring', x: any(120, 1420), y: any(775, 1010), life: .5, front: true })
      if (n % 3 === 0) add({ kind: 'ring', x: any(430, 1060), y: any(470, 740), life: .45, small: true })
      if (n % 7 === 0) add({ kind: 'drop', x: [38, 122, 257, 374, 523, 625, 1192, 1411, 1465][Math.floor(any(0, 9))], y: any(60, 130), life: 1.1, front: true })
      if (n % 5 === 0) add({ kind: 'steam', x: any(320, 390), y: any(300, 330), life: 2.6, tint: [.95, .82, .7] })
      if (n % 13 === 0) add({ kind: 'steam', x: any(230, 330), y: 850, life: 1.6, tint: [.9, .85, .8], front: true, small: true })
    },
    river(n) {
      if (n % 11 === 0) add({ kind: 'petal', x: any(-40, 1200), y: any(-20, 60), life: 9, front: Math.random() < .5 })
      if (n % 26 === 0) add({ kind: 'mist', x: any(-200, 1300), y: any(180, 330), life: 11, tint: [1, .86, .84] })
      if (n % 17 === 0) add({ kind: 'steam', x: any(255, 300), y: 850, life: 1.7, tint: [1, .95, .9], front: true, small: true })
      if (n % 8 === 0) add({ kind: 'glint', x: any(20, 1516), y: any(240, 500), life: .8 })
    },
    catfish(n) {
      if (n % 9 === 0) add({ kind: 'fly', x: any(20, 1516), y: any(180, 740), life: any(4, 8), front: Math.random() < .35 })
      if (n % 24 === 0) add({ kind: 'mist', x: any(-200, 1300), y: any(430, 540), life: 12, tint: [.42, .56, .66] })
      if (n % 16 === 0) add({ kind: 'steam', x: Math.random() < .5 ? 486 : 1204, y: any(24, 50), life: 3, tint: [.62, .66, .74] })
      if (n % 9 === 4) add({ kind: 'glint', x: any(560, 960), y: any(505, 640), life: .8 })
    }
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
