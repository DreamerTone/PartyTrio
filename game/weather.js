// All positions below are in the 640 x 427 world, including the shake.
// Integrate subpixel velocities, then quantize only when plotting a pixel.
function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const between = (a, b) => a + (b - a) * Math.random()

// Keep live particles at the front. Retire in reverse order so the particle
// swapped in from the end has already had its turn this frame.
class ParticlePool {
  items = []
  count = 0
  add() {
    return this.items[this.count++] ??= {}
  }
  remove(i) {
    const spare = this.items[i]
    this.items[i] = this.items[--this.count]
    this.items[this.count] = spare
  }
}

function makeWeather(play) {
  const { posts, floor, platforms, waves } = layout
  const width = waves.width
  // Four independent coverage masks in one texture. Only the bolt emits.
  const far = 0, near = 1, spray = 2, bolt = 3
  const mask = new Uint8Array(w * h * 4)
  const heights = new Uint8Array(w * 4)
  const state = {
    mask, heights, update, scroll: [0, 0, 0], shake: [0, 0],
    flash: 0, strike: [0, 0], dip: 0, gust: 0, sputter: 0
  }
  function pixel(x, y, k, value) {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const i = (y * w + x) * 4 + k
    mask[i] = Math.max(mask[i], value)
  }

  let age = 0, shakeAt = -1, nextStrike, lastStrike = -10
  const drops = [], drips = []
  const splashes = new ParticlePool(), rings = new ParticlePool(), runoff = new ParticlePool()
  let dropCount = 0, stride = 1
  const [roof, awning, ...crates] = platforms
  const tips = [435, 448, 461, 475, 488, 501, 514, 528, 541, 554, 567, 580]
  const inside = (x, surface) => x >= surface.x[0] && x <= surface.x[1]
  const onDeck = x => x > 174 && x < 511
  const dip = x => heights[Math.round(x) * 4 + 3] - 1
  function resetDrop(d, first) {
    d.x = between(0, w)
    d.y = first ? between(-20, h) : -1
    d.speed = d.back ? between(205, 315) : between(385, 560)
    d.length = Math.round(d.back ? between(3, 7) : between(8, 17))
    d.depth = Math.random()
    d.fade = between(.45, 1)
  }

  function splash(x, y, count, strength) {
    for (let i = 0; i < count && splashes.count < 1680 / stride; i++) {
      const speed = between(24, 63) * strength
      const d = splashes.add()
      d.x = x
      d.y = y
      d.vx = between(-47, 34) * strength
      d.vy = -speed
      d.surface = y + 1
      d.gravity = 460
      d.size = 1
      d.alpha = between(90, 207)
      d.life = d.deck = 0
    }
    if (rings.count < 120 / stride && y >= floor.back && y < floor.front && onDeck(x)) {
      const ring = rings.add()
      ring.x = Math.round(x)
      ring.y = Math.round(y)
      ring.radius = between(5, 13)
      ring.age = 0
    }
  }

  // Depth decides whether a drop passes in front of a ledge or hits it.
  function landing(x, y, next, depth) {
    if (next < roof.y || y > floor.front) return
    if (depth < .44) {
      if (y < roof.y && next >= roof.y && inside(x, roof)) return roof.y
      const top = awning.y + Math.max(0, Math.round((449 - x) * .85)) + dip(x)
      if (y < top && next >= top && inside(x, awning)) return top
    }
    if (depth < .72) {
      for (const box of crates) {
        if (y < box.y && next >= box.y && inside(x, box)) return box.y
      }
    }
    const deck = floor.back + 3 + Math.floor(depth * 30)
    if (y < deck && next >= deck && (onDeck(x) || depth > .87)) return deck
  }

  function rain(dt, strength) {
    const slant = state.gust
    const count = Math.ceil(750 * strength / stride)
    for (let i = 0; i < count; i++) {
      const d = drops[i] ??= { back: i % 3 !== 0 }
      if (i >= dropCount) resetDrop(d, true)
      const dy = d.speed * dt
      d.x = (d.x - dy * slant + w) % w
      const hit = !d.back && landing(d.x, d.y, d.y + dy, d.depth)
      d.y += dy
      if (hit) {
        splash(d.x, hit, 3, 1)
        d.y = hit
      }
      const len = d.length
      const opacity = d.fade * (d.back ? 82 : 150)
      for (let j = 0; j < len; j++) {
        pixel(Math.round(d.x + j * slant), Math.round(d.y) - j, d.back ? far : near,
          opacity * (1 - .84 * j / len))
      }
      if (hit || d.y > (d.back ? 155 + d.depth * 104 : h + len)) {
        resetDrop(d, false)
      }
    }
    dropCount = count

    // Beads gather at the bottoms of the scallops before detaching.
    if (strength < .15) return
    for (let i = 0; i < tips.length; i += stride) {
      const d = drips[i] ??= { y: 186, t: -between(.1, 2.8) }
      d.t += dt
      if (d.t < -.31) continue
      const x = tips[i] - Math.max(0, d.t) ** 2 * 49 * slant
      const y = 186 + dip(tips[i]) + Math.max(0, d.t) ** 2 * 310
      const hit = landing(x, d.y, y, .5)
      const len = d.t < 0 ? 1 + Math.floor(8 * (d.t + .31)) : 2 + Math.floor(d.t * 12)
      for (let j = 0; j < len; j++) {
        pixel(Math.round(x), Math.round(hit || y) - j, near, 190 - 15 * j)
      }
      d.y = y
      if (hit || y > floor.front) {
        if (hit) splash(x, hit, 5, 1.15)
        d.y = 186
        d.t = -between(.48, 2.4) / strength
      }
    }
  }

  function burst(x, y, giant, scale) {
    play?.('wave', x, giant, scale)
    const count = (giant ? 850 : 96 * scale) / stride
    const spread = giant ? 49 : 11
    for (let i = 0; i < count && splashes.count < 1680 / stride; i++) {
      const side = between(-1, 1)
      const jet = (1 - .48 * side * side) * between(.34, 1)
      const speed = jet * (giant ? 380 : 188 * scale)
      const d = splashes.add()
      d.x = x + side * spread
      d.y = y + Math.abs(side) * spread * .53 + between(-5, 7)
      d.vx = side * between(20, giant ? 113 : 78) - between(0, giant ? 88 : 32)
      d.vy = -speed
      d.gravity = 480
      d.surface = y + 20
      d.life = -between(0, .19)
      d.size = between(1, giant ? 3.3 : 2)
      d.alpha = between(105, 254)
      d.deck = giant && speed > 214 ? between(floor.back + 4, floor.front - 6) : 0
    }
  }

  function droplets(dt) {
    for (let i = splashes.count - 1; i >= 0; i--) {
      const d = splashes.items[i]
      d.life += dt
      if (d.life < 0) continue
      d.x += d.vx * dt
      d.y += (d.vy + d.gravity * dt * .5) * dt
      d.vy += d.gravity * dt
      const landed = d.deck && d.y >= d.deck && (onDeck(d.x) || d.deck >= floor.feet)
      if (d.vy > 0 && (d.y >= d.surface || landed)) {
        if (landed) {
          splash(d.x, d.deck, 3, 1.36)
          if (runoff.count < 160 / stride) {
            const r = runoff.add()
            r.x = d.x
            r.y = d.deck
            r.vx = d.vx * .13
            r.seam = Math.ceil((d.deck - floor.back) / 5) * 5 + floor.back
            r.age = 0
          }
        }
        splashes.remove(i)
        continue
      }
      const x = Math.round(d.x), y = Math.round(d.y)
      const size = d.size - d.life * 2.3
      pixel(x, y, spray, d.alpha)
      if (size > 1.25) pixel(x, y + 1, spray, d.alpha * .74)
      if (size > 1.7) pixel(x + 1, y, spray, d.alpha * .84)
      if (size > 2.35) pixel(x + 1, y + 1, spray, d.alpha)
    }
    // Sheets of foam fan out towards a plank seam, sink into it, then
    // bead under the pier. The spray channel composites above the players.
    for (let i = runoff.count - 1; i >= 0; i--) {
      const r = runoff.items[i]
      r.age += dt
      const t = r.age / .56
      const x = Math.round(r.x + r.vx * Math.min(t, 1))
      if (t < 1) {
        const y = Math.round(r.y + (r.seam - r.y) * smooth(0, .7, t))
        const width = Math.round(7 * Math.sin(t * Math.PI))
        for (let j = -width; j <= width; j++) pixel(x + j, y, spray, 175 * (1 - t))
      } else if (t < 1.8) {
        const y = floor.beamBottom + Math.round(121 * (t - 1) ** 2)
        for (let j = 0; j < 6 && y - j > floor.beamBottom; j++) pixel(x, y - j, spray, 148 - 22 * j)
      } else runoff.remove(i)
    }
    for (let i = rings.count - 1; i >= 0; i--) {
      const r = rings.items[i]
      r.age += dt * 2.3
      if (r.age > 1) {
        rings.remove(i)
        continue
      }
      const radius = Math.round(r.radius * Math.sqrt(r.age))
      for (let x = -radius; x <= radius; x++) {
        const dy = Math.round(Math.sqrt(radius * radius - x * x) * .21)
        const a = (1 - r.age) * 122
        if (r.y + dy < floor.front) pixel(r.x + x, r.y + dy, near, a)
        pixel(r.x + x, r.y - dy, near, a * .55)
      }
    }
  }

  // The painted breakers in wave-big crest at columns 148 and 522.
  // Solve for their arrival at each post, including across the tile wrap.
  const speed = 65.5, phase = 246
  const impacts = posts.flatMap(([, x], index) =>
    [148, 522].map(crest => ({ x, crest, index })))
  function rollers(dt, swell, entering) {
    const shifts = state.scroll
    shifts[0] = Math.round(age * 19 - 40) % width
    shifts[1] = Math.round(age * 37 - 180) % width
    const distance = age * speed + phase
    shifts[2] = Math.round(distance) % width
    let slam = 0, center
    for (const hit of impacts) {
      const along = hit.x + distance - hit.crest
      const lap = Math.round(along / width)
      const t = (along - lap * width) / speed
      // One post farther left each pass, giving ~10 seconds between slams.
      const giant = hit.crest === 148 && hit.index < posts.length - 1 && (lap + hit.index) % posts.length === 0
      if (giant && Math.abs(t) < 1) {
        center = hit.x - t * speed
        slam = smooth(-.94, -.04, t) * (1 - smooth(.02, .79, t))
      }
      if (t >= 0 && t < dt && swell > .55 && entering) {
        const high = hit.crest === 148
        burst(hit.x, frontY(hit.x, giant ? 1 : 0, swell) + (high ? 23 : 35),
          giant, (high ? 1 : .7) * swell)
        if (giant) shakeAt = age
      }
    }

    // Interfering swells travel independently of the wind-driven crests.
    // The same column elevations drive the shader and the physical impacts.
    for (let x = 0; x < w; x += stride) {
      const a = Math.sin(x * .048 + 2.6 * age)
      const b = Math.sin(x * .083 - 1.88 * age)
      const c = Math.sin(x * .031 + 2.17 * age)
      const lift = slam && slam * (1 - smooth(0, 136, Math.abs(x - center)))
      heights[4*x] = Math.round(236 + a * 2.5 + b * 1.4 + 28 * (1 - swell)) - 200
      heights[4*x+1] = Math.round(338 + c * 6 + a * 3 + 70 * (1 - swell)) - 200
      heights[4*x+2] = frontY(x, lift, swell) - 200
      if (stride === 2) {
        // Share the heave, never the painted pixels or the awning channel.
        const j = 4 * x
        heights[j + 4] = heights[j]
        heights[j + 5] = heights[j + 1]
        heights[j + 6] = heights[j + 2]
      }
    }
    const t = age - shakeAt
    state.shake[0] = Math.round(1.7 * Math.sin(99 * t) * (1 - smooth(0, .26, t)))
    state.shake[1] = Math.round(-2 * Math.cos(81 * t) * (1 - smooth(0, .32, t)))
  }

  function frontY(x, lift, swell) {
    const heave = 8 * Math.sin(x * .024 + age * 2.9) + 4 * Math.sin(x * .061 - age * 2)
      + 2 * Math.sin(x * .108 + age * 3.8)
    const top = 330 + heave * swell + (1 - swell) * 99 - 53 * lift
    return Math.max(h - waves.big, Math.round(top))
  }

  // Subdivide the channel once per strike. Both return strokes follow
  // the same ionized path, with fainter forks branching into the clouds.
  const channel = []
  function arc(x, y, endX, endY, power) {
    const length = Math.max(Math.abs(endX - x), Math.abs(endY - y))
    if (length > 4) {
      const mx = (x + endX) * .5 + between(-.24, .24) * length
      const my = (y + endY) * .5 + between(-.12, .12) * length
      arc(x, y, mx, my, power)
      arc(mx, my, endX, endY, power)
      if (power === 255 && length > 17 && Math.random() < .65) {
        arc(mx, my, mx + between(-50, 50), my + between(12, 46), between(87, 190))
      }
      return
    }
    for (let i = 0; i <= Math.ceil(length); i++) {
      const f = i / Math.ceil(length)
      const px = Math.round(x + (endX - x) * f)
      const py = Math.round(y + (endY - y) * f)
      if (py < layout.horizon) channel.push(px, py, power)
    }
  }

  let echo
  function lightning(time, entering) {
    if (entering && age >= nextStrike && time - lastStrike >= 5) {
      lastStrike = time
      nextStrike = age + between(5, 9.9)
      const x = between(373, 460), y = between(37, 77)
      const top = x + between(-94, 62)
      state.strike[0] = top
      state.strike[1] = y
      play?.('thunder', x)
      channel.length = 0
      arc(top, y, x, layout.horizon, 255)
      echo = Math.random() < .64
    }
    const t = time - lastStrike
    const flash = Math.exp(-t * 10) + (echo && t >= .165 ? .66 * Math.exp((.165 - t) * 14) : 0)
    state.flash = flash < .006 ? 0 : flash
    state.dip = smooth(.14, .3, t) * (1 - smooth(.36, 1.22, t))
    if (state.flash) {
      for (let i = 0; i < channel.length; i += 3) {
        const x = channel[i], y = channel[i + 1], power = channel[i + 2]
        pixel(x, y, bolt, power)
        if (power === 255) pixel(x + 1, y, bolt, 121)
      }
    }
  }

  function update(time, dt, mood, entering, fight, reduced = false) {
    stride = reduced ? 2 : 1
    if (fight?.springs.length || mood.wind) {
      for (let x = 429; x <= 591; x++) heights[4*x+3] = 1 + (fight?.dipAt(x) || 0)
    }
    if (!entering && !mood.wind && !mood.rain && !mood.swell && !mood.storm) {
      if (age) {
        age = state.flash = state.dip = state.sputter = state.gust = 0
        dropCount = splashes.count = rings.count = drips.length = runoff.count = 0
        state.shake.fill(0)
        shakeAt = -1
      }
      return
    }
    if (!age) nextStrike = between(6.9, 8.5)
    age += dt
    mask.fill(0)
    state.gust = mood.wind * (.45 + .145 * Math.sin(age * 1.89) +
      .113 * Math.sin(age * .91) + .058 * Math.sin(age * 3.24))
    state.sputter = smooth(2.3, 3.7, age) * (1 - smooth(5.8, 7.3, age)) * mood.wind
    rollers(dt, mood.swell, entering)
    rain(dt, mood.rain)
    droplets(dt)
    lightning(time, entering)
  }

  return state
}
