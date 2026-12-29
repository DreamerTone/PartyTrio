// A save point is just this object. One tick consumes three button samples.
// A null sample delegates those buttons to the corresponding local bot.
function newFight(seed = 0x50494552) {
  return {
    tick: 0, seed, fry: newFry(), events: [],
    gulls: [newGull(0, 204, 1), newGull(1, 456, -1), newGull(2, 104, 1)],
    brains: [newBrain(0), newBrain(1), newBrain(2)],
    pursuer: 0, pursuitUntil: 0, nextRush: 0
  }
}

function randomFight(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}

function emit(s, actor, type, value = 0) {
  s.events.push({ id: actor.id ?? -1, type, x: actor.x, y: actor.y, value })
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
  emit(s, g, 'bonk', dir)
  if (g.id === 0 && attacker !== 0) s.nextRush = s.tick + 410
}

function resolveAttack(s, a) {
  if (a.freeze || (a.mode !== 'dive' && a.mode !== 'lunge')) return
  const diving = a.mode === 'dive'
  let target, nearest = diving ? 54 : 59
  // Sweep forward from the chest through the beak, never behind the tail.
  for (const g of s.gulls) {
    if (g === a || g.shield || g.freeze || g.mode === 'hit' || g.mode === 'dizzy') continue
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
  s.tick++
  s.events.length = 0
  // Decide before anyone moves. No bot sees a later state than a human.
  for (const g of s.gulls) {
    if (!inputs[g.id]) botButtons(s, g, s.brains[g.id])
  }
  for (const g of s.gulls) stepGull(s, g, inputs[g.id] || s.brains[g.id].input)
  stepFry(s)
  for (const g of s.gulls) resolveAttack(s, g)
  return s.events
}
