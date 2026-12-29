const clamp = (v, low, high) => Math.max(low, Math.min(high, v))

function makeGull(play, input, startX, sheet = 0) {
  const { runStep } = gullArt
  const floor = { y: layout.floor.feet, x: [0, layout.canvas[0]] }
  const rise = 160 / (.34 * .34), fall = 1780
  const freeBoosts = [44, 34, 24], carryBoosts = [36, 26]
  let windup = 0, throwing = 0, direction = 1, jumpHeight = 80
  const effects = gullEffects()
  const pose = { sheet, holding: false, winding: false, x: startX, y: floor.y, facing: 1, frame: gullArt.frames.stand[0],
    surface: floor, pixels: new Float32Array(4096), count: 0 }
  let x = pose.x, y = pose.y, vx = 0, vy = 0, lastX = x, lastY = y
  let grounded = true, coyote = 0, buffer = 0, jumping = false, takeoff = y
  let flaps = 0, stroke = 0, glide = 0, apex = y, crouch = 0, skid = 0
  let distance = 0, idle = 0, blink = between(2, 4)

  function below(x, y) {
    let surface = floor
    for (const p of layout.platforms) {
      if (p.y >= y && p.y < surface.y && x >= p.x[0] && x <= p.x[1]) surface = p
    }
    return surface
  }

  function launch(carrying) {
    play?.('jump', x)
    jumpHeight = carrying ? 66 : 80
    vy = -Math.sqrt(2 * rise * jumpHeight)
    jumping = true
    takeoff = y
    grounded = false
    coyote = buffer = crouch = skid = glide = 0
  }

  function steer(dt, dir, wet, carrying, speed) {
    // Leave room for the tip when running into a wall with a full beak.
    const edge = carrying ? 90 : 34
    const left = Math.min(x, edge), right = Math.max(x, layout.canvas[0] - edge)
    if ((x <= left && dir < 0) || (x >= right && dir > 0)) dir = 0
    if (dir) {
      pose.facing = dir
      if (grounded && !vx) effects.puff(x, y, -dir, .75, wet)
      if (vx * dir < 0) {
        if (grounded && Math.abs(vx) > speed * .7) {
          skid = .085
          play?.('skid', x, wet)
          effects.puff(x, y, -dir, 1.15, wet)
        }
        vx = 0
      }
    }
    const change = speed * dt / (dir ? .12 : .1)
    vx += clamp(dir * speed - vx, -change, change)
    x = clamp(x + vx * dt, left, right)
    if (x === left || x === right) vx = 0
    if (grounded) distance += Math.abs(x - lastX)
  }

  function step(dt, wet, fry) {
    const carrying = fry.owner === gull
    const speed = carrying ? 150 : 175
    const boosts = carrying ? carryBoosts : freeBoosts
    lastX = x
    lastY = y
    const lastFrame = Math.floor(distance / runStep)
    steer(dt, input.direction, wet, carrying, speed)
    if (input.toss && carrying && windup <= 0) {
      direction = pose.facing
      windup = .06
    }
    input.toss = false
    if (windup > 0 || throwing > 0) pose.facing = direction
    const ground = below(x, y)
    if (grounded && ground.y > y) {
      grounded = jumping = false
      coyote = .09
      apex = y
      skid = crouch = 0
    }
    if (input.pressed) {
      input.pressed = false
      // Reserve taps in the last .12 s of a descent for the landing.
      const free = Math.min(.12, (420 - vy) / fall)
      const reach = free * (vy + .5 * fall * free) + (.12 - free) * 420
      if (grounded || coyote > 0) launch(carrying)
      else if (flaps < boosts.length && (vy < 0 || ground.y - y > reach)) {
        vy = -Math.sqrt(2 * rise * boosts[flaps++])
        jumping = false
        stroke = .2
        glide = buffer = 0
        effects.feathers(x, y, pose.facing)
        play?.('flap', x, flaps)
      } else if (vy >= 0 && ground.y - y <= reach) buffer = .12
    }
    if (!grounded) {
      if (jumping && !input.held && vy < 0) {
        // Short taps cap the arc at half height. Ease off a later release near the apex.
        vy = -Math.sqrt(Math.max(.15 * vy * vy, 2 * rise * (y - takeoff + jumpHeight / 2)))
        jumping = false
      }
      if (!carrying && vy >= 0 && input.held && buffer <= 0) {
        glide += dt
        vy = 70 + 13 * Math.sin(glide * 5)
        y += vy * dt
      } else {
        glide = 0
        const gravity = vy < 0 ? rise : fall
        const next = Math.min(420, vy + gravity * dt)
        y += (vy + next) * .5 * dt
        vy = next
      }
      const ceiling = carrying ? Math.max(72, Math.min(lastY, 96)) : 72
      if (y < ceiling) {
        y = ceiling
        vy = 0
      }
      apex = Math.min(y, apex)
      if (vy >= 0 && y >= ground.y) {
        y = ground.y
        play?.('contact', x, ground, wet, y - apex)
        effects.puff(x, y, 0, .72 + Math.min(1, (y - apex) / 145), wet)
        grounded = true
        vy = flaps = stroke = glide = 0
        crouch = .07
        if (buffer > 0) launch(carrying)
        apex = y
      }
    }
    // Run frames 1 and 5 plant the alternating feet. Use the same
    // distance clock as the animation even if a draw frame was skipped.
    const frame = Math.floor(distance / runStep)
    if (grounded && skid <= 0 && crouch <= 0 && frame !== lastFrame && frame % 4 === 1) {
      play?.('contact', x, ground, wet)
    }
    idle = grounded && !vx ? idle + dt : 0
    if (idle > blink + .12) {
      idle = 0
      blink = between(2.4, 4.7)
    }
    if (!vx) distance = 0
    coyote -= dt
    buffer -= dt
    crouch -= dt
    skid -= dt
    stroke -= dt
    throwing -= dt
    if (windup > 0 && (windup -= dt) <= 0) {
      fry.release(gull, direction, vx, vy)
      throwing = .16
    }
    effects.step(dt, x, y, vx, Math.abs(vx) === speed)
  }

  function catchFry() {
    // A quick return from another gull can interrupt the follow-through.
    throwing = 0
    if (x < 80) pose.facing = 1
    if (x > layout.canvas[0] - 80) pose.facing = -1
  }

  function animation(holding) {
    const frames = holding ? gullArt.carry : gullArt.frames
    if (windup > 0) return frames.windup[0]
    if (throwing > 0) return frames.throw[0]
    if (grounded) {
      if (skid > 0) return frames.skid[0]
      if (crouch > 0) return frames.crouch[0]
      if (vx) return frames.run[Math.floor(distance / runStep) % frames.run.length]
      return !holding && idle >= blink ? frames.blink[0] : frames.stand[Math.floor(idle * 4) % frames.stand.length]
    }
    if (stroke > 0) {
      if (stroke > .13) return frames.flapDown[0]
      return stroke > .07 ? frames.flapLevel[0] : frames.flapUp[0]
    }
    if (!holding && glide) return frames.glide[Math.floor(glide * 3) % frames.glide.length]
    if (vy < -65) return frames.rise[0]
    if (vy < 65) return frames.flapLevel[0]
    return frames.fall[vy > 260 ? 1 : 0]
  }

  function draw(mix, holding) {
    pose.holding = holding
    pose.winding = windup > 0
    pose.x = Math.round(lastX + (x - lastX) * mix)
    pose.y = Math.round(lastY + (y - lastY) * mix)
    pose.surface = below(pose.x, pose.y)
    pose.frame = animation(holding)
    effects.plot(pose)
  }
  const gull = {
    pose, step, draw, catchFry,
    get x() { return x },
    get y() { return y },
    get moving() { return !!(vx || vy || windup > 0) }
  }
  return gull
}

function gullEffects() {
  const motes = []
  let trail = 0
  function puff(x, y, side, size, wet) {
    for (let n = 0; n < size * 9; n++) {
      const dir = side || (n % 2 ? -1 : 1)
      const water = Math.random() < wet
      motes.push({ type: water ? 2 : 1, age: 0, life: between(.15, .32),
        x: x + dir * between(2, 10), y: y - 2, floor: y,
        vx: dir * between(19, 75) * size, vy: -between(14, water ? 94 : 45) * size })
    }
  }
  function feathers(x, y, dir) {
    const count = Math.random() < .5 ? 2 : 3
    for (let n = 0; n < count; n++) {
      motes.push({ type: 3, age: 0, life: between(.87, 1.4), phase: n * 2.5,
        x: x - dir * between(12, 24), y: y - between(18, 35),
        vx: -dir * between(16, 35), vy: between(-26, -4) })
    }
  }
  function step(dt, x, y, vx, fast) {
    if (fast && (trail -= dt) <= 0) {
      trail = between(.032, .065)
      motes.push({ type: 4, age: 0, life: .115, x: x - Math.sign(vx) * between(22, 31),
        y: y - between(14, 40), vx: -vx * .16, vy: 0, length: between(7, 17) })
    }
    for (let i = motes.length - 1; i >= 0; --i) {
      const m = motes[i]
      m.age += dt
      if (m.type === 2) m.vy += 760 * dt
      if (m.type === 3) m.vy = Math.min(44, m.vy + 195 * dt)
      m.x += m.vx * dt
      m.y += m.vy * dt
      if (m.age >= m.life || (m.type === 2 && m.y >= m.floor)) motes.splice(i, 1)
    }
  }
  function plot(pose) {
    pose.count = 0
    for (const m of motes) {
      const fade = 1 - m.age / m.life
      const pixel = (dx, dy, opacity) => {
        const i = pose.count++ * 4
        pose.pixels[i] = Math.round(m.x + dx)
        pose.pixels[i + 1] = Math.round(m.y + dy)
        pose.pixels[i + 2] = m.type
        pose.pixels[i + 3] = opacity * Math.min(1, 2 * fade)
      }
      if (m.type === 4) {
        for (let i = 0; i < m.length * fade; i++) pixel(i * Math.sign(m.vx), 0, .64 * fade)
      } else if (m.type === 3) {
        const angle = m.age * 10 + m.phase
        const dx = 5 * Math.sin(angle), dy = 2 * Math.cos(angle)
        for (let i = -2; i <= 2; i++) {
          const slope = Math.round(i * .8 * Math.cos(angle))
          pixel(dx + i, dy + slope, .96)
          if (Math.abs(i) < 2) pixel(dx + i, dy + slope - 1, .67)
        }
      } else if (m.type === 2) {
        pixel(0, 0, 1)
        if (Math.abs(m.vy) > 50) pixel(0, -Math.sign(m.vy), .6)
      } else {
        pixel(0, 0, .79)
        if (fade > .42) {
          pixel(0, -1, .52)
          pixel(1, 0, .64)
        }
      }
    }
  }
  return { puff, feathers, step, plot }
}
