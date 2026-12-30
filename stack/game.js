// Title, playing, shop closed. One person starts, helpers fill the other seats.
function makeGame(controls, hooks) {
  const saved = key => { try { return +localStorage.getItem('stack-' + key) || 0 } catch { return 0 } }
  const save = (key, value) => { try { localStorage.setItem('stack-' + key, value) } catch { /* Private window. */ } }
  const inputs = [controls, null, null], helpers = [null, null, null]
  const game = {
    phase: 'title', age: 0, s: demo(), again: false, record: false, best: saved('best'), inputs, people: 1, start, join, press, update,
    get seat() { return game.room.seat },
    buttons: first => game.room.connected ? [first, 'share', 'x'] : game.room.status ? ['x'] : [first, 'friends']
  }
  let spare = 0, ease = saved('ease')

  // Behind the title the helpers simply cook. It's late afternoon.
  function demo() {
    const s = newKitchen(Math.floor(Math.random() * 4e9), [false, false, false])
    s.clock = Math.round(dayLength(1) * .72)
    s.cooks.forEach(c => c.marker = 0)
    return s
  }
  function start(sync, people = inputs.map(Boolean)) {
    const next = newKitchen(Math.floor(Math.random() * 4e9), people, ease)
    if (sync) sync.begin(sync.match + 1, next)
    join(sync, game.phase === 'over', next)
  }
  function join(sync, again, local) {
    game.s = sync ? sync.state : local
    game.again = again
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
    if (name === 'go') {
      if (game.phase === 'title' && game.age > .5) name = 'play'
      else if (game.phase === 'over' && game.age > 1.6) name = 'again'
      else return
    }
    game.room.press(name)
  }
  function finish() {
    const { s } = game
    game.record = s.day > game.best
    if (game.record) save('best', game.best = s.day)
    // Closed on the first two days? The helpers get quicker next time.
    if (!game.room.sync && game.people === 1) {
      ease = clamp(ease + (s.day < 3 ? .34 : -.2), 0, 1)
      save('ease', ease)
    }
    hooks.over()
    change('over')
  }
  function update(seconds, camera, hear) {
    game.age += seconds
    if (game.phase === 'over') return
    const sync = game.phase === 'play' && game.room.sync
    let steps
    if (sync) {
      for (const e of sync.replay()) hear(game.s, e)
      steps = sync.due(seconds, performance.now())
    } else {
      spare += seconds
      steps = Math.floor(spare / dt)
      spare -= steps * dt
    }
    for (let i = 0; i < steps; i++) {
      const { s } = game
      if (game.phase === 'title') {
        for (const e of stepWithCues(s, helpers)) hear(s, e)
        if (s.winner >= 0) game.s = demo()
        continue
      }
      if (s.winner >= 0) break
      controls.sample(s, game.seat, camera)
      const events = sync ? sync.step(controls, inputs) : stepWithCues(s, game.seat ? game.room.offline : inputs)
      for (const input of inputs) if (input) input.pressed = input.action = false
      for (const e of events) hear(s, e)
    }
    game.people = game.s.people.filter(Boolean).length
    if (game.phase === 'play' && game.s.winner >= 0 && (!sync || sync.over)) finish()
  }
  controls.press = press
  return game
}
