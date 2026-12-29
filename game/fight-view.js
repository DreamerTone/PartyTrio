// All timing outside the simulation, including interpolation, Web Audio,
// weather-dependent effects and the one-display-frame flash, lives here.
function makeFight(play, inputs) {
  let state = newFight()
  // The bots get gentler after you lose and sharper after you win, so a match
  // stays exciting for a beginner and for somebody who plays every day.
  let ease = .6
  try { ease = clamp(+(localStorage.getItem('fry-fight-ease') ?? ease), -1, 1.5) || 0 } catch { /* Private browsing. */ }
  const alone = people => people.filter(Boolean).length === 1
  const gulls = state.gulls.map(g => ({
    sheet: g.id, pixels: new Float32Array(4096), count: 0, x: g.x, y: g.y, drift: 0,
    frame: gullFrame(g, false), facing: g.facing, holding: false, winding: false, pop: 0
  }))
  const fry = { visible: false, x: 320, y: -42, pixels: new Float32Array(1024), count: 0,
    drift: 0, heat: 0, echoes: [] }
  const hits = [], flights = [], springs = []
  const awning = layout.platforms[1]
  const match = {
    update, start, join, waitForRoom, gulls, fry, hits, flights, springs, dipAt, phase: 'title', age: 0, time: 0, beat: 0,
    get state() { return state },
    wins: [0, 0, 0], pops: [-1, -1, -1], rematch: false, density: 1,
    get victoryTime() { return match.age - .75 * Math.min(.6, match.age) },
    get gasping() { return slow > 0 },
    get kick() {
      const t = match.time - impact
      return t < .045 ? kick : t < .2 ? Math.round(kick * Math.cos(47 * (t - .045)) * (.2 - t) / .155) : 0
    }
  }
  let remainder = 0, kick = 0, impact = -1, slow = 0, lift = 0, echo = 0
  const effects = gulls.map(() => gullEffects(match))
  const crumbs = fryEffects(match)

  function dipAt(x) {
    let dip = 0
    for (const s of springs) {
      const t = match.time - s.start
      dip += (1 - smooth(6, 50, Math.abs(x - s.x))) * 2.6 * Math.sin(t * 24) * (1 - smooth(.04, .32, t))
    }
    return clamp(Math.round(dip), -1, 2)
  }

  function sendCrumb(g, full, origin) {
    // A replay can find a fill just before a steal, after the holder moved on.
    const p = state.fry.owner === g.id ? carryPoint(g, gullFrame(g, true)) : origin
    flights.push({ id: g.id, x: clamp(p.x, 2, 637), y: p.y, full, bend: between(-28, 28),
      start: match.time, arrival: match.time + .62, wind: 0 })
    // Carry fractional ticks forward. Full scoring crumbs always fly.
    lift = (full || state.tick - lift > 1 ? state.tick : lift) + 240 / (9 * match.density)
  }

  function ageEffects(wind) {
    for (const bit of flights) bit.wind += wind * dt
    while (flights.length && flights[0].arrival < match.time - .14) flights.shift()
    while (hits.length && hits[0].start <= match.time - .15) hits.shift()
    while (springs.length && springs[0].start <= match.time - .32) springs.shift()
    while (fry.echoes.length && fry.echoes[0].start <= match.time - .132) fry.echoes.shift()
  }

  function event({ id, type, x, y, value, kind, attacker }, wet) {
    const fx = effects[id]
    const g = state.gulls[id]
    switch (type) {
      case 'gasp':
        slow = .35
        return
      case 'fill':
        if (value === 8 && match.room?.sync && match.phase !== 'won') return
        sendCrumb(g, true, { x, y })
        match.pops[id] = match.time
        play('fill', 320 + (id - 1) * 58, value, Math.max(...state.scores) > 7 * fryTicks)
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
        if (height && y === awning.y) springs.push({ x, start: match.time })
        if (height >= 58 && y === deck.y) fx.gaps(x, wet)
        if (height) fx.puff(x, y, 0, .72 + Math.min(1, height / 145), wet)
        play(type, x, below(x, y), wet, height, id)
        return
      }
      case 'flap':
        fx.feathers(x, y, g.facing)
        play(type, x, value, id)
        return
      case 'bonk': {
        const seat = match.room?.seat || 0
        if (id === seat) inputs[0]?.rumble?.()
        else if (!seat && id) inputs[id]?.rumble?.()
        const a = state.gulls[attacker]
        const dive = kind === 'dive', thrown = kind === 'throw'
        const cx = thrown ? x - value * 10 : a.x + a.facing * (dive ? 38 : 43)
        const cy = thrown ? y - 25 : a.y - (dive ? 17 : 18)
        hits.push({ x: Math.round(cx), y: Math.round(cy), start: match.time })
        if (thrown) crumbs.shatter(cx, cy)
        fx.burst(x, y, value, dive)
        gulls[id].white = true
        kick = (dive || thrown ? 3 : 2) * value
        impact = match.time
        break
      }
      case 'stuck': case 'pop':
        if (type === 'stuck' && y === awning.y) springs.push({ x, start: match.time })
        if (type === 'stuck' && y === deck.y) fx.gaps(x, wet)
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

  function waitForRoom() {
    away[1] = away[2] = 1
    if (match.phase === 'title') return
    state = newFight()
    match.phase = 'title'
    match.age = 0
    match.rematch = false
    fry.count = fry.echoes.length = hits.length = flights.length = springs.length = 0
    fry.heat = 0
    for (const fx of effects) fx.reset()
    for (const p of gulls) p.count = 0
  }

  function start(sync, people = state.people) {
    match.lastWinner = state.winner
    match.rematch = match.phase === 'won'
    const next = newFight((Math.random() * 4294967296) >>> 0, match.rematch, people, alone(people) ? ease : 0)
    if (!match.rematch) {
      for (const g of next.gulls) {
        if (sync || away[g.id]) continue // Flying in or out is a pose, never a spawn point.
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
    if (sync) {
      sync.begin(sync.match + 1, next)
      state = sync.state
    } else Object.assign(state, next)
    resetView()
  }

  function join(sync, rematch, lastWinner) {
    state = sync.state
    match.lastWinner = lastWinner
    match.rematch = rematch
    if (!rematch && state.tick < 60) play('toss', 320)
    resetView()
  }

  function resetView() {
    for (const fx of effects) fx.reset()
    crumbs.reset()
    for (const p of gulls) p.pop = p.drift = 0
    flights.length = hits.length = springs.length = fry.echoes.length = 0
    fry.drift = fry.heat = slow = kick = lift = echo = 0
    match.phase = 'match'
    match.age = state.tick * dt
    remainder = 0
    match.pops.fill(-1)
    if (state.tick < 60) play('whistle', 320, match.rematch)
  }

  function finish() {
    const winner = state.winner
    const g = state.gulls[winner]
    const point = carryPoint(g, gullFrame(g, true))
    crumbs.scatter(point.x, point.y, 56, 32, 3.7)
    match.phase = 'won'
    if (match.room?.sync) event({ type: 'fill', id: winner, value: 8 })
    match.wins[winner]++
    if (alone(state.people) && !match.room?.sync) {
      ease = clamp(ease + (state.people[winner] ? -.35 : .25), -1, 1.5)
      try { localStorage.setItem('fry-fight-ease', ease) } catch { /* Just for this visit then. */ }
    }
    match.age = kick = slow = 0
    const others = state.gulls.filter(p => p !== g).sort((a, b) => a.x - b.x)
    // A short victory leap brings even a rooftop finish into the frame.
    for (const bird of state.gulls) {
      const x = bird === g ? 320 : bird === others[0] ? 218 : 422
      gulls[bird.id].endX = x
    }
  }

  // Offset only the picture, easing the gust out at ground contact.
  // Collision, aim and all bot decisions still use the replay coordinates.
  function drift(p, wind, airborne) {
    p.drift = airborne ? Math.max(-8, p.drift + wind * dt) : Math.min(0, p.drift + 65 * dt)
  }

  function advance(seconds, wet, wind) {
    const sync = match.room?.sync, seat = match.room?.seat || 0
    const gasp = Math.min(slow, seconds)
    slow -= gasp
    if (!sync?.seat) seconds -= .6 * gasp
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
        ageEffects(wind)
        crumbs.step(state, wind, false)
        remainder -= dt
      }
      crumbs.plot(fry)
      celebration(match)
      return seconds
    }
    for (const pose of gulls) pose.white = false
    if (sync) {
      for (const e of sync.replay()) event(e, wet)
      remainder = sync.due(seconds, performance.now()) * dt
    } else remainder += seconds
    while (remainder + 1e-10 >= dt && state.winner < 0) {
      match.time += dt
      ageEffects(wind)
      const f = state.fry, owner = f.owner
      inputs[0]?.sample?.(state, seat)
      const events = sync ? sync.step(inputs[0], inputs)
        : stepFight(state, seat ? match.room.offline : inputs)
      for (const e of events) event(e, wet)
      if (f.owner >= 0 && (owner !== f.owner || state.tick >= lift)) sendCrumb(state.gulls[f.owner], false)
      const held = f.owner < 0 ? 0 : (state.tick - f.heldSince) * dt
      fry.heat = smooth(0, 6, held)
      drift(fry, wind, f.owner < 0 && f.rest < 0 && f.y < deck.y - 30)
      if (f.owner >= 0) fry.drift = 0
      if (f.projectile >= 0 && state.tick >= echo) {
        echo = state.tick + 8
        fry.echoes.push({ x: Math.round(f.x + fry.drift), y: Math.round(f.y),
          turn: (Math.round(f.angle) % 48 + 48) % 48, start: match.time })
      }
      for (const input of inputs) {
        if (input) input.pressed = input.action = false
      }
      for (const g of state.gulls) {
        drift(gulls[g.id], wind, g.glide && !g.grounded && !g.freeze && g.mode === 'free')
        if (gulls[g.id].pop) gulls[g.id].pop--
        const running = Math.abs(g.vx) >= (state.fry.owner === g.id ? 150 : 175)
        effects[g.id].step(dt, g.x, g.y, g.vx, running && !g.freeze && g.mode !== 'hit' && g.mode !== 'dive', wind)
      }
      crumbs.step(state, wind, true, held)
      remainder -= dt
    }
    if (state.winner >= 0 && (!sync || sync.over)) {
      finish()
      remainder = 0
    }
    const mix = sync ? 1 : remainder / dt
    const lerp = (a, b) => Math.round(a + (b - a) * mix)
    const f = state.fry
    for (const g of state.gulls) {
      const pose = gulls[g.id]
      pose.holding = f.owner === g.id
      pose.winding = g.mode === 'windup'
      const n = sync?.nudge[g.id]
      pose.x = lerp(g.lastX, g.x) + Math.round(n?.x || 0)
      pose.y = lerp(g.lastY, g.y) + Math.round(n?.y || 0)
      pose.facing = g.facing
      pose.surface = below(pose.x, pose.y)
      pose.x = Math.max(34, pose.x + Math.round(pose.drift))
      if (pose.surface === awning && pose.y === awning.y) pose.y += dipAt(pose.x)
      // Bury the bill two pixels, then spring clear without moving the
      // collision body or delaying the player's next input.
      if (g.mode === 'stuck') pose.y += 2
      if (pose.pop && g.grounded && g.mode === 'free') pose.y -= Math.round(6 * Math.sin(pose.pop * Math.PI / 36))
      pose.frame = g.freeze && g.mode !== 'hit' ? gullArt.frames[g.impact][0] : gullFrame(g, pose.holding)
      pose.rotation = g.mode === 'hit' ? (Math.floor(g.timer / 17) * -g.facing + 16) % 4 : 0
      pose.dim = g.mode !== 'hit' && g.mode !== 'dizzy' && g.shield > 0 && Math.floor(g.shield / 18) % 2 === 1
      pose.marker = g.id === seat ? g.marker > 0 || (sync && state.tick < match.room.markedUntil)
        : !seat && inputs[g.id] && g.marker > 0
      pose.bob = Math.round(Math.sin(state.tick * dt * 8) * 3)
      effects[g.id].plot(pose, g.mode === 'dive')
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
      const n = sync?.nudge[3]
      fry.x = Math.max(34, lerp(f.lastX, f.x) + Math.round(fry.drift + (n?.x || 0)))
      fry.y = lerp(f.lastY, f.y) + Math.round(n?.y || 0)
      fry.turn = (lerp(f.lastAngle, f.angle) % 48 + 48) % 48
    }
    fry.spin = f.projectile < 0 ? 0 : Math.abs(f.spin)
    crumbs.plot(fry)
    if (match.phase === 'won') celebration(match)
    return seconds
  }
  // The roster only stages the gulls. A bot can already be stepping under
  // its entrance, and a friend taking over in play never moves its body.
  const away = [0, 0, 0]
  const { flapUp, flapDown, flapLevel } = gullArt.frames
  const wings = [flapUp[0], flapLevel[0], flapDown[0], flapLevel[0]]
  function update(seconds, wet, wind = 0) {
    const elapsed = advance(seconds, wet, wind)
    const room = match.room
    for (let id = 1; id <= 2; id++) {
      const p = gulls[id]
      const leaving = room?.status && !room.people[id] &&
        (match.phase === 'title' || (match.phase === 'won' && match.age > 1.4))
      const before = away[id]
      if (!before && !leaving) continue
      const t = away[id] = clamp(before + (leaving ? 1 : -1) * seconds / .68, 0, 1)
      if (!t || p.holding || (match.phase === 'match' && state.tick > 180)) {
        away[id] = 0
        effects[id].puff(p.x, p.y, 0, 1.4, wet)
        continue
      }
      const dir = id === 1 ? 1 : -1
      p.x += Math.round(((dir > 0 ? 710 : -70) - p.x) * t * t)
      p.y -= Math.round(118 * t + 65 * Math.sin(Math.PI * t))
      p.facing = leaving ? dir : -dir
      p.frame = wings[Math.floor(t * 12) % 4]
      p.count = p.rotation = 0
      p.marker = false
    }
    if (match.phase === 'title' || match.phase === 'won') {
      for (let id = 1; id <= 2; id++) {
        const p = gulls[id]
        effects[id].step(seconds, p.x, p.y, 0, false, wind)
        if (match.phase === 'title' || match.victoryTime >= 1.55) effects[id].plot(p, false)
      }
    }
    return elapsed
  }
  return match
}

// Only change idle artwork, after collision and pickup tests have finished.
function syncBeat(fight, beat) {
  fight.beat = beat
  const index = Math.floor(beat * 4 + 2.5) % 4
  for (const p of fight.gulls) {
    const frames = p.holding ? gullArt.carry.stand : gullArt.frames.stand
    if (!frames.includes(p.frame)) continue
    p.frame = frames[index]
    if (p.holding) {
      const { x, y, angle } = carryPoint(p, p.frame)
      fight.fry.x = x
      fight.fry.y = y
      fight.fry.turn = angle
    }
  }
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
  fry.x = 320
  fry.y = deck.y - 9
  fry.turn = fry.spin = 0
  fry.visible = true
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

function fryEffects(match) {
  let trail = 0, ember = 0
  const crumbs = new ParticlePool()
  function reset() { crumbs.count = trail = ember = 0 }
  function add(x, y, vx, vy, life, size, spark = false) {
    const bit = crumbs.add()
    bit.x = x
    bit.y = y
    bit.vx = vx
    bit.vy = vy
    bit.life = life
    bit.size = size
    bit.ember = spark
  }
  function shatter(x, y) {
    // Clear the star before slowing into a short arc of golden fragments.
    const count = 22 * match.density
    for (let i = 0; i < count && crumbs.count < 64 * match.density; i++) {
      const angle = (i + Math.random()) * Math.PI / count
      const speed = between(112, 203)
      add(x, y, speed * Math.cos(angle), -speed * Math.sin(angle), between(.36, .58), i % 3 ? 2 : 4)
    }
  }
  function scatter(cx, cy, n, spread, force) {
    for (let i = 0; i < n * match.density && crumbs.count < 64 * match.density; i++) {
      add(cx + between(-spread, spread), cy + between(-5, 4),
        between(-46, 46) * force, between(-83, force > 2 ? 24 : -12) * force,
        force > 2 ? between(.62, 1.36) : between(.23, .54),
        (Math.random() < .3 ? 2 : 1) * (force > 2 ? 2 : 1))
    }
  }
  function step(s, wind, trailing, held) {
    const f = s.fry, g = s.gulls[f.owner]
    const moving = g ? g.vx || g.vy || g.mode === 'windup' : f.rest < 0 || f.vx
    if (trailing && f.visible && moving && (trail -= dt) <= 0) {
      const p = g ? carryPoint(g, gullFrame(g, true)) : f
      scatter(p.x, p.y, 1, 28, .5)
      trail = between(.028, .067) / match.density
    }
    if (trailing && held >= 3 && (ember -= dt) <= 0 && crumbs.count < 44 * match.density) {
      const p = carryPoint(g, gullFrame(g, true))
      const spark = held >= 6
      const along = between(-33, 33)
      add(p.x + along * Math.cos(p.angle * radians), p.y + along * Math.sin(p.angle * radians),
        between(-1, 1) * (spark ? 92 : 19), -between(35, spark ? 143 : 54),
        between(.23, .49), spark ? 3 : 1, true)
      ember = (spark ? .048 : .17) / match.density
    }
    for (let i = crumbs.count - 1; i >= 0; i--) {
      const bit = crumbs.items[i]
      bit.x += (bit.vx + wind) * dt
      bit.y += bit.vy * dt
      bit.vy += (bit.ember ? 65 : 360) * dt
      bit.life -= dt
      if (bit.life <= 0 || bit.y > deck.y + 4) crumbs.remove(i)
    }
  }
  function plot(pose) {
    pose.count = 0
    for (let k = 0; k < crumbs.count; k++) {
      const bit = crumbs.items[k]
      for (let j = 0; j < bit.size; j++) {
        const i = pose.count++ * 4
        pose.pixels[i] = Math.round(bit.x + (bit.ember ? -j * bit.vx / 100 : j % 2))
        pose.pixels[i + 1] = Math.round(bit.y) + (bit.ember ? j : Math.floor(j / 2))
        pose.pixels[i + 2] = 5
        pose.pixels[i + 3] = Math.min(1, bit.life * 4) * (j ? .72 : 1)
      }
    }
  }
  return { scatter, shatter, step, plot, reset }
}

const diveStreaks = [17, 28, 21]
function gullEffects(match) {
  const motes = new ParticlePool()
  let trail = 0
  function reset() { motes.count = trail = 0 }
  function mote(type, life, x, y, vx, vy, floor = Infinity, gravity = 0) {
    const m = motes.add()
    m.type = type
    m.life = life
    m.age = 0
    m.settled = false
    m.x = x
    m.y = y
    m.vx = vx
    m.vy = vy
    m.floor = floor
    m.gravity = gravity
    return m
  }
  function puff(x, y, side, size, wet) {
    for (let n = 0; n < size * 9 * match.density && motes.count < 64; n++) {
      const dir = side || (n % 2 ? -1 : 1)
      const water = Math.random() < wet
      mote(water ? 2 : 1, between(.15, .32), x + dir * between(2, 10), y - 2,
        dir * between(19, 75) * size, -between(14, water ? 94 : 45) * size, y)
    }
  }
  function gaps(x, wet) {
    for (let i = 0; i < 12 * match.density && motes.count < 64; i++) {
      const side = i % 2 ? 1 : -1
      mote(Math.random() < wet ? 2 : 1, .37, x + side * 19, deck.y + 2,
        side * between(10, 52), -between(64, 138), deck.y + 2, 715)
    }
  }
  function feathers(x, y, dir) {
    const count = match.density === 1 ? (Math.random() < .5 ? 2 : 3) : (Math.random() < .75 ? 1 : 2)
    for (let n = 0; n < count && motes.count < 64; n++) {
      mote(3, between(.87, 1.4), x - dir * between(12, 24), y - between(18, 35),
        -dir * between(16, 35), between(-26, -4)).phase = n * 2.5
    }
  }
  function burst(x, y, dir, dive) {
    const amount = (dive ? 24 : 16) * match.density
    for (let i = 0; i < amount && motes.count < 88; i++) {
      mote(3, Infinity, x + between(-13, 13), y - between(13, 37),
        dir * between(-192, 275), between(-175, -20), deck.y + between(-5, 10)).phase = i * 2.4
    }
  }
  function step(dt, x, y, vx, fast, wind) {
    if (fast && motes.count < 64 && (trail -= dt) <= 0) {
      trail = between(.032, .065)
      mote(4, .115, x - Math.sign(vx) * between(22, 31),
        y - between(14, 40), -vx * .16, 0).length = between(7, 17)
    }
    for (let i = motes.count - 1; i >= 0; --i) {
      const m = motes.items[i]
      m.age += dt
      if (!m.settled) {
        if (m.gravity || m.type === 2) m.vy += (m.gravity || 760) * dt
        if (m.type === 3) {
          m.vy = Math.min(58, m.vy + 270 * dt)
          m.vx *= 1 - 3.8 * dt
        }
        m.x += (m.vx + (m.type === 3 ? wind : 0)) * dt
        m.y += m.vy * dt
        if (m.type === 3 && m.y >= m.floor) {
          m.settled = true
          m.y = m.floor
          m.life = m.age + 1.25
        }
      }
      if (m.age >= m.life || ((m.gravity || m.type === 2) && m.y >= m.floor)) motes.remove(i)
    }
  }
  function plot(pose, diving) {
    pose.count = 0
    if (diving) {
      for (let lane = -1; lane <= 1; lane++) {
        const length = diveStreaks[lane + 1]
        for (let n = 0; n < length; n++) {
          const i = pose.count++ * 4
          pose.pixels[i] = pose.x - pose.facing * (35 + n + lane * 5)
          pose.pixels[i + 1] = pose.y - 54 - n + lane * 5
          pose.pixels[i + 2] = 4
          pose.pixels[i + 3] = .97 * (1 - (n / length) ** 2)
        }
      }
    }
    let m, fade
    function pixel(dx, dy, opacity) {
      const i = pose.count++ * 4
      pose.pixels[i] = Math.round(m.x + dx)
      pose.pixels[i + 1] = Math.round(m.y + dy)
      pose.pixels[i + 2] = m.type
      pose.pixels[i + 3] = opacity * Math.min(1, 2 * fade)
    }
    for (let j = 0; j < motes.count; j++) {
      m = motes.items[j]
      fade = m.settled ? Math.min(1, (m.life - m.age) * 2) : 1 - m.age / m.life
      if (m.type === 4) {
        for (let i = 0; i < m.length * fade; i++) pixel(i * Math.sign(m.vx), 0, .64 * fade)
      } else if (m.type === 3) {
        const angle = m.age * 10 + m.phase
        const dx = m.settled ? 0 : 5 * Math.sin(angle), dy = m.settled ? 0 : 2 * Math.cos(angle)
        for (let i = -2; i <= 2; i++) {
          const slope = m.settled ? 0 : Math.round(i * .8 * Math.cos(angle))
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
  return { puff, gaps, feathers, burst, step, plot, reset }
}
