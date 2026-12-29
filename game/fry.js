const fryGravity = 1080, radians = Math.PI / 24

function newFry(rematch) {
  const y = rematch ? -42 : deck.y - 9
  return {
    x: 320, y, angle: 0, lastX: 320, lastY: y, lastAngle: 0,
    vx: 0, vy: rematch ? 45 : -710, spin: 58, visible: true, rest: -1,
    owner: -1, heldSince: 0, projectile: -1, blocked: [0, 0, 0], looseAt: 0
  }
}

function carryPoint(g, frame) {
  const [dx, dy, turn] = gullArt.fry[frame]
  return { x: g.x + dx * g.facing, y: g.y + dy, angle: g.facing > 0 ? turn : (72 - turn) % 48 }
}

function releaseFry(f, x, y, angle, vx, vy, spin) {
  f.owner = f.projectile = f.rest = -1
  f.lastX = f.x = clamp(x, 34, 606)
  f.lastY = f.y = y
  f.lastAngle = f.angle = angle
  f.vx = vx
  f.vy = vy
  f.spin = spin
}

function throwFry(s, g) {
  const f = s.fry, d = g.facing
  releaseFry(f, g.x + d * 62, g.y - 42, d > 0 ? 3 : 21,
    d * 310 + g.vx * .45, -210 + g.vy * .28, -d * 76)
  f.projectile = g.id
  f.blocked[g.id] = s.tick + 72
  emit(s, f, 'toss')
}

function spillFry(s, g) {
  const f = s.fry
  const p = carryPoint(g, gullFrame(g, true))
  // Vary the scramble without launching a rooftop spill out of view.
  const height = clamp(p.y - 36, 32, 145)
  releaseFry(f, p.x, p.y, p.angle, (randomFight(s) - .5) * 630,
    -Math.sqrt(2 * fryGravity * height), g.facing * 65)
  f.blocked[g.id] = s.tick + 144
  f.looseAt = s.tick + 29
  emit(s, f, 'spill')
}

// Separating axes of the rotating fry and the gull's body or extended bill.
function touchesFry(f, x, y, rx, ry, c, sn) {
  const dx = f.x - x, dy = f.y - y
  const a = Math.abs(c), b = Math.abs(sn)
  return Math.abs(dx) <= rx + 37 * a + 8 * b &&
    Math.abs(dy) <= ry + 37 * b + 8 * a &&
    Math.abs(dx * c - dy * sn) <= 37 + rx * a + ry * b &&
    Math.abs(dx * sn + dy * c) <= 8 + rx * b + ry * a
}

function fryHeight(turn) {
  return 9 * Math.abs(Math.cos(turn * radians)) + 37 * Math.abs(Math.sin(turn * radians))
}

function bounceFry(f, surface, radius) {
  const impact = f.vy
  f.projectile = -1
  f.y = surface.y - radius
  f.vx *= .68
  f.vy *= -.57
  if (impact < 105) {
    f.rest = surface.y
    f.vy = f.spin = 0
  } else if (impact < 310) {
    // Turn flat during the last hops, aiming for the nearer horizontal turn.
    const flight = (Math.sqrt(f.vy ** 2 + 2 * fryGravity * (radius - 9)) - f.vy) / fryGravity
    f.spin = (Math.round(f.angle / 24) * 24 - f.angle) / flight
  } else f.spin *= .71
}

// The bots can run this same free trajectory on a copy, without any gulls.
function travelFry(f, step, s) {
  f.x += f.vx * step
  if (f.x < 34 || f.x > 606) {
    f.x = clamp(f.x, 34, 606)
    f.vx *= -.72
    f.spin *= -.86
    if (s) emit(s, f, 'thud', Math.abs(f.vx))
  }
  if (f.rest >= 0 && below(f.x, f.rest).y !== f.rest) f.rest = -1
  if (f.rest >= 0) {
    f.vx -= clamp(f.vx, -330 * step, 330 * step)
    f.angle += clamp(Math.round(f.angle / 24) * 24 - f.angle, -65 * step, 65 * step)
    f.y = f.rest - fryHeight(f.angle)
    return
  }
  const bottom = f.y + fryHeight(f.angle)
  f.angle += f.spin * step
  f.y += (f.vy + fryGravity * step / 2) * step
  f.vy += fryGravity * step
  if (f.vy < 0) return
  const surface = below(f.x, bottom - .01)
  const radius = fryHeight(f.angle)
  if (f.y + radius >= surface.y) {
    if (s) emit(s, f, 'thud', f.vy)
    bounceFry(f, surface, radius)
    return surface.y
  }
}

function stepFry(s) {
  const f = s.fry
  if (f.owner >= 0) return
  f.lastX = f.x
  f.lastY = f.y
  f.lastAngle = f.angle
  if (travelFry(f, dt, s)) s.live = true
  if (!s.live || s.tick < f.looseAt) return
  const c = Math.cos(f.angle * radians), sn = Math.sin(f.angle * radians)
  const body = gullArt.body
  for (const g of s.gulls) {
    const projectileHit = f.projectile >= 0 && f.projectile !== g.id && !g.shield
    if (s.tick < f.blocked[g.id] || (disabled(g) && !(projectileHit && g.mode === 'stuck'))) continue
    const biting = g.mode === 'lunge' || g.mode === 'dive'
    if (!touchesFry(f, g.x, g.y - 22, body.x[1], -body.y[0] / 2, c, sn) &&
        !(biting && touchesFry(f, g.x + 29 * g.facing, g.y - 18, 15, 9, c, sn))) continue
    if (projectileHit) {
      const dir = Math.sign(f.vx) || g.facing
      strikeGull(s, g, dir, f.projectile)
      releaseFry(f, f.x, Math.min(f.y, g.y - 44), f.angle, -dir * 75, -345, -f.spin * .72)
      f.looseAt = s.tick + 29
    } else {
      f.owner = g.id
      f.heldSince = s.tick
      f.projectile = -1
      if (biting) g.vx = g.vy = 0
      setMove(g, 'free')
      emit(s, g, 'chomp')
    }
    break
  }
}
