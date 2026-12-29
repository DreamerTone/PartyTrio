// One clock for every gull and the loose fry. Only the drawing coordinates
// are rounded, so fast throws still collide between display frames.
function makeFight(play, players) {
  const fry = makeFry(play)
  const gulls = players.map(({ input, x, sheet }) => makeGull(play, input, x, sheet))
  const poses = gulls.map(g => g.pose)
  const dt = 1 / 240
  let remainder = 0
  function update(seconds, wet) {
    remainder += seconds
    while (remainder >= dt) {
      for (const gull of gulls) gull.step(dt, wet, fry)
      fry.step(dt, gulls)
      remainder -= dt
    }
    const mix = remainder / dt
    for (const gull of gulls) gull.draw(mix, fry.owner === gull)
    fry.draw(mix)
  }
  return { update, gulls: poses, fry: fry.pose }
}

function makeFry(play) {
  const width = layout.canvas[0], floor = layout.floor.feet
  const gravity = 1080, radians = Math.PI / 24
  const pose = { visible: false, x: width / 2, y: -42, turn: 0, spin: 0,
    pixels: new Float32Array(128 * 4), count: 0 }
  let x = pose.x, y = pose.y, angle = 9, vx = 0, vy = 0, spin = 58
  let lastX = x, lastY = y, lastAngle = angle
  let delay = .62, rest, owner, thrower, cooldown = 0, trail = 0
  const crumbs = []

  function scatter(cx, cy, n, spread, force) {
    for (let i = 0; i < n && crumbs.length < 64; i++) {
      crumbs.push({ x: cx + between(-spread, spread), y: cy + between(-5, 4),
        vx: between(-46, 46) * force, vy: between(-83, -12) * force,
        life: between(.23, .54), size: Math.random() < .3 ? 2 : 1 })
    }
  }

  function release(gull, direction, speed, lift) {
    // The end of the 76-pixel fry clears the bill in the release frame.
    x = clamp(gull.x + direction * 62, 34, width - 34)
    y = gull.y - 42
    angle = direction > 0 ? 3 : 21
    vx = direction * 310 + speed * .45
    vy = -210 + lift * .28
    spin = -direction * 76
    owner = rest = null
    thrower = gull
    cooldown = .3
    scatter(x, y, 8, 18, .8)
    play?.('toss', x)
  }

  // Separating axes of the rotated fry and the gull's upright body.
  // The long tips can be caught without grabbing empty space at the corners.
  function touches(gull, c, s) {
    const body = gullArt.body
    const dx = x - gull.x, dy = y - (gull.y + body.y[0] / 2)
    const a = Math.abs(c), b = Math.abs(s)
    const rx = body.x[1], ry = -body.y[0] / 2
    return Math.abs(dx) <= rx + 37 * a + 8 * b &&
      Math.abs(dy) <= ry + 37 * b + 8 * a &&
      Math.abs(dx * c - dy * s) <= 37 + rx * a + ry * b &&
      Math.abs(dx * s + dy * c) <= 8 + rx * b + ry * a
  }

  function height(turn) {
    return 9 * Math.abs(Math.cos(turn * radians)) + 37 * Math.abs(Math.sin(turn * radians))
  }

  function bounce(surface, radius) {
    const impact = vy
    y = surface.y - radius
    vx *= .68
    vy *= -.57 // rebound to roughly a third of the drop height
    play?.('thud', x, impact)
    scatter(x, surface.y - 5, Math.ceil(impact / 55), 16, Math.min(1.4, impact / 350))
    if (impact < 105) {
      rest = surface
      vy = spin = 0
    } else if (impact < 310) {
      // Settle toward the nearest horizontal turn during the last hops.
      const flight = (Math.sqrt(vy * vy + 2 * gravity * (radius - 9)) - vy) / gravity
      spin = (Math.round(angle / 24) * 24 - angle) / flight
    } else spin *= .71
  }

  function travel(dt) {
    x += vx * dt
    if (x < 34 || x > width - 34) {
      x = clamp(x, 34, width - 34)
      vx *= -.72
      spin *= -.86
      scatter(x, y, 5, 7, .7)
      play?.('thud', x, Math.abs(vx))
    }
    if (rest && (x < rest.x[0] || x > rest.x[1])) rest = null
    if (rest) {
      vx -= clamp(vx, -330 * dt, 330 * dt)
      angle += clamp(Math.round(angle / 24) * 24 - angle, -65 * dt, 65 * dt)
      y = rest.y - height(angle)
      return
    }
    const bottom = y + height(angle)
    angle += spin * dt
    y += (vy + gravity * dt / 2) * dt
    vy += gravity * dt
    const radius = height(angle)
    if (vy < 0) return
    let surface = deck
    for (const p of layout.platforms) {
      if (p.y >= bottom - .01 && p.y < surface.y && x >= p.x[0] && x <= p.x[1]) surface = p
    }
    if (y + radius >= surface.y) bounce(surface, radius)
  }

  const deck = { y: floor, x: [0, width] }
  function step(dt, gulls) {
    if (delay > 0 && (delay -= dt) > 0) return
    pose.visible = true
    lastX = x
    lastY = y
    lastAngle = angle
    if (!owner) {
      travel(dt)
      const c = Math.cos(angle * radians), s = Math.sin(angle * radians)
      for (const gull of gulls) {
        if (gull === thrower && cooldown > 0) continue
        if (!touches(gull, c, s)) continue
        owner = gull
        gull.catchFry()
        scatter(x, y, 7, 13, .8)
        play?.('chomp', gull.x)
        break
      }
      cooldown -= dt
    }
    const moving = owner ? owner.moving : !rest || vx !== 0
    if (moving && (trail -= dt) <= 0) {
      scatter(pose.x, pose.y, 1, 28, .5)
      trail = between(.028, .067)
    }
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const bit = crumbs[i]
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      bit.vy += 360 * dt
      bit.life -= dt
      if (bit.life <= 0 || bit.y > floor + 4) crumbs.splice(i, 1)
    }
  }

  function draw(mix) {
    if (owner) {
      const g = owner.pose
      const [dx, dy, turn] = gullArt.fry[g.frame]
      pose.x = g.x + dx * g.facing
      pose.y = g.y + dy
      pose.turn = g.facing > 0 ? turn : (72 - turn) % 48
    } else {
      pose.x = Math.round(lastX + (x - lastX) * mix)
      pose.y = Math.round(lastY + (y - lastY) * mix)
      const turn = Math.round(lastAngle + (angle - lastAngle) * mix)
      pose.turn = (turn % 48 + 48) % 48
    }
    pose.spin = owner || !thrower ? 0 : Math.abs(spin)
    pose.count = 0
    for (const bit of crumbs) {
      for (let j = 0; j < bit.size; j++) {
        const i = pose.count++ * 4
        pose.pixels[i] = Math.round(bit.x) + j
        pose.pixels[i + 1] = Math.round(bit.y)
        pose.pixels[i + 2] = 5
        pose.pixels[i + 3] = Math.min(1, bit.life * 4) * (j ? .72 : 1)
      }
    }
  }
  return { pose, step, draw, release, get owner() { return owner } }
}
