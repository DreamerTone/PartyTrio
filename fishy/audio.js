// One song per place in two layers, the band and the tune, and one file with
// every sound. Nothing plays before the first touch, because browsers want it so.
function makeAudio(game, table) {
  const base = artFolder, fetched = name => fetch(base + name).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
  const loudness = .75, lead = .25, length = 64, voices = { kitten: 1.36, ginger: .7, black: .8, tabby: .94, white: 1.06, lady: 1.15, tiny: 1.6, sailor: .64, siamese: .97, cream: 1.02 }
  const effectFile = fetched('sounds/effects.wav'), songs = {}
  let ctx, master, muffle, effects, playing = null, paused = false, said = 0, rain = null, night = null
  const audio = { hear, update, unlock, pause, play, over, quiet }
  function quiet() { master?.gain.setTargetAtTime(game.quiet ? 0 : loudness, ctx.currentTime, .05) }

  function unlock() {
    if (paused || document.hidden) return
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return
      ctx = new Context({ latencyHint: 'interactive' })
      try { navigator.audioSession && (navigator.audioSession.type = 'ambient') } catch { /* Only Safari has it. */ }
      const guard = ctx.createDynamicsCompressor()
      guard.threshold.value = -14
      guard.knee.value = 16
      guard.ratio.value = 8
      guard.release.value = .18
      master = ctx.createGain()
      master.gain.value = game.quiet ? 0 : loudness
      master.connect(guard).connect(ctx.destination)
      muffle = ctx.createBiquadFilter()
      muffle.type = 'lowpass'
      muffle.frequency.value = 900
      muffle.connect(master)
      effectFile.then(file => file && ctx.decodeAudioData(file.slice(0))).then(b => effects = b).catch(() => {})
      rain = makeRain()
      night = { river: makeNight('river'), catfish: makeNight('catfish') }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(type, unlock, { passive: true })
  function pause(value) {
    paused = value
    if (!ctx) return
    if (paused || document.hidden) ctx.suspend().catch(() => {})
    else ctx.resume().catch(() => {})
  }
  // Rain is noise, there's no need to load it.
  function makeRain() {
    const n = ctx.sampleRate * 3, buffer = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buffer.getChannelData(c)
      let low = 0
      for (let i = 0; i < n; i++) {
        const v = Math.random() * 2 - 1
        low += (v - low) * .22
        d[i] = low * .5 + (Math.random() < .0009 ? v * .7 : 0)
      }
      for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000)
    }
    const source = ctx.createBufferSource(), volume = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.loopEnd = (n - 2000) / ctx.sampleRate
    volume.gain.value = 0
    source.connect(volume).connect(master)
    source.start()
    return volume.gain
  }

  // On the river the water laps against the boats, and around the big fish
  // crickets and frogs sing. Made here as well, a few seconds that go round.
  function makeNight(name) {
    const rate = ctx.sampleRate, n = rate * 8, buffer = ctx.createBuffer(2, n, rate)
    for (let c = 0; c < 2; c++) {
      const d = buffer.getChannelData(c)
      let low = 0, lower = 0
      for (let i = 0; i < n; i++) {
        const t = i / rate, v = Math.random() * 2 - 1
        low += (v - low) * .06
        lower += (low - lower) * .12
        // Whole waves within eight seconds, so the ends meet.
        const wave = (.5 + .5 * Math.sin(2 * Math.PI * (t * .25 + c * .3))) ** 3 + .6 * (.5 + .5 * Math.sin(2 * Math.PI * (t * .375 + .4 - c * .2))) ** 4
        d[i] = lower * wave * (name === 'river' ? 3.2 : .8)
      }
      const song = (at, long, f, bend, loud) => {
        for (let i = 0; i < long * rate; i++) {
          const t = i / rate, k = Math.floor(at * rate + i) % n
          d[k] += loud * Math.sin(2 * Math.PI * (f * t + bend * t * t)) * Math.sin(Math.PI * t / long) ** 2
        }
      }
      if (name === 'catfish') {
        for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) song(i * 8 / 26 + j * .045 + c * .004, .036, c ? 4150 : 4320, 0, .035)
        for (const [at, f, side] of [[.7, 150, 0], [1.02, 142, 0], [3.4, 118, 1], [3.75, 112, 1], [6.1, 158, 0], [6.38, 150, 0]]) for (let j = 0; j < 9; j++) song(at + j * .026, .022, f * (3 + j % 2), 300, side === c ? .10 : .03)
      } else for (const [at, f, side] of [[1.3, 2650, 0], [1.48, 2900, 0], [4.9, 3150, 1], [5.02, 2800, 1], [5.16, 3300, 1]]) song(at, .11, f, 2200, side === c ? .035 : .012)
    }
    const source = ctx.createBufferSource(), volume = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    volume.gain.value = 0
    source.connect(volume).connect(master)
    source.start()
    return volume.gain
  }

  // `level` is how loud the loudest moment comes out, in dB. The songs sit at
  // about -27, so a shout stands clear of them and a paw stays underneath.
  function play(name, level = -24, rate = 1, side = 0, delay = 0) {
    if (!effects || ctx.state !== 'running' || !sounds[name]) return
    const [at, long, loud] = sounds[name], source = ctx.createBufferSource(), volume = ctx.createGain(), pan = ctx.createStereoPanner()
    source.buffer = effects
    source.playbackRate.value = rate
    volume.gain.value = 10 ** ((level + 3 - loud) / 20) / loudness
    pan.pan.value = clamp(side, -.8, .8)
    source.connect(volume).connect(pan).connect(master)
    source.start(ctx.currentTime + delay, at, long)
  }
  const vary = () => .97 + .06 * Math.random()
  const sideOf = id => id === game.seat ? 0 : [-.5, 0, .5][table.slotOf(id)], voice = id => voices[table.who(id)] || 1

  function hear(s, e) {
    const { type, by, value, id } = e, mine = by === game.seat, side = by >= 0 ? sideOf(by) : 0, quiet = mine ? 0 : -9
    switch (type) {
      case 'round':
        play('round', -22)
        if (id === RAIN) play('thunder', -25, 1, .3, .7)
        return
      case 'pick': return mine && play('pick', -24, vary())
      case 'trick': case 'back': return mine && play('card', -24, vary())
      case 'ready': return play('ready', -24 + quiet, mine ? 1 : 1.15, side)
      case 'serve': return play('slide', -25, vary(), side, .75)
      case 'look': {
        const [name, answer, wait] = [['shake', ['soft', 'hard', 'wet'][id], .08], ['sniff', ['nothing', 'sea', 'stink'][id], .45], ['knock', ['still', 'scratch', 'wobble'][id], .78]][value]
        if (value !== 0) play(name, -23 + quiet, 1, side)
        if (mine || s.place === 1) play(answer, value === 1 ? -23 : -19, 1, mine ? 0 : side, wait)
        return
      }
      case 'cost': return mine && play('coin', -26, .8)
      case 'vote': return play('vote', -24 + quiet, vary(), side)
      case 'votes':
        s.cats.forEach((c, i) => {
          if (i === s.seller || !c.vote) return
          play('stamp', -28, 1, sideOf(i), .1 * i)
          if (c.vote === LIAR && i !== game.seat) play('shout', -22, voice(i) * vary(), sideOf(i), .12 + .1 * i)
        })
        return
      case 'drum': return play('drum', -21)
      case 'lid':
        play('lid', -24)
        return play(id ? 'lie' : 'truth', -24, 1, 0, .3)
      case 'pay': {
        if (value > 0) for (let i = 0; i < Math.min(8, value); i++) play('coin', (mine ? -24 : -34) - Math.min(4, value - 1) - i * .4, 1 + i * .06, side, .05 * i)
        if (value < 0) play('lost', mine ? -22 : -32, 1, side)
        const c = s.cats[by], sells = by === s.seller, right = c.vote && (c.vote === BUY) !== s.dish.lie
        const name = by === eater(s) ? '' : sells ? value > 0 ? 'laugh' : s.dish.lie ? 'eek' : '' : !c.vote ? '' : right ? c.vote === BUY ? 'yum' : 'laugh' : c.vote === BUY ? 'yuck' : 'eek'
        if (name) play(name, mine ? -25 : -24, voice(by) * vary(), side, .1 + .12 * by)
        return
      }
      case 'eat':
        play('slide', -30, 1.7)
        play('gulp', mine ? -17 : -20, voice(by), side, .5)
        return play(id ? 'yum' : 'yuck', mine ? -20 : -21, voice(by) * vary(), side, .72)
      case 'twitch': return mine && play('twitch', -19)
      case 'calm': return mine && play('calm', -22)
      case 'tell': return newsNow(s) !== DARK && play('tell', mine ? -20 : -25, voice(by), side)
      case 'swallow': return play('swallow', -20, 1, 0, .5)
      case 'tally': return play('bell', -23)
    }
  }
  function over(won) { play(won ? 'win' : 'lose', -17, 1, 0, .3) }

  function song(name) {
    songs[name] ??= Promise.all(['band', 'tune'].map(async layer => {
      const file = await fetched('music/' + name + '-' + layer + '.mp3')
      return file ? ctx.decodeAudioData(file).catch(() => null) : null
    }))
    return songs[name]
  }
  async function begin(name) {
    const mine = playing = { name, layers: [] }, buffers = await song(name)
    if (playing !== mine) return
    const now = ctx.currentTime + .05
    mine.layers = buffers.map(buffer => {
      if (!buffer) return null
      const source = ctx.createBufferSource(), volume = ctx.createGain()
      volume.gain.value = 0
      source.buffer = buffer
      source.loop = true
      source.loopStart = lead
      source.loopEnd = lead + length
      source.connect(volume).connect(muffle)
      source.start(now, lead)
      return { source, volume: volume.gain }
    })
  }
  function update(s, seconds, clock) {
    if (!ctx || ctx.state !== 'running') return
    const name = placeNames[s.place], now = ctx.currentTime
    if (playing?.name !== name) {
      for (const layer of playing?.layers || []) if (layer) {
        layer.volume.setTargetAtTime(0, now, .3)
        layer.source.stop(now + 1.5)
      }
      begin(name)
    }
    const tense = game.phase === 'play' && (s.phase === JUDGE || s.phase === REVEAL && s.clock < lidTime), level = game.phase === 'play' ? .5 : .34
    playing.layers.forEach((layer, i) => layer?.volume.setTargetAtTime(level * (tense ? i ? .06 : .72 : 1), now, tense ? .5 : .25))
    muffle.frequency.setTargetAtTime(game.phase === 'title' ? 2600 : tense ? 5200 : 19000, now, .4)
    // Below the bridge the rain is far away and the water close.
    rain?.setTargetAtTime(s.place ? 0 : .10 * table.rainy * (1 - .85 * table.under), now, .3)
    night?.river.setTargetAtTime([.07, .16, .06][s.place] + .16 * table.under + .1 * table.rock, now, .4)
    night?.catfish.setTargetAtTime(s.place === 2 ? .22 : 0, now, .5)
    // Whoever tells us a story says it out loud, one little sound after the other.
    if (game.phase === 'play') for (let id = 0; id < seats; id++) if (id !== game.seat && table.talks(id) && clock > said) {
      said = clock + .13 + .12 * Math.random()
      play('say' + Math.floor(Math.random() * 5), -25, voice(id) * (.93 + .14 * Math.random()), sideOf(id))
    }
  }
  return audio
}
