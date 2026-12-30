// A guest has a place on the sand even after the kitchen reuses the seat.
function makeGuests(f, place, controls) {
  const leaving = [], seats = stage.seats.map(() => ({}))
  const jump = .68
  let kitchen
  function reset() {
    leaving.length = 0
    for (const seat of seats) seat.since = null
  }

  // Put their feet in the strip of sand above the touch controls. The land
  // moves right, with a slightly different speed at each depth.
  function spot(i) {
    const right = controls.view.right - f.margin, bottom = controls.view.bottom - f.rise
    const y = clamp(bottom - (controls.mode === 'touch' ? 83 : 24) + (i - 1) * 7, 309, 405)
    return { x: Math.min(644, right - 38) + (i - 1) * 6, y, right }
  }

  // Aim for open ground. The previous guest is still moving while the next
  // one jumps. Leave room for both tails when the screen is wide enough.
  function landing(i, time, left) {
    const sand = spot(i)
    if (!leaving.length) return sand
    const others = leaving.map(a => (a.x ?? a.sand.x) +
      Math.max(0, time + left - Math.max(time, a.at)) * stroll * place.speed * passing(a.sand.y))
    const near = Math.min(592, sand.right - 53), far = Math.min(734, sand.right - 34)
    let room = -1
    for (let x = near; x <= far; x++) {
      const gap = Math.min(62, ...others.map(other => Math.abs(x - other)))
      if (gap > room) {
        room = gap
        sand.x = x
      }
    }
    return sand
  }

  function update(s, time, overAge) {
    if (kitchen !== s) {
      kitchen = s
      reset()
    }
    for (let i = 0; i < s.guests.length; i++) {
      const g = s.guests[i], seat = seats[i]
      if (g.at === 'gone' || (seat.since === g.since && seat.at === g.at)) continue
      if (g.at === 'wait') {
        const sand = spot(i), run = sand.right < 650
        const wait = run ? .5 : 1.05
        const elapsed = (s.tick - g.since) / second
        // Start beside the trailing edge of the shell on wide screens.
        Object.assign(seat, { since: g.since, at: g.at, sand, run, wait,
          travel: place.travel - elapsed * stroll * place.speed, land: wait + jump })
        continue
      }
      const left = (g.since - s.tick) / second - overAge
      const angry = g.at === 'storm', duration = angry ? .54 : .74
      if (left > duration) continue
      seat.since = g.since
      seat.at = g.at
      if (leaving.length === 4) leaving.shift()
      leaving.push({ name: guestNames[g.kind], from: g.x, sand: landing(i, time, left), angry, duration, at: time + left, lift: place.lift })
    }
    for (let i = leaving.length - 1; i >= 0; i--) {
      const a = leaving[i], age = time - a.at
      if (age < 0) continue
      a.travel ??= place.travel - age * stroll * place.speed
      a.x = a.sand.x + (place.travel - a.travel) * passing(a.sand.y)
      if (a.x > f.width - f.margin + 40) leaving.splice(i, 1)
    }
  }

  function cross(x, y, face, time) {
    f.put('ui/cross', x + 15, y - Math.min(53, atlas[face][5] + 4) + Math.sin(time * 9))
  }

  function deck(s, time) {
    s.guests.forEach((g, i) => {
      const seat = seats[i]
      if (g.at === 'gone' || (g.at !== 'wait' && seat.since === g.since && seat.at === g.at)) return
      const name = guestNames[g.kind], y = stage.floor + place.lift
      let x = g.x, pose = 'wait'
      if (g.at === 'wait') {
        if ((s.tick - g.since) / second < seat.land) return
        if (g.no || g.left < g.patience * .25) pose = 'cross'
        else if ((time * 1.1 + i * .7) % 3.4 < .14) pose = 'blink'
      } else if (g.at === 'eat') {
        const left = (g.since - s.tick) / second
        pose = left > 2.1 ? 'open' : left > .95 && Math.floor(time * 7) % 2 ? 'chew' : 'happy'
      } else {
        pose = 'storm'
        x += Math.sin(time * 60) * .9
      }
      f.shade(x, y, 20, 3, .8)
      const face = name + '/' + pose
      f.put(face, x, y)
      if (pose === 'cross' || pose === 'storm') cross(x, y, face, time)
    })
  }

  function dust(x, y, age, mirror) {
    if (age >= 0 && age < .36) f.put('ui/dust' + Math.floor(age * 6 / .36), x, y - 10, mirror)
  }

  function arrive(s, g, seat) {
    const age = (s.tick - g.since) / second
    if (age >= seat.land) return
    const { sand, wait, run, travel } = seat
    const t = clamp((age - wait) / jump, 0, 1)
    let x = sand.x + (g.x - sand.x) * t
    let y = sand.y + (stage.floor + place.lift - sand.y) * t - 4 * 104 * t * (1 - t)
    let pose = 'hop'
    if (age < wait) {
      if (run) {
        x = sand.right + 36 + (sand.x - sand.right - 36) * (age / wait)
        const step = Math.abs(Math.sin(Math.PI * 6 * age))
        y -= step * 6
        if (step < .55) pose = 'wait'
      } else {
        x = sand.x - (wait * stroll - (place.travel - travel)) * passing(sand.y)
        pose = age < .12 || age > .92 ? 'wait' : Math.floor(age * 6) % 2 ? 'happy' : 'hop'
        y -= 2 * Math.abs(Math.sin(age * Math.PI * 3))
      }
    }
    if (t < .3) f.shade(x, sand.y, 21 - t * 38, 3, .85 * (1 - t / .3))
    f.put(guestNames[g.kind] + '/' + pose, x, y)
  }

  function goodbye(a, time) {
    const { name, sand, angry, duration } = a, age = time - a.at
    if (age < 0) {
      const t = clamp(1 + age / duration, 0, 1), floor = stage.floor + a.lift
      const x = a.from + (sand.x - a.from) * t
      const y = floor + (sand.y - floor) * t - 4 * (angry ? 61 : 94) * t * (1 - t)
      if (t > .7) f.shade(sand.x, sand.y, 10 + 12 * t, 3, .85 * smooth(.7, 1, t))
      f.put(name + '/hop', x, y, true)
      return
    }
    const { x } = a, y = sand.y, beat = angry ? .24 : .34
    const step = Math.max(0, (age - .13) / beat)
    const t = step % 1, height = angry ? 8 : step < 1 ? 23 : 15
    const up = step < 2 ? 4 * t * (1 - t) * height : 0
    const face = name + (angry ? '/storm' : '/happy')
    f.shade(x, y, 21 - up * .27, 3, .85)
    f.put(face, x, y - up, age < .09)
    dust(x + 11, y, age, false)
    if (angry) {
      dust(x - 12, y, age, true)
      dust(x - 10, y, age - .13 - beat, true)
      dust(x + 10, y, age - .13 - 2 * beat, false)
      if (step < 2) cross(x, y - up, face, time)
    }
  }

  function sand(s, time) {
    for (const a of leaving) goodbye(a, time)
    s.guests.forEach((g, i) => {
      if (g.at === 'wait') arrive(s, g, seats[i])
    })
  }
  return { reset, update, deck, sand, seats }
}
