// The three arrangements share one 128-beat transport. The padding is
// outside the loop so neither the encoder delay nor the tail ever plays.
function makeMusic() {
  const beatsPerSecond = 128 / 60, beatsPerLoop = 128, highRate = 1.0595, riseTime = .4
  // Match the three recordings at about -26 dB RMS through the master.
  const levels = [.45, .38, .35]
  let ctx, output, files, buffers, loop, ending
  let phase, gasping = false, beat = 0

  // Fetch after the first paint. An offline decoder can prepare the songs
  // without opening the audio device before a gesture.
  function load() {
    files = ['sunset', 'night', 'storm', 'win'].map(async name => {
      try {
        const response = await fetch('game/music/' + name + '.mp3')
        if (response.ok) return await response.arrayBuffer()
      } catch { /* A missing track leaves its channel silent. */ }
    })
    decode()
  }

  function connect(context, master) {
    ctx = context
    output = master
    decode()
  }

  async function decode() {
    if (!files) return
    let decoder = ctx
    if (!decoder) {
      try { decoder = new OfflineAudioContext(2, 1, 44100) }
      catch { return } // Retry on the live context at the first gesture.
    }
    const tracks = files.map(async file => {
      const data = await file
      if (!data) return
      try { return await decoder.decodeAudioData(data) } catch { return null }
    })
    files = null
    buffers = await Promise.all(tracks)
  }

  function gain(node, level) {
    const g = ctx.createGain()
    g.gain.value = level
    g.connect(node)
    return g
  }

  function ramp(param, now, value, duration) {
    const from = param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(from, now)
    param.linearRampToValueAtTime(value, now + duration)
  }

  function begin(now, distant) {
    const bus = gain(output, distant ? .5 : 1)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -3
    filter.frequency.value = distant ? 700 : 20000
    filter.connect(bus)
    const tracks = levels.map((level, i) => {
      if (!buffers[i]) return null
      const volume = gain(filter, i === 0 ? level : 0)
      const source = ctx.createBufferSource()
      source.buffer = buffers[i]
      source.loop = true
      source.loopStart = .25
      source.loopEnd = 60.25
      source.connect(volume)
      return { source, volume: volume.gain, weight: +(i === 0) }
    })
    const start = Math.max(now, ctx.currentTime) + .02
    for (const track of tracks) track?.source.start(start, .25)
    loop = { start, tracks, distant, volume: bus.gain, cutoff: filter.frequency, raised: Infinity }
  }

  function win(now) {
    if (loop) {
      ramp(loop.volume, now, 0, .075)
      for (const track of loop.tracks) track?.source.stop(now + .08)
      loop = null
    }
    ending = { start: now, end: now + 6.4 }
    if (!buffers[3]) return
    const source = ctx.createBufferSource()
    source.buffer = buffers[3]
    const volume = gain(output, .55)
    source.connect(volume)
    source.start(now)
    ending = { source, volume: volume.gain, start: now, end: now + source.buffer.duration }
  }

  function arrange(now, mood, high, gasp) {
    const { tracks, volume, cutoff } = loop
    const { night, storm } = mood
    for (let i = 0; i < tracks.length; i++) {
      const track = tracks[i]
      const weight = i === 0 ? 1 - night - storm : i === 1 ? night : storm
      if (!track || track.weight === weight) continue
      track.weight = weight
      const level = levels[i] * Math.sqrt(Math.max(0, track.weight))
      track.volume.setTargetAtTime(level, now, .01)
    }
    if (high && loop.raised === Infinity) {
      loop.raised = Math.max(loop.start, now)
      for (const track of tracks) {
        if (!track) continue
        const rate = track.source.playbackRate
        rate.setValueAtTime(1, loop.raised)
        rate.linearRampToValueAtTime(highRate, loop.raised + riseTime)
      }
    }
    if (gasp && !gasping) {
      ramp(cutoff, now, 900, .04)
      cutoff.setValueAtTime(900, now + .35)
      cutoff.exponentialRampToValueAtTime(20000, now + .47)
      ramp(volume, now, 1.1, .45)
      volume.linearRampToValueAtTime(1, now + .68)
    }
  }

  function update(seconds, mood, fight, best) {
    const high = fight.phase === 'match' && best >= 7 * fryTicks
    beat = (beat + seconds * beatsPerSecond * (high ? highRate : 1)) % beatsPerLoop
    if (!buffers || ctx?.state !== 'running') return beat
    const now = ctx.currentTime
    if (fight.phase === 'won' && phase !== 'won') win(now)
    if (ending && (now >= ending.end || fight.phase === 'match')) {
      const early = now < ending.end
      if (early && ending.source) {
        ramp(ending.volume, now, 0, .23)
        ending.source.stop(now + .25)
      }
      ending = null
      begin(now, !early)
    } else if (!loop && !ending) begin(now, true)

    if (fight.phase === 'match') {
      if (loop.distant) {
        loop.distant = false
        const duration = Math.max(.01, .8 - fight.age)
        loop.cutoff.setValueAtTime(700, now)
        loop.cutoff.exponentialRampToValueAtTime(20000, now + duration)
        ramp(loop.volume, now, 1, duration)
      }
      arrange(now, mood, high, fight.gasping)
    }
    phase = fight.phase
    gasping = fight.gasping

    // Integrate the linear rate ramp against audio time, independent of
    // dropped frames, hit slow motion and the time spent suspended.
    if (ending) {
      beat = (now - ending.start) * beatsPerSecond
      return beat
    }
    if (!loop.tracks.some(Boolean)) return beat
    const t = Math.max(0, now - loop.raised)
    const extra = (highRate - 1) * (t < riseTime ? t * t / (2 * riseTime) : t - riseTime / 2)
    beat = (Math.max(0, now - loop.start) + extra) * beatsPerSecond % beatsPerLoop
    return beat
  }
  return { load, connect, update }
}
