// Unlock inside a user gesture. Keep one context across interruptions and
// discard any delayed effects when leaving the page, including thunder.
function enableSound(music) {
  let context, mix, active = false, paused = false
  function start() {
    if (paused || document.hidden || (active && context.state === 'running')) return
    try {
      context ??= new AudioContext({ latencyHint: 'interactive' })
      context.resume().catch(() => {}) // Safari can require the end of a touch.
      mix ??= pierMix(context, music)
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

function pierMix(ctx, music) {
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

  // How far each sound has to be lifted to stand clear of the song. Measured
  // as the loudest 50 ms of each one against the song's average.
  const lift = { bonk: 5.6, whistle: 5.6, fill: 12, chomp: 10, toss: 5, thud: 4, lunge: 10, dive: 5.6,
    stuck: 9, pop: 16, jump: 4, flap: 3.5, skid: 4.8, contact: 5, dizzy: 2.8 }
  let push = 1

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
    level *= push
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

  // A short rising cry that breaks downwards, with a softer second harmonic.
  function call(x, distant, id = 0, sad = false) {
    const pitch = random(725, 910) * (distant ? 1.1 : [1, 1.28, .74][id]) * (sad ? .74 : 1)
    const duration = random(.25, .34) * (distant ? 1.65 : sad ? 1.35 : 1)
    const level = distant ? .014 : id ? .051 : .078
    const repeat = distant && random(0, 1) < .56
    const calls = repeat ? 2 : 1
    const before = push
    push = lift.dizzy
    for (let n = 0; n < calls; n++) {
      const delay = n * duration * 1.12
      const at = ctx.currentTime + delay
      const base = pitch * (1 - n * .13)
      for (const harmonic of [1, 2]) {
        const hz = base * harmonic
        const v = hit(x, 'triangle', hz, hz, level / harmonic ** 2,
          duration, duration * .32, delay)
        v.frequency.cancelScheduledValues(at)
        v.frequency.setValueAtTime(hz * .68, at)
        v.frequency.linearRampToValueAtTime(hz * (sad ? 1.04 : 1.16), at + duration * .23)
        v.frequency.linearRampToValueAtTime(hz, at + duration * .39)
        v.frequency.linearRampToValueAtTime(hz * (sad ? .79 : 1.04), at + duration * .47)
        v.frequency.exponentialRampToValueAtTime(hz * (sad ? .33 : .52), at + duration)
      }
      hit(x, 'bandpass', base * 1.7, base, level * 2, duration, .065, delay, 3)
    }
    push = before
  }

  function contact(x, surface, wet, height, id) {
    const landing = height != null
    const weight = (landing ? 1.5 + Math.min(1.8, height / 92) : 1) * (id ? .41 : 1)
    const box = surface.name?.endsWith('crate')
    const cloth = surface === layout.platforms[1]
    const wood = box ? 336 : cloth ? 130 : 216
    const pitch = wood * (landing ? .76 : 1)
    hit(x, 'sine', pitch * 1.14, pitch * .77, .033 * weight, box ? .15 : .105, .005)
    hit(x, 'bandpass', cloth ? 520 : 1310, cloth ? 245 : 685,
      .12 * weight, cloth ? .16 : .075, .004)
    if (box) hit(x, 'triangle', 510, 455, .013 * weight, .12, .003, .015)
    if (wet && !surface.name) {
      hit(x, 'bandpass', 690, 2740, .11 * weight * wet, .135, .019, .008)
      hit(x, 'sine', 580, 1080, .015 * weight * wet, .052, .006, random(.02, .055))
    }
  }

  let nextSquawk = 0
  function jump(x, id) {
    const level = id ? .46 : 1
    hit(x, 'bandpass', 260, 1530, .25 * level, .215, .045)
    hit(x, 'bandpass', 630, 2300, .11 * level, .175, .033, .024)
    if (ctx.currentTime >= nextSquawk && random(0, 1) < .18) {
      call(x, false, id)
      nextSquawk = ctx.currentTime + random(4, 9)
    }
  }
  function flap(x, beat, id) {
    const tired = beat === 3
    const power = (tired ? .72 : 1) * (id ? .44 : 1)
    hit(x, 'bandpass', tired ? 445 : 640, 105, .45 * power, tired ? .27 : .21, .028)
    hit(x, 'bandpass', 1650, 430, .12 * power, .16, .022, tired ? .095 : .067)
    hit(x, 'sine', tired ? 126 : 163, 74, .037 * power, .13, .019)
  }
  function skid(x, wet, id) {
    const level = id ? .47 : 1
    hit(x, 'bandpass', 1450, 420, .2 * level, .19, .018, 0, 1.6)
    hit(x, 'bandpass', wet ? 2100 : 780, 330, .13 * level, .15, .024, .032)
  }
  function lunge(x) {
    hit(x, 'bandpass', 3400, 1230, .34, .076, .004, 0, 1.6)
    hit(x, 'triangle', 820, 250, .041, .067, .003, .016)
  }
  function dive(x) {
    hit(x, 'sine', 1520, 320, .027, .43, .035)
    hit(x, 'bandpass', 2200, 440, .2, .39, .03, 0, 2)
  }
  function bonk(x) {
    hit(x, 'sine', 340, 64, .22, .24, .004)
    hit(x, 'triangle', 1190, 380, .06, .13, .006)
    hit(x, 'lowpass', 1850, 180, .4, .18, .005)
    for (let i = 0; i < 4; i++) {
      hit(x + random(-38, 38), 'bandpass', 1900, 640, .14, .16, .023, .03 + i * .048)
    }
  }
  function stuck(x) {
    hit(x, 'bandpass', 620, 166, .3, .14, .005)
    const now = ctx.currentTime
    const tone = hit(x, 'triangle', 180, 180, .077, .44, .009)
    tone.frequency.cancelScheduledValues(now)
    tone.frequency.setValueAtTime(180, now)
    for (let i = 0; i < 9; i++) {
      const bend = (i % 2 ? -1 : 1) * 205 * Math.exp(-i * .32)
      tone.frequency.linearRampToValueAtTime(362 + bend, now + .043 * (i + 1))
    }
  }
  const pop = x => hit(x, 'sine', 275, 815, .045, .108, .007)
  const dizzy = (x, id) => call(x, false, id, true)
  function thud(x, speed) {
    const weight = clamp(speed / 570, .07, 1)
    hit(x, 'sine', 154, 55, .17 * weight, .31, .009)
    hit(x, 'lowpass', 740, 180, .54 * weight, .24, .007)
    hit(x, 'bandpass', 1270, 510, .24 * weight, .15, .012)
  }
  function chomp(x) {
    hit(x, 'triangle', 390, 145, .057, .13, .006)
    // A handful of tiny cracks in quick succession as the crust breaks.
    for (let i = 0; i < 6; i++) {
      hit(x, 'bandpass', random(1200, 3050), 700, .16, random(.038, .082),
        .003, i * .016 + random(0, .008), 1.4)
    }
  }
  function toss(x) {
    hit(x, 'bandpass', 210, 1280, .34, .26, .054)
    hit(x, 'lowpass', 590, 165, .29, .21, .027)
  }
  function whistle(x, dropping) {
    const start = dropping ? 0 : .62
    hit(x, 'sine', 1740, 380, .026, .71, .3, start)
    hit(x, 'bandpass', 2120, 610, .11, .68, .35, start, 4)
  }
  function fill(x, number) {
    const hz = 523.25 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][number - 1] / 12)
    const now = ctx.currentTime
    for (const ratio of [1, 2]) {
      const v = voice(x, 'sine', hz * ratio, 0, now, .34)
      v.gain.setValueAtTime(0, now)
      v.gain.linearRampToValueAtTime(.067 * push / (ratio * ratio), now + .008)
      v.gain.exponentialRampToValueAtTime(.0001, now + .33)
    }
    if (number === 8) {
      hit(x, 'bandpass', 740, 3000, .28, .38, .016)
      for (const [i, ratio] of [1.25, 1.5, 2].entries()) {
        hit(x, 'triangle', hz * ratio, hz * ratio, .044, .55, .009, (i + 1) * .105)
      }
    }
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
      call(random(35, 605), true)
      nextCall = now + random(13, 32)
    }
  }

  function fadeIn() {
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0, now)
    master.gain.setTargetAtTime(.65, now, .18)
  }
  function silence() {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.value = 0
    for (const source of playing) source.stop()
    playing.clear()
  }
  const sounds = { contact, jump, flap, skid, chomp, toss, thud, lunge, dive, bonk, stuck, pop, dizzy, whistle, fill }
  for (const [name, play] of Object.entries(sounds)) {
    sounds[name] = (...args) => {
      push = lift[name]
      play(...args)
      push = 1
    }
  }
  return { fadeIn, silence, update, wave, thunder, ...sounds }
}
