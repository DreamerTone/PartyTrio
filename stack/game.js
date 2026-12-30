// Title, playing, shop closed. One person starts, helpers fill the other seats.
function makeGame(controls, hooks) {
  const saved = key => { try { return +localStorage.getItem('stack-' + key) || 0 } catch { return 0 } }
  const save = (key, value) => { try { localStorage.setItem('stack-' + key, value) } catch { /* Private window. */ } }
  const inputs = [controls, null, null]
  const game = {
    phase: 'title', age: 0, s: demo(), seat: 0, again: false, record: false, best: saved('best'), inputs, people: 1, start, press, update,
    buttons: first => [first, ...(hooks.friends ? ['friends'] : [])]
  }
  let spare = 0, ease = saved('ease')

  // Behind the title the helpers simply cook. It's late afternoon.
  function demo() {
    const s = newKitchen(Math.floor(Math.random() * 4e9), [false, false, false])
    s.clock = Math.round(dayLength(1) * .72)
    s.cooks.forEach(c => c.marker = 0)
    return s
  }
  function start() {
    game.again = game.phase === 'over'
    game.s = newKitchen(Math.floor(Math.random() * 4e9), inputs.map(Boolean), ease)
    change('play')
    controls.used = {}
    hooks.start()
  }
  function change(phase) {
    game.phase = phase
    game.age = spare = 0
    controls.playing = phase === 'play'
    controls.reset()
  }
  function press(name) {
    if (name === 'play' || name === 'again') start()
    else if (name === 'go') {
      if (game.phase === 'title' && game.age > .5) start()
      if (game.phase === 'over' && game.age > 1.6) start()
    } else hooks.press(name)
  }
  function finish() {
    const { s } = game
    game.record = s.day > game.best
    if (game.record) save('best', game.best = s.day)
    // Closed on the first two days? The helpers get quicker next time.
    ease = clamp(ease + (s.day < 3 ? .34 : -.2), 0, 1)
    save('ease', ease)
    hooks.over()
    change('over')
  }
  function update(seconds, camera, hear) {
    game.age += seconds
    game.people = game.s.people.filter(Boolean).length
    spare += seconds
    while (spare >= dt) {
      spare -= dt
      const { s } = game
      if (game.phase === 'play') controls.sample(s, game.seat, camera)
      const events = stepKitchen(s, game.phase === 'title' ? [null, null, null] : inputs)
      for (const input of inputs) if (input) input.pressed = input.action = false
      for (const e of events) hear(s, e)
      if (game.phase === 'title' && s.winner >= 0) game.s = demo()
      if (game.phase === 'play' && s.winner >= 0) finish()
    }
  }
  controls.press = press
  return game
}
