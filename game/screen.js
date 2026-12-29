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
