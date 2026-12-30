// A pad walks from one button to the next: stick or cross to move, A presses,
// B takes a step back, START opens the menu. One pad per screen, because
// everybody has his own secrets.
function makeGamepads(controls, game, unlock) {
  let held = {}, wait = 0
  const pressed = b => b?.pressed || b?.value > .5
  function poll(seconds) {
    wait -= seconds
    const pad = [...navigator.getGamepads?.() || []].find(p => p?.connected)
    if (!pad) return
    const [x, y] = pad.axes, b = pad.buttons, now = {
      left: x < -.55 || pressed(b[14]), right: x > .55 || pressed(b[15]), up: y < -.55 || pressed(b[12]), down: y > .55 || pressed(b[13]),
      a: pressed(b[0]), b: pressed(b[1]), x: pressed(b[2]), y: pressed(b[3]), start: pressed(b[9])
    }
    const fresh = key => now[key] && !held[key]
    for (const [key, dx, dy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
      if (now[key] && (!held[key] || wait <= 0)) {
        controls.steer(dx, dy)
        wait = held[key] ? .14 : .34
      }
    }
    if (Object.values(now).some(Boolean) && controls.mode !== 'pad') controls.steer(0, 0)
    if (fresh('a')) {
      unlock()
      controls.enter()
    }
    // The shortcuts lie where the signs lie: Y buys, X shouts.
    if (fresh('y')) controls.press(controls.targets.find(t => t.name === 'buy'))
    if (fresh('x')) controls.press(controls.targets.find(t => t.name === 'liar') || controls.targets.find(t => t.name === 'face'))
    if (fresh('b')) controls.press(controls.targets.find(t => ['back', 'on', 'x'].includes(t.name)))
    if (fresh('start') && game.phase === 'play') game.press(game.menu ? 'on' : 'menu')
    held = now
  }
  return { poll }
}
