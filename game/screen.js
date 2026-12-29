// Use display timestamps, independent of slow motion and the simulation clock.
// Keep the frame straddling the start of the two-second window. After a change
// only measure frames drawn at the new setting.
function makeFrameBudget() {
  const times = new Float64Array(512)
  let first = 0, count = 0, smoothSince, inMatch = false, recovered = false
  const budget = { level: 0, sample }
  function reset(ms) {
    first = 0
    count = 1
    times[0] = smoothSince = ms
  }
  function sample(ms, playing, resumed) {
    if (playing && !inMatch) recovered = false
    inMatch = playing
    if (resumed || !count) return reset(ms)
    while (count > 1 && (count === times.length || ms - times[(first + 1) % times.length] >= 2000)) {
      first = (first + 1) % times.length
      count--
    }
    const span = ms - times[first]
    times[(first + count) % times.length] = ms
    const average = span / count
    count++
    if (span < 2000) return
    if (average > 19) {
      smoothSince = ms
      if (budget.level === 3) return
      budget.level++
    } else {
      if (!budget.level || ms - smoothSince < 15000 || (playing && recovered)) return
      budget.level--
      if (playing) recovered = true
    }
    reset(ms)
  }
  return budget
}

// Full screen requires a user gesture. Some Android browsers allow the
// orientation lock only after the full-screen promise has resolved.
async function enterLandscape() {
  if (!/Android/i.test(navigator.userAgent)) return
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.()
  } catch { /* A standalone browser can still allow orientation lock. */ }
  try {
    await screen.orientation?.lock?.('landscape')
  } catch { /* Rotation still works manually. */ }
}

function matchWakeLock() {
  let playing = false, lock, pending = false
  async function sync() {
    if (!playing || document.hidden) {
      const previous = lock
      lock = null
      try { await previous?.release() } catch { /* Already released. */ }
    } else if (!lock && !pending && navigator.wakeLock) {
      pending = true
      try {
        const handle = await navigator.wakeLock.request('screen')
        lock = handle
        handle.addEventListener?.('release', () => { if (lock === handle) lock = null })
        if (!playing || document.hidden) sync()
      } catch { /* Low power mode or browser policy. */ }
      finally { pending = false }
    }
  }
  document.addEventListener('visibilitychange', sync)
  return active => {
    if (active === playing) return
    playing = active
    sync()
  }
}
