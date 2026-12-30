// All day it walks and carries the kitchen. When the last guest is gone it
// stops, turns its head and is hungry. It opens and closes its mouth in time
// with the song, and only what arrives while it's open is swallowed.
const supper = { stop: 3 * second, time: 20 * second, beat: 2 * second, open: 1.5 * second }
const newTortoise = () => ({ at: 'walk', need: 0, full: 0, wish: 0, since: 0, left: 0, grumpy: false })
const hunger = s => Math.round(Math.min(64, 18 + 5 * s.day) * (.4 + .6 * persons(s)))
const mouthOpen = s => s.tortoise.at === 'hungry' && (s.tick - s.tortoise.since) % supper.beat < supper.open

function makeWish(s) {
  const foods = s.tray.filter(kind => kind && kind !== s.tortoise.wish && !isRaw(kind))
  s.tortoise.wish = foods[Math.floor(random(s) * foods.length)]
}

function stepTortoise(s) {
  const g = s.tortoise, age = s.tick - g.since
  const go = at => {
    g.at = at
    g.since = s.tick
  }
  switch (g.at) {
    case 'walk':
      if (!s.choosing && s.tick % stride === 0) step(s)
      if (s.choosing || s.seated < quota(s) || s.guests.some(o => o.at !== 'gone')) return
      Object.assign(g, { need: hunger(s), full: 0, left: supper.time })
      go('stop')
      return emit(s, 'dusk', stage.mouth, stage.floor)
    case 'stop':
      if (age < supper.stop) return
      go('hungry')
      makeWish(s)
      return emit(s, 'hungry', stage.mouth, stage.floor, g.need)
    case 'hungry':
      if (g.full >= g.need) {
        s.coins += 8 + s.day
        if (s.angry) heal(s)
        g.grumpy = false
        emit(s, 'fedup', stage.mouth, stage.floor, 8 + s.day)
        return go('happy')
      }
      if (--g.left > 0) return
      g.grumpy = true
      emit(s, 'sulk', stage.mouth, stage.floor)
      return go('cross')
    case 'happy': case 'cross':
      if (age < 3.5 * second) return
      go('walk')
      s.day++
      s.clock = 0
      emit(s, 'morning', 320, 0, s.day)
      bringGifts(s)
  }
}

function swallow(s, f, kind) {
  const g = s.tortoise
  if (g.at !== 'hungry') return emit(s, 'fed', stage.mouth, stage.floor, kind, -1, f.by)
  if (!mouthOpen(s)) return emit(s, 'boing', stage.mouth, stage.floor, kind, -1, f.by)
  const wish = kind === g.wish
  g.full = Math.min(g.need, g.full + (wish ? 3 : isBurnt(kind) || isRaw(kind) ? 0 : 1))
  emit(s, wish ? 'yum' : 'fed', stage.mouth, stage.floor, kind, -1, f.by)
  if (wish) makeWish(s)
}

function heal(s) {
  s.angry = Math.max(0, s.angry - 1)
  emit(s, 'heal', 320, stage.floor, s.angry)
}

// One heavy step a second. On rocky days, or when it went to bed hungry, it stomps.
const stride = second, rocky = day => day % 4 === 3
function step(s) {
  const left = s.tick / stride % 2, hard = rocky(s.day) || s.tortoise.grumpy
  for (const p of s.plates) if (p.count > 1) p.sway += (hard ? 38 : 13) * (left ? 1 : -1) * stackHeight(p) / 60
  emit(s, 'step', left ? 220 : 480, 398, hard ? 1 : 0)
}
