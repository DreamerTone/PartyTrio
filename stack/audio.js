// The song in three versions that run side by side, and one file with every
// sound. Nothing plays before the first touch, because browsers want it so.
function makeAudio(interrupt) {
  const base = artFolder.replace('art/', ''), fetched = name => fetch(base + name).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
  const effectFile = fetched('sounds/effects.wav'), songs = ['day', 'night', 'storm']
  const loudness = .7, lead = .25, length = 64
  let paused = false, ctx, master, muffle, effects, buffers, loop = null, creak = 0, squeak = 0, songFiles = null
  const audio = { hear, update, unlock, play, pause, seat: 0, load: () => { songFiles ??= songs.map(name => fetched('music/' + name + '.mp3')); prepare() } }

  function pause(value) {
    paused = value
    if (!ctx) return
    if (document.hidden || paused) ctx.suspend().catch(() => {})
    else ctx.resume().catch(() => {})
  }
  function unlock() {
    if (paused || document.hidden) return
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return
      ctx = new Context({ latencyHint: 'interactive' })
      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'interrupted') interrupt()
      })
      try { navigator.audioSession && (navigator.audioSession.type = 'ambient') } catch { /* Only Safari has it. */ }
      const guard = ctx.createDynamicsCompressor()
      guard.threshold.value = -7
      guard.ratio.value = 6
      guard.release.value = .18
      master = ctx.createGain()
      master.gain.value = loudness
      master.connect(guard).connect(ctx.destination)
      muffle = ctx.createBiquadFilter()
      muffle.type = 'lowpass'
      muffle.frequency.value = 900
      muffle.connect(master)
      effectFile.then(file => file && ctx.decodeAudioData(file.slice(0))).then(b => effects = b).catch(() => {})
      prepare()
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(type, unlock, { passive: true })
  async function prepare() {
    if (!ctx || !songFiles || buffers) return
    buffers = []
    buffers = await Promise.all(songFiles.map(async file => {
      const data = await file
      return data ? ctx.decodeAudioData(data).catch(() => null) : null
    }))
  }

  // `level` is how loud the loudest moment comes out, in dB. The song sits at
  // about -27, so a bell stands clear of it and a footstep stays underneath.
  function play(name, x = 320, level = -24, rate = 1, delay = 0) {
    if (!effects || ctx.state !== 'running') return
    const [at, long, loud] = sounds[name], source = ctx.createBufferSource(), volume = ctx.createGain(), side = ctx.createStereoPanner()
    source.buffer = effects
    source.playbackRate.value = rate
    volume.gain.value = 10 ** ((level + 3 - loud) / 20) / loudness
    side.pan.value = clamp((x - 320) / 420, -.75, .75)
    source.connect(volume).connect(side).connect(master)
    source.start(ctx.currentTime + delay, at, long)
  }
  const vary = () => .96 + .08 * Math.random()
  // A burger that grows climbs a scale that fits the song.
  const steps = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = count => 2 ** (steps[Math.min(steps.length - 1, Math.max(0, count - 1))] / 12)

  function hear(s, e, layers) {
    const { type, x, value, id } = e, other = id >= 0 && id !== audio.seat ? -6 : 0
    switch (type) {
      case 'jump': return play('jump', x, -36 + other, vary())
      case 'land': return value > 240 ? play('land', x, -35 + other, vary()) : 0
      case 'boing': return play('boing', x, -23 + other, vary())
      case 'grab': return play('grab', x, -29 + other, vary())
      case 'toss': case 'throw': return play('toss', x, -30 + other, vary())
      case 'catch': return play('catch', x, -26 + other, vary())
      case 'stack': return play('stack', x, -24, note(layers))
      case 'perfect': return play('perfect', x, -21, note(layers))
      case 'pinned': return play('ready', x, -25, 1.5)
      case 'topple': return play('topple', x, -17)
      case 'splat': return play('splat', x, -22, vary())
      case 'netted': return play('boing', x, -27, 1.4)
      case 'fed':
        play('gulp', 110, -23, .8)
        return play('chomp', 110, -30, 1.2, .1)
      case 'sizzle': return play('sizzle', x, -26, vary())
      case 'ready': return play('ready', x, -20)
      case 'burnt': return play('burnt', x, -19)
      case 'order': return play('order', x, -21, vary())
      case 'no': return play('no', x, -21)
      case 'served':
        play('served', x, -16)
        if (e.straight) play('served', x, -21, .76, .19)
        return
      case 'storm': return play('storm', x, -16, vary())
      case 'clean': return play('catch', x, -31, 1.3)
      case 'down': return play('set', x, -30, 1.5)
      case 'set': return play('set', x, -19)
      case 'heal': return play('heart', x, -17)
      case 'step': return play('step', x, value ? -21 : -30, vary())
      case 'dusk': return play('sulk', 110, -24, 1.35, 2.2)
      case 'hungry': return play('burp', 110, -22, .8)
      case 'snort': return play('snort', 110, -19)
      case 'chomp':
        play('chomp', 130, -15)
        play('fed', 200, -18, 1, .5)
        return play('burp', 110, -18, 1, 1.5)
      case 'sulk': return play('sulk', 110, -15)
      case 'morning': return play('day', 320, -19, 1, .5)
      case 'open': return play('open', 320, -20)
      case 'gust': return play('snort', x, -29, .55)
      case 'gulp': return play('gulp', x, -28, 1.3)
    }
  }

  function begin(seconds) {
    const now = ctx.currentTime + .03
    loop = { at: now - seconds, parts: buffers.map((buffer, i) => {
      if (!buffer) return null
      const source = ctx.createBufferSource(), volume = ctx.createGain()
      volume.gain.value = 0
      source.buffer = buffer
      source.loop = true
      source.loopStart = lead
      source.loopEnd = lead + length
      source.connect(volume).connect(muffle)
      source.start(now, lead + seconds % length)
      return { source, volume: volume.gain }
    }) }
  }

  // Beat one falls on the tortoise's step. If the two drift apart, the song
  // runs a tiny bit faster or slower until they meet again.
  function update(s, seconds, phase, day) {
    if (!ctx || ctx.state !== 'running') return
    const c = s.cooks[audio.seat], p = c.plate >= 0 && s.plates[c.plate]
    creak -= seconds
    if (phase === 'play' && p && creak <= 0 && Math.abs(p.lean) > 13 && !p.pinned) {
      play('creak', p.x, -33 + Math.min(10, Math.abs(p.lean) - 13), .9 + Math.abs(p.lean) / 60)
      creak = .55
    }
    if (!buffers?.length) return
    const place = s.tick / second
    if (!loop) return begin(place % length)
    let off = (place - (ctx.currentTime - loop.at)) % 1
    if (off > .5) off -= 1
    if (off < -.5) off += 1
    const rate = Math.abs(off) < .012 ? 1 : 1 + clamp(off * .2, -.012, .012), now = ctx.currentTime
    loop.at -= (rate - 1) * seconds
    const dark = smooth(3.35, 4.3, day.hour) * (1 - smooth(5.5, 6, day.hour)), wild = (1 - dark) * day.storm
    const level = phase === 'play' ? .5 : phase === 'title' ? .3 : .16
    ;[1 - dark - wild, dark, wild].forEach((share, i) => {
      const part = loop.parts[i]
      if (!part) return
      part.source.playbackRate.setTargetAtTime(rate, now, .05)
      part.volume.setTargetAtTime(level * Math.sqrt(clamp(share, 0, 1)), now, .35)
    })
    muffle.frequency.setTargetAtTime(phase === 'play' ? 19000 : phase === 'title' ? 2600 : 700, now, .4)
  }
  return audio
}
