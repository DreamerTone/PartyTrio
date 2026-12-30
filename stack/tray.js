// The long tray at the bottom of the screen. Every food has its own hollow, and
// it stays there all day. Positions are on the glass, not in the world.
function makeTray(f, controls) {
  const hops = Array(10).fill(-9), tray = { spot, at, draw, hop, n: 0, gap: 56, x: 0, y: 0 }
  let now = 0
  function hop(i) { hops[i] = now }

  function layout(s, slide = 0) {
    const { left, right, bottom } = controls.view
    tray.n = s.tray.filter(Boolean).length
    tray.gap = Math.min(56, Math.floor((right - left - 4) / tray.n))
    tray.x = Math.round((left + right - tray.n * tray.gap) / 2)
    tray.y = bottom - 55 + slide
  }
  function spot(i) { return { x: Math.round(tray.x + tray.gap * (i + .5)), y: tray.y + 30 } }
  // Fingers may be a little above or below. On either side it ends exactly.
  function at(x, y) {
    const i = Math.floor((x - tray.x) / tray.gap)
    return y > tray.y - 5 && i >= 0 && i < tray.n ? i : -1
  }

  function draw(s, time, age) {
    now = time
    layout(s, Math.round(76 * (1 - smooth(.2, .8, age))))
    f.put('ui/shelfL', tray.x - 20, tray.y, false, 1)
    f.put('ui/shelfR', tray.x + tray.n * tray.gap, tray.y, false, 1)
    for (let i = 0; i < tray.n; i++) {
      const kind = s.tray[i], x = tray.x + i * tray.gap, held = controls.drag?.which === i, down = controls.pressed === i
      const k = f.put('ui/shelfM', x, tray.y, false, 1, down ? .12 : 0)
      f.sprites[k + 2] = tray.gap
      const t = clamp((time - hops[i]) / .28, 0, 1), up = Math.round(9 * 4 * t * (1 - t)), c = spot(i)
      f.put(foodNames[kind], c.x, c.y + Math.round(foodHeight[kind] / 2) + 1 - up + (down ? 1 : 0), false, 1, 0, held ? .6 : 0)
      if (s.fresh[i] && s.clock < 14 * second && s.choosing !== 1) f.put('line/new', c.x, tray.y - 4 - Math.abs(Math.round(3 * Math.sin(time * 5))), false, 1)
      if (controls.mode === 'key') f.put('num/' + (i + 1) % 10, c.x - 3, tray.y + 43, false, 1)
    }
  }
  return tray
}
