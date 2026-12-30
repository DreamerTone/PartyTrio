// Title, playing, the night is over. Empty seats belong to the cats.
function makeGame(controls, hooks) {
  const saved = (key, value) => { try { return +localStorage.getItem('fishy-' + key) || value } catch { return value } }
  const save = (key, value) => { try { localStorage.setItem('fishy-' + key, value) } catch { /* Private window. */ } }
  const inputs = [controls, null, null]
  const game = {
    phase: 'title', age: 0, s: null, inputs, seat: 0, room: null, unlocked: saved('night', 1), night: 1, ease: saved('ease', 0),
    start, begin, update, press, change, buttons
  }
  let spare = 0
  game.night = game.unlocked
  function buttons() {
    if (game.phase === 'title') return [{ name: 'play', piece: 'ui/green', text: 'Play' }, ...(game.room ? [{ name: 'friends', piece: 'ui/plank', text: 'Friends' }] : [])]
    const won = game.s.winner === game.seat
    return [{ name: 'home', piece: 'ui/plank', text: 'Home' }, { name: 'next', piece: 'ui/green', text: won ? 'Next night' : 'Try again' }]
  }
  // Behind the title the cats sit in their alley and wait.
  const demo = () => newNight(Math.floor(Math.random() * 4e9), [true, false, false], game.night, 0)
  function start() {
    game.s = newNight(Math.floor(Math.random() * 4e9), [true, false, false], game.night, game.ease)
    begin()
  }
  function begin() {
    change('play')
    hooks.start()
  }
  function change(phase) {
    game.phase = phase
    game.age = spare = 0
    controls.reset()
  }
  function press(name) {
    if (name === 'play' || name === 'next') return start()
    if (name === 'home') {
      game.s = demo()
      change('title')
      return hooks.start()
    }
    if (name === 'earlier' && game.night > 1) game.night--
    if (name === 'later' && game.night < game.unlocked) game.night++
    if (name === 'earlier' || name === 'later') {
      game.s = demo()
      hooks.start()
    }
  }
  function finish() {
    const won = game.s.winner === game.seat
    if (won) {
      game.night = game.s.night + 1
      if (game.night > game.unlocked) save('night', game.unlocked = game.night)
    }
    save('ease', game.ease = clamp(game.ease + (won ? -.25 : .35), 0, 1))
    change('over')
    hooks.over(won)
  }
  function update(seconds, hear) {
    game.age += seconds
    if (game.phase !== 'play') return
    spare += seconds
    while (spare >= dt) {
      spare -= dt
      for (const e of stepNight(game.s, [controls.sample(), 0, 0])) hear(game.s, e)
      if (game.s.winner >= 0) return finish()
    }
  }
  controls.act = press
  game.s = demo()
  return game
}
