// Each brain keeps a destination and a short sequence of planned taps.
// Between decisions a bot finishes those taps even if its target has moved.
function newBrain(id) {
  return {
    think: [86, 64, 93][id], owner: -1, goal: 320, dir: 0,
    jump: 0, boosts: 0, hold: 0, attack: 0, escape: 0, lane: 0, exit: 0,
    input: { direction: 0, pressed: false, held: false, action: false }
  }
}

function landingPoint(fry) {
  const f = { ...fry }
  for (let i = 0; i < 100 && f.rest < 0; i++) {
    const floor = travelFry(f, 1 / 60)
    if (floor) return { x: f.x, y: floor }
  }
  return { x: f.x, y: f.rest >= 0 ? f.rest : deck.y }
}

function planJump(s, g, b, boosts) {
  if (!g.grounded || b.jump || g.mode !== 'free') return
  b.jump = s.tick
  b.boosts = boosts
}

function runAway(s, g, b, green) {
  let threat, distance = Infinity
  for (const other of s.gulls) {
    if (other === g) continue
    const d = Math.hypot(other.x - g.x, other.y - g.y)
    if (d < distance) {
      threat = other
      distance = d
    }
  }
  // Commit to a crossing. Reverse before the posts, or vault a pursuer.
  if (!b.lane || g.x < 105 || g.x > 535 || s.tick >= b.escape) {
    b.lane = g.x < 165 ? 1 : g.x > 475 ? -1 : Math.sign(g.x - threat.x) || g.facing
    b.escape = s.tick + 240 + Math.floor(randomFight(s) * 180)
  }
  b.goal = b.lane > 0 ? 567 : 72
  const close = distance < 112
  const high = g.y > 180 && (g.x > 366 || g.x < 223)
  const cornered = distance < 68 && !g.shield && !disabled(threat) &&
    (threat.mode === 'dive' || threat.mode === 'lunge' ||
      (!g.grounded && g.flaps >= 2) || (g.grounded && threat.grounded))
  if (cornered && b.attack <= s.tick && randomFight(s) < (green ? .13 : .21)) {
    b.goal = g.x + 130 * (g.x < 140 ? 1 : g.x > 500 ? -1 : Math.sign(threat.x - g.x) || b.lane)
    b.input.action = true
    b.attack = s.tick + 310
  } else if (close || high || randomFight(s) < (green ? .44 : .17)) {
    planJump(s, g, b, green || high ? 2 : 1)
  }
}

function pursue(s, g, b, target, green) {
  const person = s.people[target.id]
  if (person && (s.pursuitUntil <= s.tick || disabled(s.gulls[s.pursuer]))) {
    // Only a second bot can take over the chase.
    const other = s.gulls[3 - g.id - target.id]
    s.pursuer = !s.people[other.id] && !disabled(other) &&
      Math.abs(other.x - target.x) + 60 < Math.abs(g.x - target.x)
      ? other.id : g.id
    s.pursuitUntil = s.tick + 480
  }
  if (person && s.pursuer !== g.id) {
    b.goal = target.x < 320 ? 463 : 177
    if (Math.abs(b.goal - g.x) < 80 && g.y > 175) planJump(s, g, b, 3)
    return
  }
  const dx = target.x - g.x, dy = target.y - g.y
  const dist = Math.abs(dx)
  const behind = Math.max(...s.scores) - s.scores[target.id]
  // Stay on the leader. With a fry or more to make up, the carrier
  // gets a longer run before the next committed bite.
  const wait = (behind === 0 ? 332 : behind > fryTicks ? 650 : 490) + (person ? 260 * s.ease : 0)
  const ready = s.tick - s.fry.heldSince >= wait && s.tick >= b.attack &&
    !target.shield && (!person || s.tick >= s.nextRush)
  const side = Math.sign(dx) || g.facing
  const error = (randomFight(s) - .5) * (green ? 60 : 44) * (1 + .7 * s.ease)
  b.goal = target.x + clamp(target.vx * .19, -30, 30) + error
  const lunge = g.grounded && dist < 86 + error && Math.abs(dy) < 30
  const dive = !g.grounded && dy > 18 && Math.abs(dist - dy) < 57 + error
  if (ready && (lunge || dive) && randomFight(s) < (green ? .66 : .90)) {
    b.goal = g.x + side * 75
    b.input.action = true
    b.jump = b.hold = 0
    b.attack = s.tick + 405 + Math.floor(randomFight(s) * 155)
    if (person) s.nextRush = s.tick + 235
  } else if (dy < -46 && dist < 195) {
    planJump(s, g, b, dy < -115 ? 3 : dy < -75 ? 2 : 1)
  } else if (!green && ready && dist < 202 && dist > 68 && dy > -48) {
    planJump(s, g, b, dist > 148 ? 1 : 0)
  }
}

function reaction(s, g) {
  // A trailing bot is quicker to commit to the next interception.
  // `ease` is how gentle the bots are with you: 0 is normal, 1.5 is a beginner.
  const beat = 60 + Math.floor((s.scores[g.id] < Math.max(...s.scores) ? 13 : 37) * randomFight(s))
  return Math.round(beat * (1 + (s.ease > 0 ? .9 : .35) * s.ease))
}

function think(s, g, b) {
  const green = g.id === 1
  b.think = s.tick + reaction(s, g)
  if (disabled(g) || g.mode === 'dive' || g.mode === 'lunge') return
  const owner = s.fry.owner
  if (g.id === owner) {
    runAway(s, g, b, green)
  } else if (owner < 0) {
    const point = landingPoint(s.fry)
    const dx = Math.abs(point.x - g.x)
    let humanScore = -1
    for (let i = 0; i < 3; i++) if (s.people[i]) humanScore = Math.max(humanScore, s.scores[i])
    const gap = humanScore < 0 ? 0 : s.scores[g.id] - humanScore
    const hangBack = gap > fryTicks * .22 && !g.shield
    b.goal = point.x + (randomFight(s) - .5) * (!s.live ? 72 : green ? 17 : 44)
    if (hangBack && s.live && s.fry.rest < 0) {
      // With a lead, wait for the bounce unless protected after a hit.
      b.goal += Math.sign(g.x - point.x) * 86
    }
    const up = g.y - point.y
    if (gap < 0 && s.live && g.grounded && dx > 53 && dx < 100 &&
        Math.abs(up) < 24 && s.fry.vy > 230 && s.tick >= b.attack) {
      b.input.action = true
      b.attack = s.tick + 405
    } else if (up > 30 && dx < 193) planJump(s, g, b, up > 115 ? 3 : up > 75 ? 2 : 0)
    else if (s.live && !hangBack && (green || gap < 0) &&
        dx < 146 && s.fry.y < g.y - 76 && s.fry.vy > 0) planJump(s, g, b, 0)
  } else {
    pursue(s, g, b, s.gulls[owner], green)
  }

  // Platforms are one-way. Walk past a lip before trying to turn back
  // towards something immediately underneath.
  if (!b.input.action && g.grounded && g.y < deck.y && owner !== g.id) {
    const targetY = owner < 0 ? landingPoint(s.fry).y : s.gulls[owner].y
    const p = below(g.x, g.y)
    if (targetY > g.y + 18 && b.goal >= p.x[0] - 5 && b.goal <= p.x[1] + 5) {
      b.goal = p.x[0] < 34 || (p.x[1] < 590 && g.x > (p.x[0] + p.x[1]) / 2)
        ? p.x[1] + 28 : p.x[0] - 28
      b.exit = s.tick + 120
      b.jump = 0
    }
  }
  b.goal = clamp(b.goal, 43, 597)
  if (!b.input.action && g.grounded && s.tick > b.exit && randomFight(s) < .07) b.goal = g.x
  b.dir = Math.abs(b.goal - g.x) > 14 ? Math.sign(b.goal - g.x) : 0
}

function botButtons(s, g, b) {
  const keys = b.input
  keys.pressed = keys.action = false
  if (s.fry.owner !== b.owner) {
    b.owner = s.fry.owner
    b.think = s.tick + reaction(s, g)
    b.lane = 0
  }
  if (s.tick >= b.think) think(s, g, b)
  if (disabled(g)) {
    b.jump = b.hold = b.dir = 0
  } else if (s.tick === b.jump) {
    keys.pressed = true
    const carrying = s.fry.owner === g.id
    const beat = g.grounded ? (carrying ? 73 : 80) : g.flaps ? 46 : 54
    b.hold = s.tick + beat - 2
    b.jump = b.boosts > 0 ? s.tick + beat : 0
    b.boosts = Math.max(0, b.boosts - 1)
  }
  if ((b.goal - g.x) * b.dir < 8) b.dir = 0
  keys.held = s.tick < b.hold
  keys.direction = b.dir
}
