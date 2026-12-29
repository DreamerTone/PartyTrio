// All timing outside the simulation, including interpolation, Web Audio,
// weather-dependent effects and the one-display-frame flash, lives here.
function makeFight(play, inputs) {
  const state = newFight()
  const effects = state.gulls.map(gullEffects)
  const gulls = state.gulls.map(g => ({
    sheet: g.id, pixels: new Float32Array(4096), count: 0, x: g.x, y: g.y,
    frame: gullFrame(g, false), facing: g.facing, holding: false, winding: false, pop: 0
  }))
  const fry = { visible: false, x: 320, y: -42, pixels: new Float32Array(512), count: 0 }
  const crumbs = fryEffects()
  let remainder = 0, kick = 0, kickTime = 0

  function event({ id, type, x, y, value }, wet) {
    const fx = effects[id]
    const g = state.gulls[id]
    switch (type) {
      case 'start':
        fx.puff(x, y, -g.facing, .75, wet)
        return
      case 'skid':
        fx.puff(x, y, -g.facing, 1.15, wet)
        play(type, x, wet, id)
        return
      case 'contact': {
        const height = value || undefined
        if (height) fx.puff(x, y, 0, .72 + Math.min(1, height / 145), wet)
        play(type, x, below(x, y), wet, height, id)
        return
      }
      case 'flap':
        fx.feathers(x, y, g.facing)
        play(type, x, value, id)
        return
      case 'bonk':
        fx.burst(x, y, value)
        gulls[id].white = true
        kick = value
        kickTime = .095
        break
      case 'stuck': case 'pop':
        fx.puff(x + 32 * g.facing, y, 0, 1.5, wet)
        if (type === 'pop') gulls[id].pop = 36
        break
      case 'toss': case 'spill':
        crumbs.scatter(x, y, 8, 18, .8)
        if (type === 'spill') return
        break
      case 'chomp':
        crumbs.scatter(x + g.facing * 30, y - 31, 7, 13, .8)
        break
      case 'thud':
        crumbs.scatter(x, y, Math.ceil(value / 55), 16, Math.min(1.4, value / 350))
        play(type, x, value)
        return
    }
    play(type, x, id)
  }

  function update(seconds, wet) {
    for (const pose of gulls) pose.white = false
    remainder += seconds
    while (remainder + 1e-10 >= dt) {
      kickTime -= dt
      for (const e of stepFight(state, inputs)) event(e, wet)
      for (const input of inputs) {
        if (input) input.pressed = input.action = false
      }
      for (const g of state.gulls) {
        if (gulls[g.id].pop) gulls[g.id].pop--
        const running = Math.abs(g.vx) >= (state.fry.owner === g.id ? 150 : 175)
        effects[g.id].step(dt, g.x, g.y, g.vx, running && !g.freeze && g.mode !== 'hit')
      }
      crumbs.step(state)
      remainder -= dt
    }
    const mix = remainder / dt
    const lerp = (a, b) => Math.round(a + (b - a) * mix)
    const f = state.fry
    for (const g of state.gulls) {
      const pose = gulls[g.id]
      pose.holding = f.owner === g.id
      pose.winding = g.mode === 'windup'
      pose.x = lerp(g.lastX, g.x)
      pose.y = lerp(g.lastY, g.y)
      pose.facing = g.facing
      pose.surface = below(pose.x, pose.y)
      // Bury the bill two pixels, then spring clear without moving the
      // collision body or delaying the player's next input.
      if (g.mode === 'stuck') pose.y += 2
      if (pose.pop && g.grounded && g.mode === 'free') pose.y -= Math.round(6 * Math.sin(pose.pop * Math.PI / 36))
      pose.frame = g.freeze && g.mode !== 'hit' ? gullArt.frames[g.impact][0] : gullFrame(g, pose.holding)
      pose.rotation = g.mode === 'hit' ? (Math.floor(g.timer / 17) * -g.facing + 16) % 4 : 0
      pose.dim = g.shield > 0 && Math.floor(g.shield / 18) % 2 === 1
      pose.marker = g.marker > 0
      pose.bob = Math.round(Math.sin(state.tick * dt * 8) * 3)
      effects[g.id].plot(pose)
      if (g.mode === 'dizzy') stars(pose, g.timer)
    }
    fry.visible = f.visible
    if (f.owner >= 0) {
      const p = gulls[f.owner]
      const point = carryPoint(p, p.frame)
      fry.x = point.x
      fry.y = point.y
      fry.turn = point.angle
    } else {
      fry.x = lerp(f.lastX, f.x)
      fry.y = lerp(f.lastY, f.y)
      fry.turn = (lerp(f.lastAngle, f.angle) % 48 + 48) % 48
    }
    fry.spin = f.projectile < 0 ? 0 : Math.abs(f.spin)
    crumbs.plot(fry)
  }
  return { update, state, gulls, fry, get kick() { return kickTime > .045 ? 2 * kick : kickTime > 0 ? kick : 0 } }
}

function stars(pose, timer) {
  for (let i = 0; i < 3; i++) {
    const angle = timer * .065 + i * 2 * Math.PI / 3
    const x = pose.x - 17 * pose.facing + Math.round(19 * Math.cos(angle))
    const y = pose.y - 53 + Math.round(6 * Math.sin(angle))
    const size = Math.sin(angle) > 0 ? 3 : 2
    // A dark rim keeps the three points of light readable over sunset.
    for (let dy = -size - 1; dy <= size + 1; dy++) {
      const span = dy === 0 ? size : Math.abs(dy) === 1 ? 1 : Math.abs(dy) <= size ? 0 : -1
      for (let dx = -span - 1; dx <= span + 1; dx++) {
        const j = pose.count++ * 4
        pose.pixels[j] = x + dx
        pose.pixels[j + 1] = y + dy
        pose.pixels[j + 2] = Math.abs(dx) > span ? 7 : 6
        pose.pixels[j + 3] = dx || dy ? .89 : 1
      }
    }
  }
}

function fryEffects() {
  let trail = 0
  const crumbs = []
  function scatter(cx, cy, n, spread, force) {
    for (let i = 0; i < n && crumbs.length < 64; i++) {
      crumbs.push({ x: cx + between(-spread, spread), y: cy + between(-5, 4),
        vx: between(-46, 46) * force, vy: between(-83, -12) * force,
        life: between(.23, .54), size: Math.random() < .3 ? 2 : 1 })
    }
  }
  function step(s) {
    const f = s.fry, g = s.gulls[f.owner]
    const moving = g ? g.vx || g.vy || g.mode === 'windup' : f.rest < 0 || f.vx
    if (f.visible && moving && (trail -= dt) <= 0) {
      const p = g ? carryPoint(g, gullFrame(g, true)) : f
      scatter(p.x, p.y, 1, 28, .5)
      trail = between(.028, .067)
    }
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const bit = crumbs[i]
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      bit.vy += 360 * dt
      bit.life -= dt
      if (bit.life <= 0 || bit.y > deck.y + 4) crumbs.splice(i, 1)
    }
  }
  function plot(pose) {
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
  return { scatter, step, plot }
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
  function burst(x, y, dir) {
    for (let i = 0; i < 14; i++) {
      motes.push({ type: 3, age: 0, life: between(.42, 1.05), phase: i * 2.4,
        x: x + between(-13, 13), y: y - between(13, 37),
        vx: dir * between(-155, 182), vy: between(-172, 12) })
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
  return { puff, feathers, burst, step, plot }
}
