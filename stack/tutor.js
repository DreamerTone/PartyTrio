// A hopping arrow over the thing to tap next. The rules know the next sensible
// tap (rules/hint.js), so nobody has to read anything. Whoever has done a thing
// three times doesn't see it for that any more, unless he hasn't done anything
// for a while.
function makeTutor() {
  const tutor = { draw, reset, did, known: {}, now: null, x: 0, y: 0, shown: 0 }
  let thought = 0, idle = 0
  try { tutor.known = JSON.parse(localStorage.getItem('stack-taps')) ?? {} } catch {}

  const lesson = (s, h) => h.what === hand.toss ? s.tortoise.at === 'hungry' ? 'feed' : isRaw(s.tray[h.which]) ? 'raw' : s.tray[h.which] === CROWN ? 'crown' : 'toss' :
    h.what === hand.turn ? s.grill[h.which].kept ? 'off' : !s.grill[h.which].kind || isBurnt(s.grill[h.which].kind) || lastSide(s.grill[h.which]) ? 'off' : 'flip' : h.what === hand.pat ? s.plates[h.which].wrong >= 0 ? 'wrong' : 'pat' : h.what === hand.choose ? 'choose' : 'shoo'
  function reset() {
    tutor.shown = thought = idle = 0
    tutor.now = null
  }
  // Every tap that was the right one counts as a lesson learned.
  function did(what, which) {
    idle = 0
    const h = tutor.now
    if (!h || h.what !== what || (h.which !== which && what !== hand.choose)) return
    const name = lesson(game.s, h)
    tutor.known[name] = (tutor.known[name] ?? 0) + 1
    try { localStorage.setItem('stack-taps', JSON.stringify(tutor.known)) } catch {}
    tutor.now = null
    thought = 0
  }

  // Where the tip of the arrow goes, on the glass.
  function spot(s, { what, which }) {
    if (closeup.on) return closeup.spot(s, { what, which })
    const at = (x, y) => [x + picture.margin, y + picture.rise + place.lift]
    if (what === hand.toss) { const p = tray.spot(which); return [p.x, p.y - 17] }
    if (what === hand.turn) return at(s.grill[which].x, stage.floor - 46)
    if (what === hand.pat) { const p = s.plates[which], top = towerTop(p); return at(top.x, top.y - 18) }
    if (what === hand.choose) { const g = s.gifts[which]; return at(g.x, g.y - 72) }
    return at(cast.birdAt.x, cast.birdAt.y - 44)
  }

  function draw(s, id, time, seconds = 0) {
    idle += seconds
    if (time > thought || time < thought - 1) {
      thought = time + .15
      const h = hint(s, id)
      tutor.now = h && { ...h }
    }
    const h = tutor.now
    let needed = h && !controls.drag && ((tutor.known[lesson(s, h)] ?? 0) < 3 || idle > 5)
    if (h?.what === hand.choose && needed) {
      for (const g of s.gifts) if (g.kind) point(g.x + picture.margin, g.y - 72 + picture.rise, time + g.x, 1)
      return
    }
    const goal = needed && spot(s, h)
    needed = !!goal
    if (needed) {
      const [x, y, up] = goal, far = Math.hypot(x - tutor.x, y - tutor.y) > 200
      if (closeup.on || tutor.shown < .05 || far) [tutor.x, tutor.y] = [x, y]
      const ease = Math.min(1, seconds * 16)
      tutor.x += (x - tutor.x) * ease
      tutor.y += (y - tutor.y) * ease
      tutor.up = !!up
    }
    tutor.shown = clamp(tutor.shown + (needed ? 6 : -8) * seconds, 0, 1)
    if (tutor.shown > .05 && (!closeup.on || needed)) point(tutor.x, tutor.y, time, tutor.shown, tutor.up)
  }
  function point(x, y, time, shown, up) {
    const hop = Math.round(5 * Math.abs(Math.sin(time * 5)))
    picture.put(up ? 'ui/arrowUp' : 'ui/arrowDown', x, up ? y + hop : y - hop, false, 1, .1 + .1 * Math.sin(time * 9), 1 - Math.round(shown * 4) / 4)
  }
  return tutor
}
