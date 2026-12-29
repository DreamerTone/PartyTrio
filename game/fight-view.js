// All timing outside the simulation, including interpolation, Web Audio,
// weather-dependent effects and the one-display-frame flash, lives here.
function makeFight(play, inputs) {
  const state = newFight()
  let effects = state.gulls.map(gullEffects)
  const gulls = state.gulls.map(g => ({
    sheet: g.id, pixels: new Float32Array(4096), count: 0, x: g.x, y: g.y,
    frame: gullFrame(g, false), facing: g.facing, holding: false, winding: false, pop: 0
  }))
  const fry = { visible: false, x: 320, y: -42, pixels: new Float32Array(1024), count: 0 }
  let crumbs = fryEffects()
  const match = {
    update, start, state, gulls, fry, phase: 'title', age: 0, time: 0,
    wins: [0, 0, 0], pops: [-1, -1, -1], rematch: false,
    get victoryTime() { return match.age - .75 * Math.min(.6, match.age) },
    get kick() { return kickTime > .045 ? 2 * kick : kickTime > 0 ? kick : 0 }
  }
  let remainder = 0, kick = 0, kickTime = 0

  function event({ id, type, x, y, value }, wet) {
    const fx = effects[id]
    const g = state.gulls[id]
    switch (type) {
      case 'fill':
        match.pops[id] = match.time
        play('fill', 320 + (id - 1) * 58, value)
        return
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

  function start() {
    match.lastWinner = state.winner
    match.rematch = match.phase === 'won'
    const next = newFight((Math.random() * 4294967296) >>> 0, match.rematch)
    if (!match.rematch) {
      for (const g of next.gulls) {
        const p = gulls[g.id]
        g.lastX = g.x = p.x
        g.facing = p.facing
        if (p.y < deck.y) {
          g.grounded = false
          g.lastY = g.y = g.apex = p.y
        }
      }
      play('toss', 320)
    }
    Object.assign(state, next)
    effects = state.gulls.map(gullEffects)
    crumbs = fryEffects()
    for (const p of gulls) p.pop = 0
    match.phase = 'match'
    match.age = remainder = kickTime = 0
    match.pops.fill(-1)
    play('whistle', 320, match.rematch)
  }

  function finish() {
    const winner = state.winner
    const g = state.gulls[winner]
    const point = carryPoint(g, gullFrame(g, true))
    crumbs.scatter(point.x, point.y, 56, 32, 3.7)
    match.phase = 'won'
    match.wins[winner]++
    match.age = kickTime = 0
    const others = state.gulls.filter(p => p !== g).sort((a, b) => a.x - b.x)
    // A short victory leap brings even a rooftop finish into the frame.
    for (const bird of state.gulls) {
      const x = bird === g ? 320 : bird === others[0] ? 218 : 422
      gulls[bird.id].endX = x
    }
  }

  function update(seconds, wet) {
    const before = match.victoryTime
    match.age += seconds
    if (match.phase === 'title') {
      opening(match)
      return seconds
    }
    if (match.phase === 'won') {
      seconds = match.victoryTime - before
      match.time += seconds
      remainder += seconds
      while (remainder >= dt) {
        crumbs.step(state, false)
        remainder -= dt
      }
      crumbs.plot(fry)
      celebration(match)
      return seconds
    }
    for (const pose of gulls) pose.white = false
    remainder += seconds
    while (remainder + 1e-10 >= dt) {
      match.time += dt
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
      if (state.winner >= 0) {
        finish()
        remainder = 0
        break
      }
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
      pose.dim = g.mode !== 'hit' && g.mode !== 'dizzy' && g.shield > 0 && Math.floor(g.shield / 18) % 2 === 1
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
    if (match.phase === 'won') celebration(match)
    return seconds
  }
  return match
}

// The opening and victory poses never run the hit or pickup tests.
function opening({ gulls, fry, state, age }) {
  const frames = gullArt.frames
  for (const p of gulls) {
    const g = state.gulls[p.sheet]
    const t = (age + 5.6 - g.id * 1.44) % 5.6
    const step = smooth(.65, 1.16, t)
    const hop = smooth(2.1, 2.47, t)
    const height = Math.round(48 * hop * (1 - hop))
    p.x = g.x + Math.round((g.id === 2 ? 5 : 12) * g.facing * (step - hop))
    p.y = deck.y - height
    p.surface = deck
    p.facing = g.id === 2 && t > 1.35 && t < 4.25 ? 1 : g.facing
    p.frame = frames.stand[Math.floor(t * 4) % 4]
    if (step > 0 && step < 1) p.frame = frames.run[Math.floor(step * 4)]
    if ((t > 1.93 && t < 2.11) || (t > 2.46 && t < 2.56)) p.frame = frames.crouch[0]
    if (height) p.frame = hop < .5 ? frames.rise[0] : frames.fall[0]
    if (t > 3.55 && t < 3.67) p.frame = frames.blink[0]
  }
  Object.assign(fry, { x: 320, y: deck.y - 9, turn: 0, visible: true, spin: 0 })
}

function celebration({ state, victoryTime: t, gulls, fry }) {
  const frames = gullArt.frames
  fry.visible = false
  fry.spin = 0
  for (const p of gulls) {
    const g = state.gulls[p.sheet]
    const won = p.sheet === state.winner
    const f = Math.min(1, t / (won ? .73 : .6))
    p.x = Math.round(g.x + (p.endX - g.x) * smooth(0, 1, f))
    p.y = Math.round(g.y + (deck.y - g.y) * f * f - 4 * Math.min(g.y - 72, won ? 44 : 22) * f * (1 - f))
    p.surface = deck
    p.rotation = p.count = 0
    p.white = p.winding = p.holding = p.marker = p.dim = false
    p.facing = won ? g.facing : Math.sign(320 - p.endX)
    if (won) p.frame = frames.win[Math.floor(t * 5) % 2]
    else if (f < 1) {
      p.frame = frames.hit[0]
      p.rotation = (Math.floor(4 * f) * p.facing + 4) % 4
    } else if (t < 1.55) {
      p.frame = frames.dizzy[Math.floor(t * 9) % 2]
      stars(p, t * 240)
    } else if (t < 1.68) p.frame = frames.crouch[0]
    else p.frame = frames.stand[Math.floor(t * 4) % 4]
  }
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
        vx: between(-46, 46) * force, vy: between(-83, force > 2 ? 24 : -12) * force,
        life: force > 2 ? between(.62, 1.36) : between(.23, .54),
        size: (Math.random() < .3 ? 2 : 1) * (force > 2 ? 2 : 1) })
    }
  }
  function step(s, trailing = true) {
    const f = s.fry, g = s.gulls[f.owner]
    const moving = g ? g.vx || g.vy || g.mode === 'windup' : f.rest < 0 || f.vx
    if (trailing && f.visible && moving && (trail -= dt) <= 0) {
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
        pose.pixels[i] = Math.round(bit.x) + j % 2
        pose.pixels[i + 1] = Math.round(bit.y) + Math.floor(j / 2)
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
