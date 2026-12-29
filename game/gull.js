const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
const dt = 1 / 240, rise = 160 / (.34 * .34), fall = 1780
const freeBoosts = [44, 34, 24], carryBoosts = [36, 26]
const deck = { y: layout.floor.feet, x: [0, layout.canvas[0]] }

function below(x, y) {
  let surface = deck
  for (const p of layout.platforms) {
    if (p.y >= y && p.y < surface.y && x >= p.x[0] && x <= p.x[1]) surface = p
  }
  return surface
}

function newGull(id, x, facing) {
  return {
    id, x, y: deck.y, lastX: x, lastY: deck.y, vx: 0, vy: 0, facing,
    grounded: true, jumping: false, jumpHeight: 80, takeoff: deck.y, apex: deck.y,
    coyote: 0, buffer: 0, flaps: 0, stroke: 0, glide: 0, crouch: 0, skid: 0,
    distance: 0, idle: 0, blink: 2.7 + id * .44,
    mode: 'free', timer: 0, freeze: 0, shield: 0, marker: id === 0 ? 960 : 0
  }
}

function setMove(g, mode, ticks = 0) {
  g.mode = mode
  g.timer = ticks
}

function launch(s, g, carrying) {
  emit(s, g, 'jump')
  g.jumpHeight = carrying ? 66 : 80
  g.vy = -Math.sqrt(2 * rise * g.jumpHeight)
  g.jumping = true
  g.takeoff = g.y
  g.grounded = false
  g.coyote = g.buffer = g.crouch = g.skid = g.glide = 0
}

function steer(s, g, dir, speed) {
  if ((g.x <= 34 && dir < 0) || (g.x >= 606 && dir > 0)) dir = 0
  if (dir) {
    if (g.mode === 'free') g.facing = dir
    if (g.grounded && !g.vx) emit(s, g, 'start')
    if (g.vx * dir < 0) {
      if (g.grounded && Math.abs(g.vx) > speed * .7) {
        g.skid = .085
        emit(s, g, 'skid')
      }
      g.vx = 0
    }
  }
  const change = speed * dt / (dir ? .12 : .1)
  g.vx += clamp(dir * speed - g.vx, -change, change)
}

function jumpButton(s, g, ground, carrying) {
  const boosts = carrying ? carryBoosts : freeBoosts
  // Reserve taps in the last .12 s of a descent for the landing.
  const free = Math.min(.12, (420 - g.vy) / fall)
  const reach = free * (g.vy + .5 * fall * free) + (.12 - free) * 420
  if (g.grounded || g.coyote > 0) launch(s, g, carrying)
  else if (g.flaps < boosts.length && (g.vy < 0 || ground.y - g.y > reach)) {
    g.vy = -Math.sqrt(2 * rise * boosts[g.flaps++])
    g.jumping = false
    g.stroke = .2
    g.glide = g.buffer = 0
    emit(s, g, 'flap', g.flaps)
  } else if (g.vy >= 0 && ground.y - g.y <= reach) g.buffer = .12
}

function airborne(g, held, carrying) {
  if (g.jumping && !held && g.vy < 0) {
    g.vy = -Math.sqrt(Math.max(.15 * g.vy * g.vy, 2 * rise * (g.y - g.takeoff + g.jumpHeight / 2)))
    g.jumping = false
  }
  if (!carrying && g.vy >= 0 && held && g.buffer <= 0) {
    g.glide += dt
    g.vy = 70 + 13 * Math.sin(g.glide * 5)
    g.y += g.vy * dt
  } else {
    g.glide = 0
    const next = Math.min(420, g.vy + (g.vy < 0 ? rise : fall) * dt)
    g.y += (g.vy + next) * .5 * dt
    g.vy = next
  }
  if (g.y < 72) {
    g.y = 72
    g.vy = 0
  }
  g.apex = Math.min(g.y, g.apex)
}

function land(s, g, ground, carrying) {
  g.y = ground.y
  g.grounded = true
  g.vy = g.flaps = g.stroke = g.glide = 0
  g.crouch = .07
  emit(s, g, 'contact', g.y - g.apex)
  if (g.mode === 'hit') {
    g.vx = 0
    setMove(g, 'dizzy', 120)
    emit(s, g, 'dizzy')
  } else if (g.buffer > 0) launch(s, g, carrying)
  g.apex = g.y
}

function startAttack(s, g, carrying) {
  if (carrying) {
    setMove(g, 'windup', 15)
    return
  }
  g.stroke = g.coyote = g.glide = g.buffer = g.skid = 0
  g.jumping = false
  if (g.grounded) {
    setMove(g, 'lunge', 38)
    g.vx = g.facing * 375
  } else {
    setMove(g, 'dive')
    g.vy = 430 * Math.SQRT1_2
    g.vx = g.facing * g.vy
  }
  emit(s, g, g.mode)
}

function stepGull(s, g, input) {
  g.lastX = g.x
  g.lastY = g.y
  if (g.marker) g.marker--
  if (g.shield) g.shield--
  if (g.freeze) {
    g.freeze--
    return
  }
  if (g.mode === 'hit') g.timer++
  else if (g.timer && !--g.timer) {
    if (g.mode === 'windup') {
      throwFry(s, g)
      setMove(g, 'throw', 38)
    } else if (g.mode === 'lunge') {
      g.vx *= .27
      setMove(g, 'brake', 34)
      emit(s, g, 'skid')
    } else {
      if (g.mode === 'dizzy') {
        g.shield = 240
        if (g.id === 0) g.marker = 360
      }
      if (g.mode === 'stuck') {
        emit(s, g, 'pop')
        g.crouch = .065
      }
      setMove(g, 'free')
    }
  }
  if (g.mode === 'dizzy' || g.mode === 'stuck') return

  const carrying = s.fry.owner === g.id
  const speed = carrying ? 150 : 175
  const previous = Math.floor(g.distance / gullArt.runStep)
  if (g.mode === 'brake' && input.pressed) setMove(g, 'free')
  if (g.mode === 'free' && input.action) {
    if (input.direction) g.facing = input.direction
    startAttack(s, g, carrying)
  }
  const control = g.mode === 'free' || g.mode === 'windup' || g.mode === 'throw'
  if (control) steer(s, g, input.direction, speed)
  if (g.mode === 'brake') g.vx *= .90
  g.x = clamp(g.x + g.vx * dt, 34, 606)
  if (g.x === 34 || g.x === 606) g.vx = 0
  if (g.grounded && control) g.distance += Math.abs(g.x - g.lastX)
  const ground = below(g.x, g.y)
  if (g.grounded && ground.y > g.y) {
    g.grounded = g.jumping = false
    g.coyote = .09
    g.apex = g.y
    g.skid = g.crouch = 0
  }
  if (control && input.pressed) jumpButton(s, g, ground, carrying)
  if (g.mode === 'dive') {
    // A beak that reaches the boards and a rival on the same tick hits
    // the rival first. Resolve the miss after contact checks.
    g.y = Math.min(ground.y, g.y + g.vy * dt)
    return
  }
  if (!g.grounded) {
    airborne(g, control && input.held, carrying)
    if (g.vy >= 0 && g.y >= ground.y) land(s, g, ground, carrying)
  }
  const frame = Math.floor(g.distance / gullArt.runStep)
  if (g.grounded && g.skid <= 0 && g.crouch <= 0 && frame !== previous && frame % 4 === 1) {
    emit(s, g, 'contact')
  }
  g.idle = g.grounded && !g.vx ? g.idle + dt : 0
  if (g.idle > g.blink + .12) {
    g.idle = 0
    g.blink = 2.4 + randomFight(s) * 2.3
  }
  if (!g.vx) g.distance = 0
  g.coyote -= dt
  g.buffer -= dt
  g.crouch -= dt
  g.skid -= dt
  g.stroke -= dt
}

function gullFrame(g, holding) {
  const frames = holding ? gullArt.carry : gullArt.frames
  switch (g.mode) {
    case 'brake': return frames.skid[0]
    case 'dizzy': case 'stuck': return frames[g.mode][Math.floor(g.timer / 20) % 2]
    case 'windup': case 'throw': case 'dive': case 'lunge': case 'hit': return frames[g.mode][0]
  }
  if (g.grounded) {
    if (g.skid > 0) return frames.skid[0]
    if (g.crouch > 0) return frames.crouch[0]
    if (g.vx) return frames.run[Math.floor(g.distance / gullArt.runStep) % frames.run.length]
    return !holding && g.idle >= g.blink ? frames.blink[0] : frames.stand[Math.floor(g.idle * 4) % frames.stand.length]
  }
  if (g.stroke > 0) {
    if (g.stroke > .13) return frames.flapDown[0]
    return g.stroke > .07 ? frames.flapLevel[0] : frames.flapUp[0]
  }
  if (!holding && g.glide) return frames.glide[Math.floor(g.glide * 3) % frames.glide.length]
  if (g.vy < -65) return frames.rise[0]
  if (g.vy < 65) return frames.flapLevel[0]
  return frames.fall[g.vy > 260 ? 1 : 0]
}
