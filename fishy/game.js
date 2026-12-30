// Title, playing, the night is over. Empty seats belong to the cats.
function makeGame(controls, hooks) {
  const saved = (key, value) => { try { return +localStorage.getItem('fishy-' + key) || value } catch { return value } }
  const save = (key, value) => { try { localStorage.setItem('fishy-' + key, value) } catch { /* Private window. */ } }
  // Everybody keeps his own secrets, so there's one player to a screen.
  const inputs = [controls, null, null]
  const game = {
    phase: 'title', age: 0, s: null, inputs, room: null, unlocked: saved('night', 1), night: 1, ease: saved('ease', 0),
    start, join, update, press, buttons, get seat() { return game.room?.seat ?? 0 }
  }
  // With friends every night is at another place.
  const together = [2, 5, 8, 3, 6, 9]
  let spare = 0
  game.night = game.unlocked
  const friends = () => game.room?.connected
  function buttons() {
    const leave = { name: 'x', piece: 'ui/plank', text: 'Leave' }
    if (game.phase === 'title') {
      if (friends()) return [{ name: 'play', piece: 'ui/green', text: 'Play' }, { name: 'share', piece: 'ui/plank', text: 'Share' }, leave]
      return game.room?.status ? [leave] : [{ name: 'play', piece: 'ui/green', text: 'Play' }, { name: 'friends', piece: 'ui/plank', text: 'Friends' }]
    }
    if (friends()) return [leave, { name: 'next', piece: 'ui/green', text: 'Next place' }]
    return [{ name: 'home', piece: 'ui/plank', text: 'Home' }, { name: 'next', piece: 'ui/green', text: game.s.winner === game.seat ? 'Next night' : 'Try again' }]
  }
  const demo = () => newNight(Math.floor(Math.random() * 4e9), [true, false, false], game.night, 0)
  function start(sync, people = [true, false, false]) {
    const next = newNight(Math.floor(Math.random() * 4e9), people, sync ? together[sync.match % together.length] : game.night, sync ? 0 : game.ease)
    if (sync) sync.begin(sync.match + 1, next)
    join(sync, false, next)
  }
  function join(sync, again, local) {
    game.s = sync ? sync.state : local
    change('play')
    hooks.start()
  }
  function change(phase) {
    game.phase = phase
    game.age = spare = 0
    controls.reset()
  }
  function press(name) {
    if (name === 'play' || name === 'next') return game.room.press(name === 'play' ? 'play' : 'again')
    if (name === 'home' || (name === 'x' && game.phase === 'over')) {
      if (name === 'x') game.room.press('x')
      game.s = demo()
      change('title')
      return hooks.start()
    }
    if (name === 'earlier' && game.night > 1) game.night--
    if (name === 'later' && game.night < game.unlocked) game.night++
    if (name === 'earlier' || name === 'later') {
      game.s = demo()
      return hooks.start()
    }
    game.room.press(name)
  }
  function finish() {
    const won = game.s.winner === game.seat
    if (!friends()) {
      if (won) {
        game.night = game.s.night + 1
        if (game.night > game.unlocked) save('night', game.unlocked = game.night)
      }
      save('ease', game.ease = clamp(game.ease + (won ? -.25 : .35), 0, 1))
    }
    change('over')
    hooks.over(won)
  }
  function update(seconds, hear) {
    game.age += seconds
    if (game.phase !== 'play') return
    const sync = game.room.sync
    let steps
    if (sync) {
      for (const e of sync.replay()) hear(game.s, e)
      steps = sync.due(seconds, performance.now())
    } else {
      spare += seconds
      steps = Math.floor(spare / dt)
      spare -= steps * dt
    }
    for (let i = 0; i < steps && game.s.winner < 0; i++) {
      const hands = [0, 0, 0]
      hands[game.seat] = controls.sample()
      for (const e of sync ? sync.step(hands[game.seat], inputs) : stepNight(game.s, hands)) hear(game.s, e)
    }
    if (game.s.winner >= 0 && (!sync || sync.over)) finish()
  }
  controls.act = press
  game.s = demo()
  return game
}
