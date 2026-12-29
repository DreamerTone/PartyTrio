// Unlock inside a user gesture. Keep one context across interruptions and
// discard any delayed effects when leaving the page, including thunder.
function enableSound(music, seat = () => 0) {
  // Asked for right away, so the very first PLAY already has its sounds.
  const recorded = fetch('game/sounds/effects.wav').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
  let context, mix, active = false, paused = false
  function start() {
    if (paused || document.hidden || (active && context.state === 'running')) return
    try {
      context ??= new AudioContext({ latencyHint: 'interactive' })
      context.resume().catch(() => {}) // Safari can require the end of a touch.
      mix ??= pierMix(context, music, recorded, seat)
      if (!active) mix.fadeIn()
      active = true
    } catch {
      // Audio can be unavailable even on browsers with working WebGL.
      active = false
    }
  }
  function stop() {
    if (!active) return
    active = false
    mix.silence()
    context.suspend().catch(() => {})
  }
  function restore() {
    if (mix && !document.hidden) start()
  }
  for (const event of ['pointerdown', 'touchstart', 'touchend', 'keydown']) {
    window.addEventListener(event, start, { passive: true })
  }
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : restore())
  window.addEventListener('pagehide', stop)
  window.addEventListener('pageshow', restore)
  function play(event, ...args) {
    if (active) mix[event](...args)
  }
  play.unlock = start
  play.pause = value => {
    paused = value
    if (paused) stop()
    else restore()
  }
  return play
}

const masterLevel = .65

function pierMix(ctx, music, recorded, seat) {
  // Independent randomness keeps sound from changing weather or animation.
  let seed = Date.now() >>> 0
  function random(low, high) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return low + (high - low) * (seed / 4294967296)
  }
  const pan = x => clamp((2 * x / layout.canvas[0] - 1) * .86, -.9, .9)
  const master = ctx.createGain()
  master.gain.value = 0
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -13
  limiter.knee.value = 8
  limiter.ratio.value = 4
  limiter.release.value = .22
  master.connect(limiter).connect(ctx.destination)
  music?.connect(ctx, master)
  const playing = new Set()


  // The audio thread filters one shared noise buffer. Independent offsets
  // and playback rates keep the two sides of the surf out of phase.
  const noise = ctx.createBuffer(1, 131072, 32000)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)

  function voice(x, type, hz, q, at, length) {
    const volume = ctx.createGain()
    volume.gain.value = 0
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan(x)
    volume.connect(stereo).connect(master)
    let source, frequency
    if (type === 'sine' || type === 'triangle') {
      source = ctx.createOscillator()
      source.type = type
      frequency = source.frequency
      source.connect(volume)
      source.start(at)
    } else {
      const filter = ctx.createBiquadFilter()
      filter.type = type
      filter.Q.value = q
      frequency = filter.frequency
      source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      source.playbackRate.value = random(.83, 1.13)
      source.connect(filter).connect(volume)
      source.start(at, random(0, noise.duration))
    }
    frequency.value = hz
    if (length) {
      playing.add(source)
      source.onended = () => playing.delete(source)
      source.stop(at + length + .01)
    }
    return { gain: volume.gain, frequency, pan: stereo.pan }
  }

  // A rounded attack and an exponential tail, returning to zero before stop.
  function hit(x, type, from, to, level, length, attack, delay = 0, q = .75) {
    const at = ctx.currentTime + delay
    const pitch = random(.945, 1.055)
    const v = voice(x, type, from * pitch, q, at, length)
    v.frequency.setValueAtTime(from * pitch, at)
    v.frequency.exponentialRampToValueAtTime(to * pitch, at + length * .8)
    v.gain.setValueAtTime(0, at)
    v.gain.linearRampToValueAtTime(level * random(.91, 1.05), at + attack)
    v.gain.exponentialRampToValueAtTime(level * .005, at + length)
    v.gain.linearRampToValueAtTime(0, at + length + .008)
    return v
  }

  // Everything the gulls do is one stretch of game/sounds/effects.wav.
  // effects.json says where: start, length and how loud its loudest moment is.
  let effects = null
  recorded?.then(file => file && ctx.decodeAudioData(file)).then(buffer => { effects = buffer }).catch(() => {})

  // `level` is how loud that moment comes out, in dB. The song averages -25,
  // so a bonk stands well clear of it and a footstep stays underneath.
  function clip(name, x, level, rate = 1, delay = 0) {
    if (!effects) return
    const [start, length, loudness] = gullSounds[name]
    const source = ctx.createBufferSource()
    source.buffer = effects
    source.playbackRate.value = rate * random(.955, 1.05)
    const volume = ctx.createGain()
    volume.gain.value = 10 ** ((level + 3 - loudness) / 20) / masterLevel
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan(x)
    source.connect(volume).connect(stereo).connect(master)
    playing.add(source)
    source.onended = () => playing.delete(source)
    source.start(ctx.currentTime + delay, start, length)
  }

  // Red, the small green one and the big sailor each have their own voice.
  // Your own gull is louder than the others.
  const throat = id => [1, 1.2, .83][id] ?? 1
  const mine = (id, level) => id === seat() ? level : level - 6
  const cry = (x, id) => clip('cry', x, mine(id, -24), throat(id))

  function contact(x, surface, wet, height, id) {
    const crate = surface.name?.endsWith('crate')
    if (height == null) {
      clip(random(0, 1) < .5 ? 'step' : 'step2', x, mine(id, -29), crate ? 1.3 : 1)
      if (wet && !surface.name) clip('wet', x, mine(id, -36), 1.25)
      return
    }
    const weight = Math.min(1, height / 120)
    clip(surface === layout.platforms[1] ? 'awning' : crate ? 'crate' : 'land', x, mine(id, -28 + 7 * weight))
    if (wet && !surface.name) clip('wet', x, mine(id, -33 + 9 * weight * wet))
  }

  let nextSquawk = 0
  function jump(x, id) {
    clip('jump', x, mine(id, -26))
    if (ctx.currentTime >= nextSquawk && random(0, 1) < .18) {
      clip(random(0, 1) < .5 ? 'cry' : 'cry2', x, mine(id, -24), throat(id))
      nextSquawk = ctx.currentTime + random(4, 9)
    }
  }
  const flap = (x, beat, id) => clip(beat % 2 ? 'flap' : 'flap2', x, mine(id, -26), beat === 3 ? .82 : 1)
  const skid = (x, wet, id) => clip('skid', x, mine(id, -29), wet ? .9 : 1)
  const lunge = x => clip('lunge', x, -25)
  const dive = x => clip('dive', x, -26)
  function bonk(x, id) {
    clip('bonk', x, -15)
    clip(['awk', 'awk2', 'awk3'][Math.floor(random(0, 2.99))], x, -18, throat(id), .03)
  }
  const stuck = x => clip('stuck', x, -17)
  const pop = x => clip('pop', x, -20)
  const dizzy = (x, id) => clip('woozy', x, mine(id, -24), throat(id))
  function thud(x, speed) {
    const weight = clamp(speed / 570, .07, 1)
    clip('thud', x, -27 + 12 * weight, 1.08 - .1 * weight)
  }
  const chomp = x => clip('chomp', x, -17)
  const toss = x => clip('toss', x, -23)
  // The slide whistle ends as the fry hits the boards.
  const whistle = (x, dropping) => clip('slide', x, -24, dropping ? 1.35 : 1.05, dropping ? 0 : .45)
  function fill(x, number, high) {
    if (number === 8) {
      clip('fanfare', x, -16)
      clip('laugh', x, -18, throat(Math.round((x - 320) / 58) + 1), .5)
    } else clip('ding', x, -18, 2 ** (([0, 2, 4, 5, 7, 9, 11][number - 1] + (high ? 1 : 0)) / 12))
  }
  function wave(x, giant, scale) {
    if (giant) {
      hit(x, 'lowpass', 275, 64, 1.15, 1.7, .034)
      hit(x, 'bandpass', 1120, 280, .52, 1.85, .092)
      hit(x - 55, 'bandpass', 2280, 840, .17, 1.65, .27, .62)
    } else {
      hit(x, 'bandpass', 590, 180, .21 * scale, .64, .04)
      hit(x, 'bandpass', 1830, 520, .072 * scale, .75, .11)
    }
  }
  function thunder(x) {
    let delay = random(.38, .93)
    hit(x, 'lowpass', random(360, 560), 107, .68, 1.28, .048, delay)
    // Several reflections spread and darken as they roll away.
    for (let i = 0; i < 5; i++) {
      const center = x + random(-65, 65) * i
      hit(center, 'lowpass', random(115, 220), 48, (1 - .14 * i) * random(.82, 1.24),
        random(1.45, 2.6), random(.09, .34), delay, 3)
      delay += random(.23, .54)
    }
  }

  const shores = [52, 588].map(x => ({
    sea: voice(x, 'lowpass', 450, 0), foam: voice(x, 'bandpass', 1100, .72),
    rain: voice(x, 'bandpass', 2500, .7)
  }))
  const wind = voice(360, 'bandpass', 265, 1.25)
  const glide = voice(320, 'bandpass', 840, .9)
  const tumble = voice(320, 'bandpass', 540, .94)
  const signs = ['neon-fries', 'neon-fish'].map((kind, i) => {
    const { x } = layout.lights.find(l => l.kind === kind)
    return { x, buzz: voice(x, 'triangle', 119 + i * 2.3), crackling: false }
  })
  let nextCall = random(5, 14), nextDrop = 0, nextMix = 0

  function update(time, mood, weather, gull, fry) {
    const now = ctx.currentTime
    if (now < nextMix) return
    nextMix = now + .028
    const { night, storm, rain } = mood
    const gust = weather.gust * mood.wind
    const sunset = 1 - night - storm
    const set = (param, value, ease = .09) => param.setTargetAtTime(value, now, ease)
    for (let i = 0; i < shores.length; i++) {
      const { sea, foam, rain: hiss } = shores[i]
      const wave = .5 + .32 * Math.sin(time * .94 + i * 1.3) + .18 * Math.sin(time * 1.73 - i)
      set(sea.frequency, 235 + 220 * sunset + 125 * wave - 70 * storm)
      set(sea.gain, .1 + .08 * wave + .028 * sunset + .2 * storm)
      set(foam.frequency, 870 + 610 * wave + 150 * sunset)
      set(foam.gain, (.01 + .045 * wave ** 2) * (1 - .48 * night + .82 * storm))
      set(hiss.gain, rain * (.031 + .03 * gust))
    }
    set(wind.gain, .17 * gust)
    set(wind.frequency, 160 + 380 * gust)
    set(wind.pan, .38 - gust)
    if (rain > .08 && now > nextDrop) {
      hit(random(0, 640), 'bandpass', random(1250, 3300), 740, .083 * rain, .092, .004, 0, 2)
      nextDrop = now + random(.045, .24) / rain
    }
    set(glide.gain, gullArt.frames.glide.includes(gull.frame) ? .142 : 0, .04)
    set(glide.frequency, 810 + 170 * Math.sin(time * 5))
    set(glide.pan, pan(gull.x), .04)

    // Two passes of the broad face per revolution, panned with the throw.
    const broadside = Math.sin(fry.turn * Math.PI / 24) ** 2
    set(tumble.gain, fry.spin / 76 * (.035 + .121 * broadside), .017)
    set(tumble.frequency, 330 + 680 * broadside, .019)
    set(tumble.pan, pan(fry.x), .03)

    // Use the two dropout windows and storm fault phase from lighting.glsl.
    for (let i = 0; i < signs.length; i++) {
      const sign = signs[i]
      const t = i ? (time + 5) % 17.3 : (time + 2) % 13.7
      const buzz = Math.sin(time * 11 + i * 2.7) + .32 * Math.sin(time * 37)
      const fault = weather.sputter * smooth(.32, 1, buzz)
      const blink = sunset < .75 && (Math.abs(t - .2) < .063 || Math.abs(t - .5) < .13)
      const dim = blink || fault > .45 || weather.dip > .58
      set(sign.buzz.gain, (.004 + .004 * (1 - sunset)) * (dim ? .12 : 1), .021)
      if (dim && !sign.crackling) {
        hit(sign.x, 'bandpass', 2080, 850, .082, .08, .003)
        hit(sign.x, 'bandpass', 1280, 2200, .052, .046, .003, random(.021, .064))
      }
      sign.crackling = dim
    }
    if (sunset > .92 && now >= nextCall) {
      clip('cry', random(35, 605), -38, random(.8, .95))
      nextCall = now + random(13, 32)
    }
  }

  function fadeIn() {
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0, now)
    master.gain.setTargetAtTime(masterLevel, now, .18)
  }
  function silence() {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.value = 0
    for (const source of playing) source.stop()
    playing.clear()
  }
  return { fadeIn, silence, update, contact, jump, cry, flap, skid, wave, thunder, chomp, toss, thud,
    lunge, dive, bonk, stuck, pop, dizzy, whistle, fill }
}
