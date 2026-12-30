// All day it walks and carries the kitchen, and it swallows whatever the cooks
// throw over the front edge. When the last guest is gone it stops, stretches its
// neck and holds its mouth over the mat. The burger has to reach up to it.
const night = { stop: 5 * second, wait: 50 * second, breath: 8 * second }
const newTortoise = () => ({ at: 'walk', need: 0, since: 0, left: 0, breath: 0 })
const hunger = day => Math.min(174, 118 + 12 * day)
const supperTime = day => Math.max(30 * second, night.wait - 4 * second * day)

function stepTortoise(s) {
  const g = s.tortoise, age = s.tick - g.since
  const go = at => {
    g.at = at
    g.since = s.tick
  }
  switch (g.at) {
    case 'walk':
      if (!s.choosing && s.tick % stride === 0) step(s)
      if (s.choosing || s.clock < dayLength(s.day) || s.guests.some(o => o.at !== 'gone')) return
      Object.assign(g, { need: hunger(s.day), left: supperTime(s.day), breath: night.breath })
      go('stop')
      return emit(s, 'dusk', stage.tray, stage.floor)
    case 'stop':
      if (age < night.stop) return
      go('hungry')
      return emit(s, 'hungry', stage.tray, stage.floor, g.need)
    case 'hungry': {
      const p = s.plates.find(p => p.at === 'rest' && p.y === stage.floor && Math.abs(p.x - stage.tray) < 26 && stackHeight(p) >= g.need)
      if (p) {
        s.coins += 10 + p.count
        s.angry = Math.max(0, s.angry - 1)
        emit(s, 'chomp', stage.tray, stage.floor, p.count)
        emptyPlate(p)
        p.at = 'away'
        p.since = s.tick + 3 * second
        return go('happy')
      }
      if (--g.left <= 0) {
        shake(s, 90, 'sulk')
        if (++s.angry >= 3) s.winner = 3
        return go('cross')
      }
      if (--g.breath > 0) return
      g.breath = night.breath
      for (const p of s.plates) if (p.count) p.sway += 60 * Math.min(1, 160 / Math.max(60, Math.abs(p.x - stage.tray)))
      for (const f of s.foods) if (f.at === 'air') f.vx += 120
      return emit(s, 'snort', stage.tray, stage.floor)
    }
    case 'happy': case 'cross':
      if (age < 4 * second) return
      go('walk')
      s.day++
      s.clock = 0
      emit(s, 'morning', 320, 0, s.day)
      bringGifts(s)
  }
}

// One heavy step a second. On rocky days it swings whatever is being carried.
const stride = second, rocky = day => day % 4 === 3
function step(s) {
  const left = s.tick / stride % 2
  for (const p of s.plates) if (p.count && p.at === 'hand') p.sway += (rocky(s.day) ? 26 : 5) * (left ? 1 : -1)
  emit(s, 'step', left ? 220 : 480, 398, rocky(s.day) ? 1 : 0)
}

function shake(s, power, type) {
  for (const p of s.plates) if (p.count) p.sway += power * (random(s) < .5 ? -1 : 1)
  emit(s, type, stage.tray, stage.floor, power)
}
