// Title, playing, shop closed. One person starts, helpers fill the other seats.
const friendsReady = false
function makeGame(controls, hooks) {
  const saved = key => { try { return +localStorage.getItem('stack-' + key) || 0 } catch { return 0 } }
  const save = (key, value) => { try { localStorage.setItem('stack-' + key, value) } catch { /* Private window. */ } }
  const inputs = [controls, null, null]
  const game = {
    phase: 'title', age: 0, s: null, again: false, record: false, best: saved('best'), inputs, people: 1, start, join, press, update,
    get seat() { return game.room.seat },
    // Friends come back as soon as the packets carry taps instead of buttons.
    buttons: first => !friendsReady ? [first] : game.room.connected ? [first, 'share', 'x'] : game.room.status ? ['x'] : [first, 'friends']
  }
  let spare = 0, ease = saved('ease')

  // Behind the title the three foxes simply cook.
  let bots
  function demo() {
    bots = [0, 1, 2].map(id => makeBot(id))
    return newKitchen(Math.floor(Math.random() * 4e9), [true, false, false], 1)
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
        for (const e of stepKitchen(s, bots.map(bot => bot(s)))) hear(s, e)
        if (s.winner >= 0) game.s = demo()
        continue
      }
      if (s.winner >= 0) break
      const hands = [0, 0, 0]
      hands[game.seat] = controls.sample()
      if (!sync) for (let id = 1; id < 3; id++) if (inputs[id]) hands[id] = inputs[id].sample()
      const events = sync ? sync.step(hands[game.seat], inputs) : stepKitchen(s, hands)
      for (const e of events) hear(s, e)
    }
    game.people = game.s.people.filter(Boolean).length
    if (game.phase === 'play' && game.s.winner >= 0 && (!sync || sync.over)) finish()
  }
  game.s = demo()
  controls.press = press
  return game
}
