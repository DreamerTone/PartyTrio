const fryTicks = 3 * 240, fullBox = 8 * fryTicks

// A save point is just this object. One tick consumes three button samples.
// A null sample delegates those buttons to the corresponding local bot.
function newFight(seed = 0x50494552, rematch = false, people = [true, false, false], ease = 0) {
  return {
    tick: 0, seed, people: [...people], fry: newFry(rematch), events: [],
    scores: [0, 0, 0], winner: -1, live: false, ease,
    gulls: [246, 406, 326].map((x, id) => newGull(id, x, id ? -1 : 1, people[id])),
    brains: [newBrain(0), newBrain(1), newBrain(2)],
    pursuer: 0, pursuitUntil: 0, nextRush: 0
  }
}

function setPerson(s, id, active) {
  if (s.people[id] === active) return
  s.people[id] = active
  s.gulls[id].marker = active ? 960 : 0
  s.pursuitUntil = 0
  if (!active) s.brains[id] = newBrain(id)
}

function randomFight(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}

function emit(s, actor, type, value = 0) {
  const event = { id: actor.id ?? -1, type, x: actor.x, y: actor.y, value }
  s.events.push(event)
  return event
}

function disabled(g) {
  return g.freeze || g.mode === 'dizzy' || g.mode === 'hit' || g.mode === 'stuck'
}

function strikeGull(s, g, dir, attacker) {
  if (s.fry.owner === g.id) spillFry(s, g)
  setMove(g, 'hit')
  g.vx = 230 * dir
  g.vy = -190
  g.facing = -dir
  g.grounded = g.jumping = false
  g.apex = g.y
  g.coyote = g.glide = g.skid = g.buffer = g.stroke = g.distance = 0
  g.freeze = 14
  g.shield = 720
  const hit = emit(s, g, 'bonk', dir)
  hit.attacker = attacker
  hit.kind = s.fry.projectile === attacker ? 'throw' : s.gulls[attacker].mode
  if (s.people[g.id] && !s.people[attacker]) s.nextRush = s.tick + 1510
}

function resolveAttack(s, a) {
  if (a.freeze || (a.mode !== 'dive' && a.mode !== 'lunge')) return
  const diving = a.mode === 'dive'
  let target, nearest = diving ? 54 : 59
  // Sweep forward from the chest through the beak, never behind the tail.
  for (const g of s.gulls) {
    if (!s.live || g === a || g.shield || g.freeze || g.mode === 'hit' || g.mode === 'dizzy') continue
    const distance = (g.x - a.x) * a.facing
    const drop = g.y - a.y
    if (distance < -6 || distance > nearest || drop < -27 || drop > (diving ? 42 : 31)) continue
    target = g
    nearest = distance
  }
  if (target) {
    strikeGull(s, target, Math.sign(target.x - a.x) || a.facing, a.id)
    a.freeze = 14
    a.impact = a.mode
    if (diving) {
      setMove(a, 'free')
      a.vy = -Math.sqrt(2 * rise * 40)
      a.vx = 100 * a.facing
      a.flaps = Math.max(0, a.flaps - 1)
      a.apex = a.y
    } else {
      setMove(a, 'brake', 34)
      a.vx = a.facing * 100
    }
  } else if (diving && a.y >= below(a.x, a.y).y) {
    a.vx = a.vy = a.flaps = 0
    a.grounded = true
    setMove(a, 'stuck', 108)
    emit(s, a, 'stuck')
  }
}

function stepFight(s, inputs) {
  s.events.length = 0
  if (s.winner >= 0) return s.events
  s.tick++
  const previous = s.fry.owner
  // Decide before anyone moves. No bot sees a later state than a human.
  for (const g of s.gulls) {
    if (!inputs[g.id]) botButtons(s, g, s.brains[g.id])
  }
  for (const g of s.gulls) stepGull(s, g, inputs[g.id] || s.brains[g.id].input)
  stepFry(s)
  for (const g of s.gulls) resolveAttack(s, g)
  const holder = s.fry.owner
  if (previous >= 0 && holder !== previous && s.scores[previous] >= 6 * fryTicks) {
    emit(s, s.gulls[previous], 'gasp')
  }
  if (holder >= 0) {
    const score = ++s.scores[holder]
    if (score % fryTicks === 0) emit(s, s.gulls[holder], 'fill', score / fryTicks)
    if (score === fullBox) s.winner = holder
  }
  return s.events
}
