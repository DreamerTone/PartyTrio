// A hopping arrow over the thing to go to next. It asks the helpers' own brain
// what it would do in the player's place, so nobody has to read any rules.
// Whoever has done a thing three times doesn't see it for that any more, unless
// he hasn't got anything done for a while.
function makeTutor() {
  const brain = newHelper(0), tutor = { draw, reset, brain, known: {}, act: '', x: 0, y: 0, shown: 0, ready: false }
  let hands = 0, thought = 0, chosen = 0, last = 0, idle = 0, seat = -1
  const carrying = c => c.food >= 0 ? 1 : c.plate >= 0 ? 2 : c.gear ? 3 : 0

  try { tutor.known = JSON.parse(localStorage.getItem('stack-known')) ?? {} } catch {}

  function reset() {
    tutor.known = {}
    tutor.shown = thought = chosen = last = idle = 0
    brain.act = ''
  }

  function there(s, b) {
    if (b.act === 'fetch') {
      if (b.target < 0) return s.foods[-1 - b.target].at === 'floor' && s.foods[-1 - b.target].kind === b.kind
      return s.line.kinds[b.target % 16] === b.kind && b.target >= s.line.last && lineX(s, b.target) > 180
    }
    if (b.act === 'take') return !!s.grill[b.target].kind
    if (b.act === 'cook') return !s.grill[b.target].kind
    if (b.act === 'stack' || b.act === 'pile' || b.act === 'near' || b.act === 'lift' || b.act === 'fix') return usable(s.plates[b.target])
    return true
  }

  // Where the arrow goes: x, y of its tip, and whether it points up.
  function spot(s, b) {
    const p = s.plates[b.target], g = s.grill[b.target]
    switch (b.act) {
      case 'fetch':
        if (b.target >= 0) return [lineX(s, b.target), stage.line.y + 34, true]
        return [s.foods[-1 - b.target].x, s.foods[-1 - b.target].y - 18]
      case 'take': case 'cook': return [g.x, g.y - grillHeight - 22]
      case 'stack': case 'near': case 'pile': case 'lift': case 'fix': return [stackTop(p).x, stackTop(p).y - 30]
      case 'serve': return [b.goal - 18, stage.floor - 66]
      case 'home': case 'tray': return [b.goal, stage.floor - 12]
      case 'feed': case 'dump': return [stage.mouth, stage.floor - 16]
      case 'place': return [b.goal, (b.high ? stage.lofts[0].y : stage.floor) - 62]
    }
  }

  // Would pressing the big button now do what the arrow is about? Then it glows.
  function fits(s, c, b, now) {
    const near = Math.abs(c.x + 12 * c.facing - b.goal)
    switch (b.act) {
      case 'fetch': return b.target >= 0 ? now.act === 'line' && s.line.kinds[now.i % 16] === b.kind : now.act === 'food' && s.foods[now.i].kind === b.kind
      case 'take': return now.act === 'take' && now.i === b.target
      case 'cook': return now.act === 'grill'
      case 'stack': case 'pile': return now.act === 'stack' && now.i === b.target
      case 'lift': case 'fix': return now.act === 'plate' && now.i === b.target
      case 'home': case 'tray': return now.act === 'down' && near < 16
      case 'feed': case 'dump': return now.act === 'feed'
      case 'place': return now.act === 'set'
    }
    return false
  }

  function think(s, c, time) {
    const old = { ...brain }, now = carrying(c)
    brain.eager = brain.beginner = true
    brain.tries = 0
    decide(s, c, brain)
    // In his paws is something nobody needs any more: the tortoise loves it.
    if (now !== 1 || !['idle', 'near', 'toss'].includes(brain.act)) idle = time
    else if (time - idle > (brain.act === 'near' ? 7 : 1.5) || time < idle) Object.assign(brain, { act: 'feed', goal: stage.mouth, target: -1 })
    // Stay with one thing for a moment instead of jumping between two.
    if (old.act && old.act !== 'idle' && old.act !== 'near' && (old.act !== brain.act || old.target !== brain.target) && Math.abs(time - chosen) < 2.2 && there(s, old)) Object.assign(brain, old)
    else if (old.act !== brain.act || old.target !== brain.target) chosen = time
  }

  function draw(s, id, time, seconds = 0) {
    const c = s.cooks[id], now = carrying(c), presents = s.choosing === 1 && !now
    if (id !== seat || time < last) {
      seat = id
      last = time
      hands = now
    }
    if (now !== hands) {
      // Something was picked up, put down or handed over: one lesson learned.
      const lesson = hands || !s.gear || now !== 3 ? brain.act : 'gift'
      if (lesson && lesson !== 'idle') tutor.known[lesson] = (tutor.known[lesson] ?? 0) + 1
      try { localStorage.setItem('stack-known', JSON.stringify(tutor.known)) } catch {}
      hands = now
      last = time
      thought = 0
      brain.act = ''
    }
    if (time > thought || time < thought - 1) {
      thought = time + .3
      think(s, c, time)
    }
    const button = whatNow(s, c)
    tutor.ready = presents ? button.act === 'gift' : fits(s, c, brain, button)
    if (presents) {
      if ((tutor.known.gift ?? 0) < 3) for (const g of s.gifts) if (g.kind) point(g.x, g.y - 70, false, time + g.x, 1)
      tutor.shown = 0
      return
    }
    const at = spot(s, brain), needed = (tutor.known[brain.act] ?? 0) < 3 || time - last > 6
    // On a keyboard or controller the key itself shows up once he's there.
    const arrived = controls.mode !== 'touch' && button.act && at && Math.abs(at[0] - c.x) < 24
    const show = at && needed && !arrived
    tutor.ready &&= !!needed
    if (show) {
      if (tutor.shown < .05) [tutor.x, tutor.y] = at
      const ease = Math.min(1, seconds * 11)
      tutor.x += (at[0] - tutor.x) * ease
      tutor.y += (at[1] - tutor.y) * ease
      tutor.up = !!at[2]
      tutor.act = brain.act
    }
    tutor.shown = clamp(tutor.shown + (show ? 5 : -7) * seconds, 0, 1)
    if (tutor.shown > .05) point(tutor.x, tutor.y, tutor.up, time, tutor.shown)
  }

  function point(x, y, up, time, shown) {
    const hop = Math.round(4 * Math.abs(Math.sin(time * 4.5)))
    picture.put(up ? 'ui/arrowUp' : 'ui/arrowDown', x, y + (up ? hop : -hop) + place.lift, false, 1, .1 + .1 * Math.sin(time * 9), 1 - Math.round(shown * 4) / 4)
  }
  return tutor
}
const tutor = makeTutor()
